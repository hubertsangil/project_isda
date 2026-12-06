import {
  AuthService,
  ACTIVE_ACCOUNT_KEY,
  CONFIRM_REDIRECT_URL,
  RESET_REDIRECT_URL,
  authLinkKind,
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
    setSession: jest.fn(),
    updateUser: jest.fn(),
    resetPasswordForEmail: jest.fn(async () => ({ data: {}, error: null })),
    resend: jest.fn(async () => ({ data: {}, error: null })),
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

describe('AuthService email links', () => {
  const tokens = '#access_token=at&refresh_token=rt&type=';

  it('recognises only the two auth links', () => {
    expect(authLinkKind(CONFIRM_REDIRECT_URL + tokens + 'signup')).toBe('confirm');
    expect(authLinkKind(RESET_REDIRECT_URL + '?x=1')).toBe('reset');
    expect(authLinkKind('linaw://other')).toBeNull();
    expect(authLinkKind('https://example.com/auth/reset')).toBeNull();
  });

  it('ignores other URLs', async () => {
    const { service, auth } = setup();
    await service.start();
    await service.handleLink('linaw://somewhere');
    expect(auth.setSession).not.toHaveBeenCalled();
    expect(service.getState()).toEqual({ status: 'signedOut' });
  });

  it('a confirmation link signs the user in', async () => {
    const { service, auth, store } = setup();
    auth.setSession.mockResolvedValue({ data: { user, session: {} }, error: null });
    await service.start();
    await service.handleLink(CONFIRM_REDIRECT_URL + tokens + 'signup');
    expect(auth.setSession).toHaveBeenCalledWith({ access_token: 'at', refresh_token: 'rt' });
    expect(service.getState()).toEqual({
      status: 'signedIn',
      account: { userId: 'user-1', email: 'a@example.com', cloudPaused: false },
    });
    expect(store.data.get(ACTIVE_ACCOUNT_KEY)).toBe(stored());
  });

  it('an expired reset link leaves a notice and no session', async () => {
    const { service, auth } = setup();
    await service.start();
    await service.handleLink(
      RESET_REDIRECT_URL + '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid',
    );
    expect(auth.setSession).not.toHaveBeenCalled();
    expect(service.getState()).toEqual({
      status: 'signedOut',
      notice: { kind: 'linkExpired', link: 'reset' },
    });
    service.clearNotice();
    expect(service.getState()).toEqual({ status: 'signedOut' });
  });

  it('a link without tokens is invalid', async () => {
    const { service } = setup();
    await service.start();
    await service.handleLink(CONFIRM_REDIRECT_URL);
    expect(service.getState()).toEqual({
      status: 'signedOut',
      notice: { kind: 'linkInvalid', link: 'confirm' },
    });
  });

  it('a broken link never interrupts a signed-in user', async () => {
    const { service } = setup({ [ACTIVE_ACCOUNT_KEY]: stored() });
    await service.start();
    await service.handleLink(CONFIRM_REDIRECT_URL + '#error=server_error');
    expect(service.getState().status).toBe('signedIn');
  });

  it('a reset link asks for a new password, then signs in', async () => {
    const { service, auth, store, emit } = setup();
    auth.setSession.mockImplementation(async () => {
      // supabase-js announces the link's session; it must not sign anyone in.
      emit('SIGNED_IN', { user });
      return { data: { user, session: {} }, error: null };
    });
    await service.start();
    await service.handleLink(RESET_REDIRECT_URL + tokens + 'recovery');
    await flush();
    expect(service.getState()).toEqual({ status: 'passwordReset', email: 'a@example.com' });
    expect(store.data.has(ACTIVE_ACCOUNT_KEY)).toBe(false);

    auth.updateUser.mockResolvedValue({ data: { user }, error: null });
    await expect(service.completePasswordReset('New-pass1!')).resolves.toEqual({ ok: true });
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'New-pass1!' });
    expect(service.getState().status).toBe('signedIn');
  });

  it('reports a reused password in plain terms', async () => {
    const { service, auth } = setup();
    auth.setSession.mockResolvedValue({ data: { user, session: {} }, error: null });
    await service.start();
    await service.handleLink(RESET_REDIRECT_URL + tokens + 'recovery');
    auth.updateUser.mockResolvedValue({ data: { user: null }, error: { code: 'same_password' } });
    await expect(service.completePasswordReset('Old-pass1!')).resolves.toEqual({
      ok: false,
      error: { kind: 'samePassword' },
    });
    expect(service.getState().status).toBe('passwordReset');
  });

  it('cancelling a reset reopens the earlier account with cloud paused', async () => {
    const other = { id: 'user-2', email: 'b@example.com' };
    const { service, auth, store } = setup({ [ACTIVE_ACCOUNT_KEY]: stored() });
    auth.setSession.mockResolvedValue({ data: { user: other, session: {} }, error: null });
    await service.start();
    await service.handleLink(RESET_REDIRECT_URL + tokens + 'recovery');
    expect(service.getState()).toEqual({ status: 'passwordReset', email: 'b@example.com' });

    await service.cancelPasswordReset();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(service.getState()).toEqual({
      status: 'signedIn',
      account: { userId: 'user-1', email: 'a@example.com', cloudPaused: true },
    });
    expect(store.data.has(SUPABASE_SESSION_KEY)).toBe(false);
  });

  it('pauses cloud when the stored session belongs to someone else', async () => {
    const { service, store } = setup({
      [ACTIVE_ACCOUNT_KEY]: stored(),
      [SUPABASE_SESSION_KEY]: JSON.stringify({ user: { id: 'user-2' } }),
    });
    await service.start();
    expect(service.getState()).toEqual({
      status: 'signedIn',
      account: { userId: 'user-1', email: 'a@example.com', cloudPaused: true },
    });
    expect(store.data.has(SUPABASE_SESSION_KEY)).toBe(false);
  });

  it('sends reset and confirmation emails back to the app', async () => {
    const { service, auth } = setup();
    await expect(service.requestPasswordReset('a@example.com')).resolves.toEqual({ ok: true });
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('a@example.com', {
      redirectTo: RESET_REDIRECT_URL,
    });
    await expect(service.resendConfirmation('a@example.com')).resolves.toEqual({ ok: true });
    expect(auth.resend).toHaveBeenCalledWith({
      type: 'signup',
      email: 'a@example.com',
      options: { emailRedirectTo: CONFIRM_REDIRECT_URL },
    });
    auth.signUp.mockResolvedValue({ data: { user, session: null }, error: null });
    await service.signUp('a@example.com', 'Pass-word1!');
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ options: { emailRedirectTo: CONFIRM_REDIRECT_URL } }),
    );
  });
});

