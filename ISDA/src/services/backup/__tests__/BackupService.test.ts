import {
  BackupService,
  backupSettingsKey,
  classifyBackupError,
  DEFAULT_BACKUP_SETTINGS,
  parseBackupSettings,
  type BackupServiceDeps,
} from '../BackupService';
import type { ActiveAccount } from '../../AuthService';

const ANA: ActiveAccount = { userId: 'user-ana', email: 'ana@example.com', cloudPaused: false };
const BEN: ActiveAccount = { userId: 'user-ben', email: 'ben@example.com', cloudPaused: false };

function setup(overrides: Partial<BackupServiceDeps> = {}) {
  const stored = new Map<string, string>();
  let account: ActiveAccount | null = ANA;
  let generation = 1;
  const deps: BackupServiceDeps = {
    store: {
      getItem: jest.fn(async (key: string) => stored.get(key) ?? null),
      setItem: jest.fn(async (key: string, value: string) => {
        stored.set(key, value);
      }),
    },
    rpc: jest.fn(async (fn: string) => ({ data: { epoch: fn === 'backup_clear' ? 2 : 1 }, error: null })),
    sessionUserId: jest.fn(async () => account?.userId ?? null),
    isConfigured: () => true,
    auth: {
      getActiveAccount: () => account,
      getGeneration: () => generation,
    },
    ...overrides,
  };
  const service = new BackupService(deps);
  return {
    service,
    deps,
    stored,
    setAccount: (next: ActiveAccount | null) => {
      account = next;
      generation += 1;
    },
  };
}

test('backup is off by default and malformed settings read as off', () => {
  expect(parseBackupSettings(null)).toEqual(DEFAULT_BACKUP_SETTINGS);
  expect(parseBackupSettings('not json')).toEqual(DEFAULT_BACKUP_SETTINGS);
  expect(parseBackupSettings('{"enabled":"yes","epoch":0,"lastSuccessAt":"never"}')).toEqual(DEFAULT_BACKUP_SETTINGS);
  expect(parseBackupSettings('{"enabled":true,"epoch":3,"lastSuccessAt":"2026-12-07T01:00:00.000Z"}')).toEqual({
    enabled: true,
    epoch: 3,
    lastSuccessAt: '2026-12-07T01:00:00.000Z',
    clearedElsewhere: false,
    resetPending: false,
  });
});

test('enable fetches the epoch and stores settings under the account only', async () => {
  const { service, deps, stored } = setup();
  expect(await service.enable()).toEqual({ ok: true });
  expect(deps.rpc).toHaveBeenCalledWith('backup_account');
  expect(service.getSettings(ANA.userId)).toMatchObject({ enabled: true, epoch: 1 });
  expect(JSON.parse(stored.get(backupSettingsKey(ANA.userId)) as string)).toMatchObject({ enabled: true, epoch: 1 });
  expect(service.getSettings(BEN.userId)).toEqual(DEFAULT_BACKUP_SETTINGS);
});

test('enable refuses a session that belongs to another account (§1.5)', async () => {
  const { service, deps } = setup({ sessionUserId: jest.fn(async () => BEN.userId) });
  expect(await service.enable()).toEqual({ ok: false, error: 'accountChanged' });
  expect(deps.rpc).not.toHaveBeenCalled();
  expect(service.getSettings(ANA.userId).enabled).toBe(false);
});

test('enable needs cloud access and configuration', async () => {
  expect(await setup({ isConfigured: () => false }).service.enable()).toEqual({ ok: false, error: 'notConfigured' });
  const paused = setup();
  paused.setAccount({ ...ANA, cloudPaused: true });
  expect(await paused.service.enable()).toEqual({ ok: false, error: 'cloudPaused' });
  expect(paused.deps.rpc).not.toHaveBeenCalled();
  expect(await setup({ sessionUserId: jest.fn(async () => null) }).service.enable()).toEqual({
    ok: false,
    error: 'cloudPaused',
  });
});

