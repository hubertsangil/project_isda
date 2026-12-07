/**
 * BackupService - per-account backup consent and the cloud calls that change it
 * (#96, DATA_POLICY §1.5, §6.2, §6.3).
 *
 * - Backup is off until the user turns it on. Turning it on asks the server for the
 *   account's backup epoch (`backup_account`), which every later upload carries.
 * - Turning it off is local only: queued changes stay queued and nothing in the
 *   cloud is deleted.
 * - Clearing cloud backups (`backup_clear`) deletes the account's backups, raises
 *   the epoch and turns backup off here. Other phones learn of it on their next
 *   call (`markClearedElsewhere`).
 *
 * Settings are kept per account (owner ID), never globally, so one account's
 * choice never applies to another on the same phone. A cloud answer that arrives
 * after logout, an account switch or a cloud pause is thrown away.
 *
 * Settings live in secure storage for now. When the local v2 database (#88)
 * lands they belong in `account_meta` (keys backup_enabled, backup_epoch,
 * last_sync_at); only `BackupSettingsStore` needs to change.
 */

import type { ActiveAccount } from '../AuthService';

export interface BackupSettings {
  /** The user chose to back up this account's surveys from this phone. */
  enabled: boolean;
  /** The account's backup epoch as last seen from the server; null if never fetched. */
  epoch: number | null;
  /** ISO time of the last upload the server acknowledged; null if none. */
  lastSuccessAt: string | null;
  /** Backups were cleared from another phone, so backup was turned off here. */
  clearedElsewhere: boolean;
  /**
   * The cloud was cleared but this phone's surveys haven't been reset to
   * never-uploaded yet (§6.3). Kept until the reset succeeds, so it is retried.
   */
  resetPending: boolean;
}

export const DEFAULT_BACKUP_SETTINGS: BackupSettings = Object.freeze({
  enabled: false,
  epoch: null,
  lastSuccessAt: null,
  clearedElsewhere: false,
  resetPending: false,
});

export type BackupErrorKind =
  /** No Supabase configuration in this build. */
  | 'notConfigured'
  /** Signed in, but the server rejected the session: sign in again first. */
  | 'cloudPaused'
  /** No network, or the request never reached the server. */
  | 'network'
  /** The account changed while the request was in flight. Nothing was changed. */
  | 'accountChanged'
  /** The setting couldn't be saved on this phone. */
  | 'storage'
  | 'unknown';

export type BackupResult = { ok: true } | { ok: false; error: BackupErrorKind };

/** Key-value storage for settings; secureStore satisfies it. */
export interface BackupSettingsStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem?(key: string): Promise<void>;
}

/** The two RPCs this service calls, typed loosely like supabase.rpc. */
export type BackupRpc = (
  fn: 'backup_account' | 'backup_clear',
) => PromiseLike<{ data: unknown; error: unknown }>;

export interface BackupServiceDeps {
  store: BackupSettingsStore;
  rpc: BackupRpc;
  /** User ID of the session supabase-js will send, or null if there is none. */
  sessionUserId: () => Promise<string | null>;
  isConfigured: () => boolean;
  /**
   * After this account's cloud backups were cleared (here or on another phone):
   * mark its local surveys never-uploaded and drop its deletion intents (§6.3).
   */
  onCloudCleared?: (userId: string) => Promise<void>;
  auth: {
    getActiveAccount(): ActiveAccount | null;
    getGeneration(): number;
  };
}

export function backupSettingsKey(userId: string): string {
  return `backup-settings.${userId}`;
}

/** Reads stored settings defensively: anything malformed means "off". */
export function parseBackupSettings(raw: string | null): BackupSettings {
  if (!raw) return DEFAULT_BACKUP_SETTINGS;
  try {
    const value = JSON.parse(raw) as Partial<Record<keyof BackupSettings, unknown>>;
    const epoch = value.epoch;
    const lastSuccessAt = value.lastSuccessAt;
    return {
      enabled: value.enabled === true,
      epoch: typeof epoch === 'number' && Number.isSafeInteger(epoch) && epoch >= 1 ? epoch : null,
      lastSuccessAt:
        typeof lastSuccessAt === 'string' && Number.isFinite(Date.parse(lastSuccessAt)) ? lastSuccessAt : null,
      clearedElsewhere: value.clearedElsewhere === true,
      resetPending: value.resetPending === true,
    };
  } catch {
    return DEFAULT_BACKUP_SETTINGS;
  }
}

