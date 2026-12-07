import { AccountDeletionService, type AccountDeletionDeps } from '../AccountDeletionService';
import type { ActiveAccount } from '../../AuthService';

const ANA: ActiveAccount = { userId: 'user-ana', email: 'ana@example.com', cloudPaused: false };
const AT = '2026-12-07T05:00:00.000Z';

function setup(overrides: Partial<AccountDeletionDeps> = {}) {
  let account: ActiveAccount | null = ANA;
  let generation = 1;
  const deps: AccountDeletionDeps = {
    insertRequest: jest.fn(async () => ({ data: { requested_at: AT }, error: null })),
    readPending: jest.fn(async () => ({ data: [], error: null })),
    sessionUserId: jest.fn(async () => account?.userId ?? null),
    isConfigured: () => true,
    auth: { getActiveAccount: () => account, getGeneration: () => generation },
    ...overrides,
  };
  return {
    service: new AccountDeletionService(deps),
    deps,
    setAccount: (next: ActiveAccount | null) => {
      account = next;
      generation += 1;
    },
  };
}

test('a request succeeds only with the stored row the server returned', async () => {
  const { service, deps } = setup();
  expect(await service.request(ANA.userId, 1)).toEqual({ ok: true, requestedAt: AT });
  expect(deps.insertRequest).toHaveBeenCalledWith(ANA.userId);

  const empty = setup({ insertRequest: jest.fn(async () => ({ data: null, error: null })) });
  expect(await empty.service.request(ANA.userId, 1)).toEqual({ ok: false, error: 'unknown' });
});

test('asking again reports the request already pending', async () => {
  const { service } = setup({
    insertRequest: jest.fn(async () => ({ data: null, error: { code: '23505', message: 'duplicate' } })),
    readPending: jest.fn(async () => ({ data: [{ requested_at: AT }], error: null })),
  });
  expect(await service.request(ANA.userId, 1)).toEqual({ ok: true, requestedAt: AT });
});

test('offline, paused, unconfigured or another session: nothing is sent or claimed', async () => {
  const offline = setup({ insertRequest: jest.fn(async () => ({ data: null, error: { message: 'Network request failed' } })) });
  expect(await offline.service.request(ANA.userId, 1)).toEqual({ ok: false, error: 'network' });

  const thrown = setup({ insertRequest: jest.fn(async () => Promise.reject(new TypeError('fetch failed'))) });
  expect(await thrown.service.request(ANA.userId, 1)).toEqual({ ok: false, error: 'network' });

  expect(await setup({ isConfigured: () => false }).service.request(ANA.userId, 1)).toEqual({ ok: false, error: 'notConfigured' });

  const paused = setup();
  paused.setAccount({ ...ANA, cloudPaused: true });
  expect(await paused.service.request(ANA.userId, 1)).toEqual({ ok: false, error: 'cloudPaused' });
  expect(paused.deps.insertRequest).not.toHaveBeenCalled();

  const other = setup({ sessionUserId: jest.fn(async () => 'user-ben') });
  expect(await other.service.request(ANA.userId, 1)).toEqual({ ok: false, error: 'accountChanged' });
  expect(other.deps.insertRequest).not.toHaveBeenCalled();
});

test('an answer that arrives after sign-out or a switch is thrown away', async () => {
  let finish: (v: { data: unknown; error: unknown }) => void = () => undefined;
  const { service, setAccount } = setup({
    insertRequest: jest.fn(() => new Promise<{ data: unknown; error: unknown }>(r => (finish = r))),
  });
  const pending = service.request(ANA.userId, 1);
  await Promise.resolve();
  await Promise.resolve();
  setAccount(null);
  finish({ data: { requested_at: AT }, error: null });
  expect(await pending).toEqual({ ok: false, error: 'accountChanged' });
});

test('status reads the pending request, and is unknown when it can’t ask', async () => {
  const pending = setup({ readPending: jest.fn(async () => ({ data: [{ requested_at: AT }], error: null })) });
  expect(await pending.service.status(ANA.userId)).toEqual({ kind: 'pending', requestedAt: AT });
  expect(await setup().service.status(ANA.userId)).toEqual({ kind: 'none' });
  expect(await setup().service.status('user-ben')).toEqual({ kind: 'unknown' });
  const offline = setup({ readPending: jest.fn(async () => ({ data: null, error: { message: 'offline' } })) });
  expect(await offline.service.status(ANA.userId)).toEqual({ kind: 'unknown' });
});

test('a request is bound to the account and generation it was confirmed for', async () => {
  // Switched to another account after the confirmation opened.
  const switched = setup();
  switched.setAccount({ userId: 'user-ben', email: 'ben@example.com', cloudPaused: false });
  expect(await switched.service.request(ANA.userId, 1)).toEqual({ ok: false, error: 'accountChanged' });
  expect(switched.deps.insertRequest).not.toHaveBeenCalled();

  // Signed out and back in to the same account: a different generation.
  const again = setup();
  again.setAccount(ANA);
  expect(await again.service.request(ANA.userId, 1)).toEqual({ ok: false, error: 'accountChanged' });
  expect(again.deps.insertRequest).not.toHaveBeenCalled();
});

test('a switch while the session is checked sends nothing', async () => {
  let switchAccount: () => void = () => undefined;
  const harness = setup({
    sessionUserId: jest.fn(async () => {
      switchAccount();
      return ANA.userId;
    }),
  });
  switchAccount = () => harness.setAccount({ userId: 'user-ben', email: 'ben@example.com', cloudPaused: false });
  expect(await harness.service.request(ANA.userId, 1)).toEqual({ ok: false, error: 'accountChanged' });
  expect(harness.deps.insertRequest).not.toHaveBeenCalled();
});