test('a network failure leaves backup off', async () => {
  const { service } = setup({
    rpc: jest.fn(async () => ({ data: null, error: { message: 'TypeError: Network request failed', code: '' } })),
  });
  expect(await service.enable()).toEqual({ ok: false, error: 'network' });
  expect(service.getSettings(ANA.userId).enabled).toBe(false);
});

test('an answer that arrives after an account switch is thrown away', async () => {
  let release: () => void = () => {};
  const harness = setup({
    rpc: jest.fn(
      () =>
        new Promise<{ data: unknown; error: unknown }>(resolve => {
          release = () => resolve({ data: { epoch: 1 }, error: null });
        }),
    ),
  });
  const pending = harness.service.enable();
  await Promise.resolve();
  await Promise.resolve();
  expect(harness.service.isBusy(ANA.userId)).toBe(true);
  harness.setAccount(BEN);
  release();
  expect(await pending).toEqual({ ok: false, error: 'accountChanged' });
  expect(harness.service.getSettings(ANA.userId).enabled).toBe(false);
  expect(harness.service.isBusy(ANA.userId)).toBe(false);
  expect(harness.stored.size).toBe(0);
});

test('disable is local and keeps the epoch', async () => {
  const { service, deps } = setup();
  await service.enable();
  (deps.rpc as jest.Mock).mockClear();
  expect(await service.disable()).toEqual({ ok: true });
  expect(deps.rpc).not.toHaveBeenCalled();
  expect(service.getSettings(ANA.userId)).toMatchObject({ enabled: false, epoch: 1 });
});

test('clearing cloud backups turns backup off only after the server confirms', async () => {
  const { service, deps } = setup();
  await service.enable();
  await service.recordSuccess(ANA.userId, new Date('2026-12-07T02:00:00Z'));
  expect(await service.clearCloud()).toEqual({ ok: true });
  expect(deps.rpc).toHaveBeenLastCalledWith('backup_clear');
  expect(service.getSettings(ANA.userId)).toEqual({
    enabled: false,
    epoch: 2,
    lastSuccessAt: null,
    clearedElsewhere: false,
    resetPending: false,
  });

  const failing = setup({ rpc: jest.fn(async () => ({ data: null, error: { code: 'P0001', message: 'boom' } })) });
  await failing.service.load(ANA.userId);
  expect(await failing.service.clearCloud()).toEqual({ ok: false, error: 'unknown' });
});

test('a clear from another phone turns backup off once and shows the notice', async () => {
  const { service } = setup();
  await service.enable();
  expect(await service.markClearedElsewhere(ANA.userId, 2)).toEqual({ ok: true });
  expect(service.getSettings(ANA.userId)).toMatchObject({ enabled: false, epoch: 2, clearedElsewhere: true });
  await service.dismissClearedNotice(ANA.userId);
  // A late duplicate for the same epoch doesn't bring the notice back.
  await service.markClearedElsewhere(ANA.userId, 2);
  expect(service.getSettings(ANA.userId).clearedElsewhere).toBe(false);
});

test('settings that fail to save are not applied', async () => {
  const { service } = setup({
    store: {
      getItem: jest.fn(async () => null),
      setItem: jest.fn(async () => {
        throw new Error('keychain locked');
      }),
    },
  });
  expect(await service.enable()).toEqual({ ok: false, error: 'storage' });
  expect(service.getSettings(ANA.userId).enabled).toBe(false);
});

test('errors are classified by whether the server answered', () => {
  expect(classifyBackupError(new TypeError('Network request failed'))).toBe('network');
  expect(classifyBackupError({ code: '', message: 'fetch failed' })).toBe('network');
  expect(classifyBackupError({ code: 'PGRST301', message: 'JWT expired' })).toBe('cloudPaused');
  expect(classifyBackupError({ code: '22023', message: 'bad' })).toBe('unknown');
});