/** A PostgREST/Postgres error carries a code; a request that never got an answer doesn't. */
export function classifyBackupError(error: unknown): BackupErrorKind {
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code !== 'string' || code === '') return 'network';
  if (code === 'PGRST301' || code === 'PGRST303' || code === '42501') return 'cloudPaused';
  return 'unknown';
}

function epochFrom(data: unknown): number | null {
  const epoch = (data as { epoch?: unknown } | null)?.epoch;
  return typeof epoch === 'number' && Number.isSafeInteger(epoch) && epoch >= 1 ? epoch : null;
}

type Listener = () => void;

export class BackupService {
  private settings = new Map<string, BackupSettings>();
  private loading = new Map<string, Promise<BackupSettings>>();
  private busy = new Set<string>();
  private resetting = new Map<string, Promise<boolean>>();
  private listeners = new Set<Listener>();

  constructor(private readonly deps: BackupServiceDeps) {}

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Cached settings for an account; defaults until `load` has finished. */
  getSettings(userId: string): BackupSettings {
    return this.settings.get(userId) ?? DEFAULT_BACKUP_SETTINGS;
  }

  isLoaded(userId: string): boolean {
    return this.settings.has(userId);
  }

  /** True while enable or clear is waiting on the server for this account. */
  isBusy(userId: string): boolean {
    return this.busy.has(userId);
  }

  /** Reads the account's settings once; later calls return the cached copy. */
  load(userId: string): Promise<BackupSettings> {
    const cached = this.settings.get(userId);
    if (cached) return Promise.resolve(cached);
    let pending = this.loading.get(userId);
    if (!pending) {
      pending = this.deps.store
        .getItem(backupSettingsKey(userId))
        .then(parseBackupSettings, () => DEFAULT_BACKUP_SETTINGS)
        .then(value => {
          this.loading.delete(userId);
          if (!this.settings.has(userId)) {
            this.settings.set(userId, value);
            this.emit();
            // A reset left over from an earlier clear (app closed, database error).
            if (value.resetPending) this.finishPendingReset(userId).catch(() => undefined);
          }
          return this.settings.get(userId) as BackupSettings;
        });
      this.loading.set(userId, pending);
    }
    return pending;
  }

  /**
   * Turns backup on for the active account after the user confirmed the opt-in.
   * Needs the network: it fetches the account's current epoch.
   */
  async enable(): Promise<BackupResult> {
    return this.withCloud('backup_account', async (account, data) => {
      const epoch = epochFrom(data);
      if (epoch === null) return { ok: false, error: 'unknown' };
      // Uploads must not start from sync state that predates a clear.
      if (!(await this.finishPendingReset(account.userId))) return { ok: false, error: 'storage' };
      const current = await this.load(account.userId);
      return this.save(account.userId, { ...current, enabled: true, epoch, clearedElsewhere: false });
    });
  }

  /** Turns backup off. Local only; queued changes and cloud backups are kept. */
  async disable(): Promise<BackupResult> {
    const account = this.deps.auth.getActiveAccount();
    if (!account) return { ok: false, error: 'accountChanged' };
    const current = await this.load(account.userId);
    return this.save(account.userId, { ...current, enabled: false });
  }

  /**
   * Deletes the active account's cloud backups and tombstones (backup_clear) and
   * turns backup off here. Reports success only after the server confirmed it.
   */
  async clearCloud(): Promise<BackupResult> {
    return this.withCloud('backup_clear', async (account, data) => {
      const epoch = epochFrom(data);
      if (epoch === null) return { ok: false, error: 'unknown' };
      const saved = await this.save(account.userId, {
        enabled: false,
        epoch,
        lastSuccessAt: null,
        clearedElsewhere: false,
        resetPending: this.deps.onCloudCleared !== undefined,
      });
      // The cloud is already cleared, so this reports success either way. The
      // reset is recorded as pending first; if it fails it is retried on the
      // next load, a repeat clear notice, or before backup is turned on again.
      await this.finishPendingReset(account.userId, !saved.ok);
      return saved;
    });
  }

