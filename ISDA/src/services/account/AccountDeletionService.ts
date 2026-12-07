/**
 * AccountDeletionService - in-app account deletion requests (#97, DATA_POLICY §6.5).
 *
 * Filing a request inserts the caller's own row in `account_deletion_requests`;
 * RLS lets a user insert and read only their own rows. An administrator does the
 * deletion later, so the app only ever says a request was *received*, never that
 * the account was deleted.
 */

import type { ActiveAccount } from '../AuthService';
import { classifyBackupError, type BackupErrorKind } from '../backup/BackupService';

export type DeletionStatus =
  | { kind: 'unknown' }
  | { kind: 'none' }
  | { kind: 'pending'; requestedAt: string };

export type DeletionResult = { ok: true; requestedAt: string } | { ok: false; error: BackupErrorKind };

type Answer = PromiseLike<{ data: unknown; error: unknown }>;

export interface AccountDeletionDeps {
  /** Inserts a request for this user; returns the stored row. */
  insertRequest(userId: string): Answer;
  /** Reads this user's pending request, if any. */
  readPending(userId: string): Answer;
  sessionUserId: () => Promise<string | null>;
  isConfigured: () => boolean;
  auth: {
    getActiveAccount(): ActiveAccount | null;
    getGeneration(): number;
  };
}

/** Postgres unique_violation: a pending request already exists for this account. */
const ALREADY_PENDING = '23505';

function requestedAtFrom(data: unknown): string | null {
  const row = Array.isArray(data) ? data[0] : data;
  const at = (row as { requested_at?: unknown } | null | undefined)?.requested_at;
  return typeof at === 'string' && Number.isFinite(Date.parse(at)) ? at : null;
}

export class AccountDeletionService {
  constructor(private readonly deps: AccountDeletionDeps) {}

  /** The account's pending request, read from the server. Unknown when offline. */
  async status(userId: string): Promise<DeletionStatus> {
    if (!this.deps.isConfigured()) return { kind: 'unknown' };
    try {
      if ((await this.deps.sessionUserId()) !== userId) return { kind: 'unknown' };
      const { data, error } = await this.deps.readPending(userId);
      if (error) return { kind: 'unknown' };
      const requestedAt = requestedAtFrom(data);
      return requestedAt ? { kind: 'pending', requestedAt } : { kind: 'none' };
    } catch {
      return { kind: 'unknown' };
    }
  }

  /**
   * Files a deletion request for the account the user confirmed it for. Succeeds
   * only once the server stored it. `ownerUid` and `generation` are the ones
   * captured when the confirmation opened: if the signed-in account or its auth
   * generation changed since, nothing is sent.
   */
  async request(ownerUid: string, generation: number): Promise<DeletionResult> {
    if (!this.deps.isConfigured()) return { ok: false, error: 'notConfigured' };
    const account = this.deps.auth.getActiveAccount();
    const stillCurrent = (): boolean =>
      this.deps.auth.getGeneration() === generation &&
      this.deps.auth.getActiveAccount()?.userId === ownerUid;
    if (account?.userId !== ownerUid) return { ok: false, error: 'accountChanged' };
    if (account.cloudPaused) return { ok: false, error: 'cloudPaused' };
    if (!stillCurrent()) return { ok: false, error: 'accountChanged' };

    let sessionUser: string | null;
    try {
      sessionUser = await this.deps.sessionUserId();
    } catch {
      return { ok: false, error: 'network' };
    }
    if (sessionUser !== ownerUid) {
      return { ok: false, error: sessionUser ? 'accountChanged' : 'cloudPaused' };
    }
    // The session lookup awaited: check again right before anything is sent.
    if (!stillCurrent()) return { ok: false, error: 'accountChanged' };

    let response: { data: unknown; error: unknown };
    try {
      response = await this.deps.insertRequest(ownerUid);
    } catch (error) {
      return { ok: false, error: classifyBackupError(error) };
    }
    if (!stillCurrent()) return { ok: false, error: 'accountChanged' };
    if (response.error) {
      if ((response.error as { code?: unknown }).code !== ALREADY_PENDING) {
        return { ok: false, error: classifyBackupError(response.error) };
      }
      // Asked before: report the existing request.
      const existing = await this.status(ownerUid);
      return existing.kind === 'pending'
        ? { ok: true, requestedAt: existing.requestedAt }
        : { ok: false, error: 'unknown' };
    }
    const requestedAt = requestedAtFrom(response.data);
    return requestedAt ? { ok: true, requestedAt } : { ok: false, error: 'unknown' };
  }
}