test('clearing and a clear from another phone reset local sync for that account (§6.3)', async () => {
  const onCloudCleared = jest.fn(async () => undefined);
  const { service } = setup({ onCloudCleared });
  await service.enable();
  expect(await service.clearCloud()).toEqual({ ok: true });
  expect(onCloudCleared).toHaveBeenLastCalledWith(ANA.userId);
  await service.markClearedElsewhere(BEN.userId, 4);
  expect(onCloudCleared).toHaveBeenLastCalledWith(BEN.userId);
});

test('a failed local reset still reports the confirmed cloud clear and stays pending', async () => {
  const onCloudCleared = jest.fn(async () => Promise.reject(new Error('db')));
  const { service, stored } = setup({ onCloudCleared });
  await service.enable();
  expect(await service.clearCloud()).toEqual({ ok: true });
  expect(service.getSettings(ANA.userId)).toMatchObject({ enabled: false, resetPending: true });
  expect(JSON.parse(stored.get(backupSettingsKey(ANA.userId)) as string)).toMatchObject({ resetPending: true });
});

test('a pending reset is retried by a repeat clear notice for the same epoch', async () => {
  const onCloudCleared = jest.fn<Promise<void>, [string]>().mockRejectedValueOnce(new Error('db'));
  onCloudCleared.mockResolvedValue(undefined);
  const { service } = setup({ onCloudCleared });
  await service.load(ANA.userId);
  expect(await service.markClearedElsewhere(ANA.userId, 3)).toEqual({ ok: true });
  expect(service.getSettings(ANA.userId).resetPending).toBe(true);
  // Same epoch again: already handled, but the reset is still owed.
  expect(await service.markClearedElsewhere(ANA.userId, 3)).toEqual({ ok: true });
  expect(onCloudCleared).toHaveBeenCalledTimes(2);
  expect(service.getSettings(ANA.userId).resetPending).toBe(false);
  // Nothing left: a third notice doesn't reset again.
  await service.markClearedElsewhere(ANA.userId, 3);
  expect(onCloudCleared).toHaveBeenCalledTimes(2);
});

test('a pending reset is retried when the settings are next loaded', async () => {
  const onCloudCleared = jest.fn(async () => undefined);
  const { service, stored } = setup({ onCloudCleared });
  stored.set(
    backupSettingsKey(ANA.userId),
    JSON.stringify({ enabled: false, epoch: 2, lastSuccessAt: null, clearedElsewhere: false, resetPending: true }),
  );
  await service.load(ANA.userId);
  expect(await service.finishPendingReset(ANA.userId)).toBe(true);
  expect(onCloudCleared).toHaveBeenCalledTimes(1);
  expect(JSON.parse(stored.get(backupSettingsKey(ANA.userId)) as string)).toMatchObject({ resetPending: false });
});

test('backup isn’t turned on again while the local reset still fails', async () => {
  const onCloudCleared = jest.fn<Promise<void>, [string]>(async () => {
    throw new Error('db');
  });
  const { service } = setup({ onCloudCleared });
  await service.enable();
  await service.clearCloud();
  expect(await service.enable()).toEqual({ ok: false, error: 'storage' });
  expect(service.getSettings(ANA.userId)).toMatchObject({ enabled: false, resetPending: true });
  onCloudCleared.mockResolvedValue(undefined);
  expect(await service.enable()).toEqual({ ok: true });
  expect(service.getSettings(ANA.userId)).toMatchObject({ enabled: true, resetPending: false });
});

test('forget removes one account’s settings only', async () => {
  const { service, deps, stored } = setup();
  const removeItem = jest.fn(async (key: string) => {
    stored.delete(key);
  });
  deps.store.removeItem = removeItem;
  await service.enable();
  stored.set(backupSettingsKey(BEN.userId), JSON.stringify({ enabled: true, epoch: 1 }));
  expect(await service.forget(ANA.userId)).toEqual({ ok: true });
  expect(removeItem).toHaveBeenCalledWith(backupSettingsKey(ANA.userId));
  expect(stored.has(backupSettingsKey(ANA.userId))).toBe(false);
  expect(stored.has(backupSettingsKey(BEN.userId))).toBe(true);
  expect(service.isLoaded(ANA.userId)).toBe(false);
});