  /**
   * Called by the sync worker when the server answers `backup_cleared`: another
   * phone cleared this account's backups. Turns backup off here and records the
   * new epoch so the notice is shown once.
   */
  async markClearedElsewhere(userId: string, epoch: number): Promise<BackupResult> {
    const current = await this.load(userId);
    if (current.epoch !== null && epoch <= current.epoch && !current.enabled) {
      // Already handled; finish the local reset if it failed last time.
      await this.finishPendingReset(userId);
      return { ok: true };
    }
    const saved = await this.save(userId, {
      enabled: false,
      epoch,
      lastSuccessAt: null,
      clearedElsewhere: true,
      resetPending: this.deps.onCloudCleared !== undefined,
    });
    await this.finishPendingReset(userId, !saved.ok);
    return saved;
  }

  /**
   * Runs the local reset (§6.3) if one is pending for the account, then clears
   * the flag. True when nothing is left to do. `force` runs it even though the
   * pending flag couldn't be saved.
   */
  finishPendingReset(userId: string, force = false): Promise<boolean> {
    const running = this.resetting.get(userId);
    if (running) return running;
    const run = (async (): Promise<boolean> => {
      const current = await this.load(userId);
      const reset = this.deps.onCloudCleared;
      if (!reset || (!current.resetPending && !force)) return true;
      try {
        await reset(userId);
      } catch {
        return false;
      }
      const latest = this.getSettings(userId);
      if (!latest.resetPending) return true;
      return (await this.save(userId, { ...latest, resetPending: false })).ok;
    })().finally(() => this.resetting.delete(userId));
    this.resetting.set(userId, run);
    return run;
  }

  /** Forgets the account's settings on this phone ("Remove from this phone", §1.3). */
  async forget(userId: string): Promise<BackupResult> {
    const key = backupSettingsKey(userId);
    try {
      if (this.deps.store.removeItem) await this.deps.store.removeItem(key);
      else await this.deps.store.setItem(key, JSON.stringify(DEFAULT_BACKUP_SETTINGS));
    } catch {
      return { ok: false, error: 'storage' };
    }
    this.settings.delete(userId);
    this.emit();
    return { ok: true };
  }

  /** Hides the "cleared from another device" notice. */
  async dismissClearedNotice(userId: string): Promise<BackupResult> {
    const current = await this.load(userId);
    if (!current.clearedElsewhere) return { ok: true };
    return this.save(userId, { ...current, clearedElsewhere: false });
  }

  /** Records an acknowledged upload. Called by the sync worker. */
  async recordSuccess(userId: string, at: Date = new Date()): Promise<BackupResult> {
    const current = await this.load(userId);
    return this.save(userId, { ...current, lastSuccessAt: at.toISOString() });
  }

  private async withCloud(
    fn: 'backup_account' | 'backup_clear',
    onSuccess: (account: ActiveAccount, data: unknown) => Promise<BackupResult>,
  ): Promise<BackupResult> {
    if (!this.deps.isConfigured()) return { ok: false, error: 'notConfigured' };
    const account = this.deps.auth.getActiveAccount();
    if (!account) return { ok: false, error: 'accountChanged' };
    if (account.cloudPaused) return { ok: false, error: 'cloudPaused' };
    if (this.busy.has(account.userId)) return { ok: false, error: 'unknown' };

    const generation = this.deps.auth.getGeneration();
    const stillCurrent = (): boolean =>
      this.deps.auth.getGeneration() === generation &&
      this.deps.auth.getActiveAccount()?.userId === account.userId;

    this.busy.add(account.userId);
    this.emit();
    try {
      // Never call the cloud with another account's session (§1.5).
      let sessionUser: string | null;
      try {
        sessionUser = await this.deps.sessionUserId();
      } catch {
        return { ok: false, error: 'network' };
      }
      if (sessionUser !== account.userId) {
        return { ok: false, error: sessionUser ? 'accountChanged' : 'cloudPaused' };
      }

      let response: { data: unknown; error: unknown };
      try {
        response = await this.deps.rpc(fn);
      } catch (error) {
        return { ok: false, error: classifyBackupError(error) };
      }
      if (!stillCurrent()) return { ok: false, error: 'accountChanged' };
      if (response.error) return { ok: false, error: classifyBackupError(response.error) };
      return await onSuccess(account, response.data);
    } finally {
      this.busy.delete(account.userId);
      this.emit();
    }
  }

  private async save(userId: string, next: BackupSettings): Promise<BackupResult> {
    try {
      await this.deps.store.setItem(backupSettingsKey(userId), JSON.stringify(next));
    } catch {
      return { ok: false, error: 'storage' };
    }
    this.settings.set(userId, next);
    this.emit();
    return { ok: true };
  }

  private emit(): void {
    this.listeners.forEach(listener => listener());
  }
}
