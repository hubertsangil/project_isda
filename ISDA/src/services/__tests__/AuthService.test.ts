import {
  AuthService,
  ACTIVE_ACCOUNT_KEY,
  classifyAuthError,
  type AuthClient,
  type AuthState,
} from '../AuthService';
import { SUPABASE_SESSION_KEY } from '../supabase';
import type { SecureStore } from '../auth/secureStore';

jest.mock('../supabase', () => ({
  SUPABASE_SESSION_KEY: 'supabase-session',
  supabase: { auth: {} },
  isSupabaseConfigured: () => true,
}));

type Callback = (event: string, session: unknown) => void;

function makeStore(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const store = {
    data,
    getItem: jest.fn(async (k: string) => data.get(k) ?? null),
    setItem: jest.fn(async (k: string, v: string) => {
      data.set(k, v);
    }),
    removeItem: jest.fn(async (k: string) => {
      data.delete(k);
    }),
  };
  return store as typeof store & SecureStore;
}

function makeAuth() {
  let callback: Callback = () => {};
  const unsubscribe = jest.fn();
  const auth = {
    onAuthStateChange: jest.fn((cb: Callback) => {
      callback = cb;
      return { data: { subscription: { unsubscribe } } };
    }),
    signInWithPassword: jest.fn(),
    signUp: jest.fn(),
    signOut: jest.fn(async () => ({ error: null })),
  };
  return {
    auth,
    unsubscribe,
    emit: (event: string, session: unknown) => callback(event, session),
  };
}

const user = { id: 'user-1', email: 'a@example.com' };
const stored = (cloudPaused = false) =>
  JSON.stringify({ userId: 'user-1', email: 'a@example.com', cloudPaused });
const flush = () => new Promise<void>(r => setImmediate(r));

function setup(initial: Record<string, string> = {}, configured = true) {
  const store = makeStore(initial);
  const { auth, unsubscribe, emit } = makeAuth();
  const service = new AuthService({
    auth: auth as unknown as AuthClient,
    store,
    isConfigured: () => configured,
  });
  return { service, store, auth, unsubscribe, emit };
}

