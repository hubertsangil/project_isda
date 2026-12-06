/**
 * AuthService - F-01: auth state, offline sessions and logout.
 *
 * Implements DATA_POLICY §1:
 * - States: loading → signedOut | signedIn (optionally cloud paused), or a
 *   recoverable bootstrap error.
 * - The active account lives in secure storage. After one online sign-in it
 *   opens offline on every relaunch with no expiry; the network is never asked.
 * - A refresh the server rejects (supabase-js emits SIGNED_OUT) pauses cloud
 *   work but keeps local access. Only an explicit logout clears the account.
 * - Logout works offline: the account pointer goes first, so a crash midway
 *   never leaves the old account reachable.
 */

import type {
  AuthChangeEvent,
  Session,
  SupabaseClient,
  User,
} from '@supabase/supabase-js';
import {
  isAuthApiError,
  isAuthRetryableFetchError,
} from '@supabase/supabase-js';
import {
  secureStore as defaultStore,
  type SecureStore,
} from './auth/secureStore';
import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_SESSION_KEY,
} from './supabase';

export const ACTIVE_ACCOUNT_KEY = 'active-account';

const REVOKE_TIMEOUT_MS = 8000;

export interface ActiveAccount {
  userId: string;
  email: string;
  /** The server rejected the refresh token: local work continues, cloud work waits. */
  cloudPaused: boolean;
}

export type AuthState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'signedOut' }
  | { status: 'signedIn'; account: ActiveAccount };

export type AuthErrorKind =
  | 'invalidCredentials'
  | 'emailNotConfirmed'
  | 'alreadyRegistered'
  | 'weakPassword'
  | 'rateLimited'
  | 'network'
  | 'notConfigured'
  | 'storage'
  | 'unknown';

export interface AuthFailure {
  kind: AuthErrorKind;
}

export type SignInResult = { ok: true } | { ok: false; error: AuthFailure };
export type SignUpResult =
  | { ok: true; needsConfirmation: boolean }
  | { ok: false; error: AuthFailure };

/** The slice of supabase.auth this service uses, so tests can pass a fake. */
export type AuthClient = Pick<
  SupabaseClient['auth'],
  'signInWithPassword' | 'signUp' | 'signOut' | 'onAuthStateChange'
>;

export interface AuthServiceDeps {
  auth: AuthClient;
  store: SecureStore;
  isConfigured: () => boolean;
}

type Listener = (state: AuthState) => void;

export function classifyAuthError(error: unknown): AuthErrorKind {
  if (isAuthRetryableFetchError(error)) return 'network';
  const code = (error as { code?: string } | null)?.code;
  const status = (error as { status?: number } | null)?.status;
  switch (code) {
    case 'invalid_credentials':
      return 'invalidCredentials';
    case 'email_not_confirmed':
      return 'emailNotConfirmed';
    case 'user_already_exists':
    case 'email_exists':
      return 'alreadyRegistered';
    case 'weak_password':
      return 'weakPassword';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'rateLimited';
  }
  if (status === 429) return 'rateLimited';
  if (isAuthApiError(error)) return 'unknown';
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  if (message.includes('network') || message.includes('fetch'))
    return 'network';
  return 'unknown';
}

function parseAccount(raw: string | null): ActiveAccount | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<ActiveAccount>;
    if (typeof value.userId !== 'string' || !value.userId) return null;
    return {
      userId: value.userId,
      email: typeof value.email === 'string' ? value.email : '',
      cloudPaused: value.cloudPaused === true,
    };
  } catch {
    return null;
  }
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
): Promise<T | 'timeout'> {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve('timeout'), ms);
    promise.then(
      value => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve('timeout');
      },
    );
  });
}