describe('AuthService per-account work', () => {
  it('stops work on logout and restarts it for the next account', async () => {
    const { service, auth } = setup({ [ACTIVE_ACCOUNT_KEY]: stored() });
    const cleanups: string[] = [];
    const runs: string[] = [];
    service.onActiveAccount(({ account }) => {
      runs.push(account.userId);
      return () => cleanups.push(account.userId);
    });
    await service.start();
    expect(runs).toEqual(['user-1']);

    const before = service.getGeneration();
    await service.signOut();
    expect(cleanups).toEqual(['user-1']);
    expect(service.getGeneration()).toBeGreaterThan(before);

    auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: 'user-2', email: 'b@example.com' }, session: {} },
      error: null,
    });
    await service.signIn('b@example.com', 'pw');
    expect(runs).toEqual(['user-1', 'user-2']);
  });

  it('stops work when cloud is paused and on unregister', async () => {
    const { service, emit } = setup({ [ACTIVE_ACCOUNT_KEY]: stored() });
    await service.start();
    const cleanup = jest.fn();
    const contexts: boolean[] = [];
    const unregister = service.onActiveAccount(({ account }) => {
      contexts.push(account.cloudPaused);
      return cleanup;
    });
    emit('SIGNED_OUT', null);
    await flush();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(contexts).toEqual([false, true]);
    unregister();
    expect(cleanup).toHaveBeenCalledTimes(2);
  });
});

describe('AuthService duplicate sign-up', () => {
  it('reports an existing account that Supabase hides behind a placeholder user', async () => {
    const { service, auth } = setup();
    auth.signUp.mockResolvedValue({
      data: { user: { ...user, identities: [] }, session: null },
      error: null,
    });
    await expect(service.signUp('a@example.com', 'password1')).resolves.toEqual({
      ok: false,
      error: { kind: 'alreadyRegistered' },
    });
  });

  it('still asks a new user to confirm their email', async () => {
    const { service, auth } = setup();
    auth.signUp.mockResolvedValue({
      data: { user: { ...user, identities: [{ id: 'i' }] }, session: null },
      error: null,
    });
    await expect(service.signUp('a@example.com', 'password1')).resolves.toEqual({
      ok: true,
      needsConfirmation: true,
    });
  });
});