describe('AuthService bootstrap', () => {
  it('opens a stored account without the network', async () => {
    const { service, auth } = setup({ [ACTIVE_ACCOUNT_KEY]: stored() });
    await service.start();
    expect(service.getState()).toEqual({
      status: 'signedIn',
      account: { userId: 'user-1', email: 'a@example.com', cloudPaused: false },
    });
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('is signed out with no account and removes a leftover session', async () => {
    const { service, store } = setup({ [SUPABASE_SESSION_KEY]: 'stale' });
    await service.start();
    expect(service.getState()).toEqual({ status: 'signedOut' });
    expect(store.data.has(SUPABASE_SESSION_KEY)).toBe(false);
  });

  it('reports a recoverable error when secure storage fails, then retries', async () => {
    const { service, store } = setup({ [ACTIVE_ACCOUNT_KEY]: stored() });
    store.getItem.mockRejectedValueOnce(new Error('keystore locked'));
    await service.start();
    expect(service.getState().status).toBe('error');
    await service.start();
    expect(service.getState().status).toBe('signedIn');
  });

  it('subscribes once and unsubscribes on stop', async () => {
    const { service, auth, unsubscribe } = setup();
    await service.start();
    await service.start();
    expect(auth.onAuthStateChange).toHaveBeenCalledTimes(1);
    service.stop();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it('notifies listeners of each state', async () => {
    const { service } = setup();
    const seen: AuthState['status'][] = [];
    service.subscribe(s => seen.push(s.status));
    await service.start();
    expect(seen).toEqual(['loading', 'signedOut']);
  });
});

describe('AuthService sign-in', () => {
  it('activates the account and stores it', async () => {
    const { service, store, auth } = setup();
    await service.start();
    auth.signInWithPassword.mockResolvedValue({
      data: { user, session: {} },
      error: null,
    });
    await expect(service.signIn('a@example.com', 'pw')).resolves.toEqual({
      ok: true,
    });
    expect(service.getActiveAccount()?.userId).toBe('user-1');
    expect(JSON.parse(store.data.get(ACTIVE_ACCOUNT_KEY)!)).toMatchObject({
      userId: 'user-1',
    });
  });

  it('returns a typed error and stays signed out', async () => {
    const { service, auth } = setup();
    await service.start();
    auth.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: {
        code: 'invalid_credentials',
        status: 400,
        message: 'Invalid login credentials',
      },
    });
    await expect(service.signIn('a@example.com', 'bad')).resolves.toEqual({
      ok: false,
      error: { kind: 'invalidCredentials' },
    });
    expect(service.getState().status).toBe('signedOut');
  });

  it('does not activate when storing the account fails', async () => {
    const { service, store, auth } = setup();
    await service.start();
    auth.signInWithPassword.mockResolvedValue({
      data: { user, session: {} },
      error: null,
    });
    store.setItem.mockRejectedValueOnce(new Error('write failed'));
    await expect(service.signIn('a@example.com', 'pw')).resolves.toEqual({
      ok: false,
      error: { kind: 'storage' },
    });
    expect(service.getState().status).toBe('signedOut');
  });

  it('refuses when Supabase is not configured', async () => {
    const { service, auth } = setup({}, false);
    await expect(service.signIn('a@example.com', 'pw')).resolves.toEqual({
      ok: false,
      error: { kind: 'notConfigured' },
    });
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('does not treat an unconfirmed sign-up as signed in', async () => {
    const { service, auth } = setup();
    await service.start();
    auth.signUp.mockResolvedValue({
      data: { user, session: null },
      error: null,
    });
    await expect(service.signUp('a@example.com', 'pw')).resolves.toEqual({
      ok: true,
      needsConfirmation: true,
    });
    expect(service.getState().status).toBe('signedOut');
  });
});

describe('AuthService session events', () => {
  it('pauses cloud work but keeps local access when the server rejects the refresh', async () => {
    const { service, store, emit } = setup({ [ACTIVE_ACCOUNT_KEY]: stored() });
    await service.start();
    emit('SIGNED_OUT', null);
    await flush();
    expect(service.getState()).toEqual({
      status: 'signedIn',
      account: { userId: 'user-1', email: 'a@example.com', cloudPaused: true },
    });
    expect(JSON.parse(store.data.get(ACTIVE_ACCOUNT_KEY)!).cloudPaused).toBe(
      true,
    );
  });

  it('clears cloud paused when the same user signs in again', async () => {
    const { service, emit } = setup({ [ACTIVE_ACCOUNT_KEY]: stored(true) });
    await service.start();
    emit('SIGNED_IN', { user });
    await flush();
    expect(service.getActiveAccount()?.cloudPaused).toBe(false);
  });

  it('never grants local access from a session event alone', async () => {
    const { service, emit } = setup();
    await service.start();
    emit('SIGNED_IN', { user });
    await flush();
    expect(service.getState().status).toBe('signedOut');
  });
});

describe('AuthService logout', () => {
  it('works offline: clears the account and the stored session', async () => {
    const { service, store, auth, emit } = setup({
      [ACTIVE_ACCOUNT_KEY]: stored(),
      [SUPABASE_SESSION_KEY]: 'tokens',
    });
    await service.start();
    auth.signOut.mockImplementation(async () => {
      emit('SIGNED_OUT', null);
      throw new Error('Network request failed');
    });
    await service.signOut();
    expect(service.getState()).toEqual({ status: 'signedOut' });
    expect(store.data.has(ACTIVE_ACCOUNT_KEY)).toBe(false);
    expect(store.data.has(SUPABASE_SESSION_KEY)).toBe(false);
  });

  it('removes the account pointer before revoking on the server', async () => {
    const { service, store, auth } = setup({ [ACTIVE_ACCOUNT_KEY]: stored() });
    await service.start();
    auth.signOut.mockImplementation(async () => {
      expect(store.data.has(ACTIVE_ACCOUNT_KEY)).toBe(false);
      return { error: null };
    });
    await service.signOut();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('classifyAuthError', () => {
  it.each([
    [{ code: 'email_not_confirmed' }, 'emailNotConfirmed'],
    [{ code: 'user_already_exists' }, 'alreadyRegistered'],
    [{ status: 429 }, 'rateLimited'],
    [new Error('Network request failed'), 'network'],
    [new Error('boom'), 'unknown'],
  ])('%p → %s', (error, kind) => {
    expect(classifyAuthError(error)).toBe(kind);
  });
});