export class AuthService {
  private state: AuthState = { status: 'loading' };
  private listeners = new Set<Listener>();
  private unsubscribeSupabase: (() => void) | null = null;
  private loggingOut = false;
  /** Serialises secure-storage writes so events cannot interleave. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly deps: AuthServiceDeps) {}

  getState(): AuthState {
    return this.state;
  }

  /** The signed-in account, read from local state only (works offline). */
  getActiveAccount(): ActiveAccount | null {
    return this.state.status === 'signedIn' ? this.state.account : null;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Restores the active account from secure storage and listens for session
   * events. Safe to call again after an error (retry) or after stop().
   */
  async start(): Promise<void> {
    if (!this.unsubscribeSupabase) {
      const { data } = this.deps.auth.onAuthStateChange((event, session) => {
        // Never await inside the supabase callback: it holds the auth lock.
        this.enqueue(() => this.handleAuthEvent(event, session)).catch(
          () => undefined,
        );
      });
      this.unsubscribeSupabase = () => data.subscription.unsubscribe();
    }

    this.setState({ status: 'loading' });
    await this.enqueue(async () => {
      try {
        const account = parseAccount(
          await this.deps.store.getItem(ACTIVE_ACCOUNT_KEY),
        );
        if (account) {
          this.setState({ status: 'signedIn', account });
        } else {
          // A session without an account pointer is left over from a logout
          // that crashed midway. Remove it so it cannot be resumed.
          await this.deps.store.removeItem(SUPABASE_SESSION_KEY);
          this.setState({ status: 'signedOut' });
        }
      } catch {
        this.setState({
          status: 'error',
          message:
            'Linaw couldn’t read your sign-in from this phone’s secure storage.',
        });
      }
    });
  }

  /** Stops listening for session events. Call on unmount. */
  stop(): void {
    this.unsubscribeSupabase?.();
    this.unsubscribeSupabase = null;
  }

  async signIn(email: string, password: string): Promise<SignInResult> {
    if (!this.deps.isConfigured())
      return { ok: false, error: { kind: 'notConfigured' } };
    let data: Awaited<ReturnType<AuthClient['signInWithPassword']>>['data'];
    try {
      const result = await this.deps.auth.signInWithPassword({
        email,
        password,
      });
      if (result.error)
        return { ok: false, error: { kind: classifyAuthError(result.error) } };
      data = result.data;
    } catch (error) {
      return { ok: false, error: { kind: classifyAuthError(error) } };
    }
    if (!data.user) return { ok: false, error: { kind: 'unknown' } };
    try {
      await this.enqueue(() => this.activate(data.user));
    } catch {
      return { ok: false, error: { kind: 'storage' } };
    }
    return { ok: true };
  }

  async signUp(email: string, password: string): Promise<SignUpResult> {
    if (!this.deps.isConfigured())
      return { ok: false, error: { kind: 'notConfigured' } };
    try {
      const { data, error } = await this.deps.auth.signUp({ email, password });
      if (error)
        return { ok: false, error: { kind: classifyAuthError(error) } };
      // With email confirmation on there is no session: the user is not active yet.
      if (!data.session || !data.user)
        return { ok: true, needsConfirmation: true };
      await this.enqueue(() => this.activate(data.user!));
      return { ok: true, needsConfirmation: false };
    } catch (error) {
      if (error instanceof Error && error.name === 'SecureStoreError') {
        return { ok: false, error: { kind: 'storage' } };
      }
      return { ok: false, error: { kind: classifyAuthError(error) } };
    }
  }

  /**
   * Explicit logout (DATA_POLICY §1.3). Works offline. Local records stay on
   * the phone under their owner ID; removing them is #97's job.
   */
  async signOut(): Promise<void> {
    this.loggingOut = true;
    try {
      await this.enqueue(async () => {
        // 1. Sync worker stop and generation bump land with #96.
        // 2. Remove the account pointer: local access ends here.
        await this.deps.store.removeItem(ACTIVE_ACCOUNT_KEY);
        // 3. Back to the sign-in screen.
        this.setState({ status: 'signedOut' });
      });
      // 4. Revoke this session on the server if we can reach it.
      await withTimeout(
        this.deps.auth.signOut({ scope: 'local' }),
        REVOKE_TIMEOUT_MS,
      );
      // Offline, supabase-js keeps the stored session after a failed revoke.
      await this.deps.store
        .removeItem(SUPABASE_SESSION_KEY)
        .catch(() => undefined);
    } finally {
      this.loggingOut = false;
    }
  }

  private async handleAuthEvent(
    event: AuthChangeEvent,
    session: Session | null,
  ): Promise<void> {
    if (this.loggingOut) return;
    switch (event) {
      case 'SIGNED_IN':
      case 'TOKEN_REFRESHED':
      case 'USER_UPDATED':
        // Only an account the user already signed in to here is resumed;
        // a session alone never grants local access.
        if (session?.user && this.state.status === 'signedIn') {
          await this.activate(session.user).catch(() => undefined);
        }
        return;
      case 'SIGNED_OUT':
        // We did not ask for this, so the server rejected the refresh token.
        if (
          this.state.status === 'signedIn' &&
          !this.state.account.cloudPaused
        ) {
          const account = { ...this.state.account, cloudPaused: true };
          this.setState({ status: 'signedIn', account });
          await this.deps.store
            .setItem(ACTIVE_ACCOUNT_KEY, JSON.stringify(account))
            .catch(() => undefined);
        }
        return;
      default:
        return;
    }
  }

  /**
   * Makes `user` the active account. Signing in as a different user is an
   * account switch: the old account's records stay, hidden by owner ID.
   */
  private async activate(user: User): Promise<void> {
    const current = this.getActiveAccount();
    const account: ActiveAccount = {
      userId: user.id,
      email: user.email ?? '',
      cloudPaused: false,
    };
    if (
      current &&
      current.userId === account.userId &&
      current.email === account.email &&
      !current.cloudPaused
    ) {
      return;
    }
    await this.deps.store.setItem(ACTIVE_ACCOUNT_KEY, JSON.stringify(account));
    this.setState({ status: 'signedIn', account });
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private setState(next: AuthState): void {
    this.state = next;
    this.listeners.forEach(listener => listener(next));
  }
}

/** The app-wide auth service. */
export const authService = new AuthService({
  auth: supabase.auth,
  store: defaultStore,
  isConfigured: isSupabaseConfigured,
});
