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
 * - Email links (confirm sign-up, reset password) come back as
 *   linaw://auth/confirm and linaw://auth/reset. Link URLs carry tokens:
 *   never log them.
 * - Per-account work registers with onActiveAccount() and is stopped on
 *   logout, account switch and cloud pause (DATA_POLICY §1.5).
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

/** Where confirmation emails return. Add both to Supabase → Auth → URL Configuration → Redirect URLs. */
export const CONFIRM_REDIRECT_URL = 'linaw://auth/confirm';
/** Where password-reset emails return. */
export const RESET_REDIRECT_URL = 'linaw://auth/reset';

export type AuthLinkKind = 'confirm' | 'reset';

/** Something the sign-in screen should tell the user after an email link. */
export type AuthNotice =
  | { kind: 'linkExpired'; link: AuthLinkKind }
  | { kind: 'linkInvalid'; link: AuthLinkKind }
  | { kind: 'linkNetwork'; link: AuthLinkKind };

export interface ActiveAccount {
  userId: string;
  email: string;
  /** The server rejected the refresh token: local work continues, cloud work waits. */
  cloudPaused: boolean;
}

export type AuthState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'signedOut'; notice?: AuthNotice }
  | { status: 'signedIn'; account: ActiveAccount }
  /** Opened from a reset link: the user must choose a new password first. */
  | { status: 'passwordReset'; email: string };

export type AuthErrorKind =
  | 'invalidCredentials'
  | 'emailNotConfirmed'
  | 'alreadyRegistered'
  | 'weakPassword'
  | 'samePassword'
  | 'rateLimited'
  | 'network'
  | 'notConfigured'
  | 'storage'
  | 'unknown';

export interface AuthFailure {
  kind: AuthErrorKind;
}

export type SignInResult = { ok: true } | { ok: false; error: AuthFailure };
export type AuthResult = SignInResult;
export type SignUpResult =
  | { ok: true; needsConfirmation: boolean }
  | { ok: false; error: AuthFailure };

/** The slice of supabase.auth this service uses, so tests can pass a fake. */
export type AuthClient = Pick<
  SupabaseClient['auth'],
  | 'signInWithPassword'
  | 'signUp'
  | 'signOut'
  | 'onAuthStateChange'
  | 'setSession'
  | 'updateUser'
  | 'resetPasswordForEmail'
  | 'resend'
>;

/** What a per-account task gets. The generation changes on logout, switch and cloud pause. */
export interface AccountContext {
  account: ActiveAccount;
  generation: number;
}
type AccountTask = (context: AccountContext) => (() => void) | void;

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
    case 'same_password':
      return 'samePassword';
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

/** The user ID inside a stored supabase-js session, if any. */
function sessionUserId(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const id = (JSON.parse(raw) as { user?: { id?: unknown } }).user?.id;
    return typeof id === 'string' ? id : null;
  } catch {
    return null;
  }
}

/** Reads the auth parameters from a link's query and fragment. */
function linkParams(url: string): Map<string, string> {
  const params = new Map<string, string>();
  const parts = url.split('#');
  const query = parts[0].includes('?') ? parts[0].slice(parts[0].indexOf('?') + 1) : '';
  for (const chunk of [query, parts[1] ?? '']) {
    for (const pair of chunk.split('&')) {
      if (!pair) continue;
      const eq = pair.indexOf('=');
      const key = eq < 0 ? pair : pair.slice(0, eq);
      const raw = eq < 0 ? '' : pair.slice(eq + 1);
      try {
        params.set(decodeURIComponent(key), decodeURIComponent(raw.replace(/\+/g, ' ')));
      } catch {
        // Malformed escape: leave this pair out.
      }
    }
  }
  return params;
}

/** The kind of auth link, or null for any other URL. */
export function authLinkKind(url: string): AuthLinkKind | null {
  const base = url.split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase();
  if (base === CONFIRM_REDIRECT_URL) return 'confirm';
  if (base === RESET_REDIRECT_URL) return 'reset';
  return null;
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
  /** While true, supabase session events are ours (from a link) and are ignored. */
  private handlingLink = false;
  private generation = 0;
  private accountKey = '';
  private tasks = new Map<AccountTask, (() => void) | void>();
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

  /** Goes up on logout, account switch and cloud pause; stale work compares against it. */
  getGeneration(): number {
    return this.generation;
  }

  /**
   * Runs `task` for the active account now (if any) and again for each new
   * one. Its cleanup runs on logout, account switch and cloud pause, so
   * subscriptions and background work never outlive their account. Local
   * records are not touched. Returns an unregister function.
   */
  onActiveAccount(task: AccountTask): () => void {
    this.tasks.set(task, undefined);
    const account = this.getActiveAccount();
    if (account) this.runTask(task, account);
    return () => {
      const cleanup = this.tasks.get(task);
      this.tasks.delete(task);
      if (cleanup) cleanup();
    };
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
        if (this.handlingLink) return;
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
          // A session for someone else (left by an unfinished reset link) must
          // never back up this account's surveys: drop it and pause cloud.
          const sessionUser = sessionUserId(
            await this.deps.store.getItem(SUPABASE_SESSION_KEY),
          );
          if (sessionUser && sessionUser !== account.userId) {
            await this.deps.store.removeItem(SUPABASE_SESSION_KEY);
            const paused = { ...account, cloudPaused: true };
            await this.deps.store.setItem(
              ACTIVE_ACCOUNT_KEY,
              JSON.stringify(paused),
            );
            this.setState({ status: 'signedIn', account: paused });
          } else {
            this.setState({ status: 'signedIn', account });
          }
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
      const { data, error } = await this.deps.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: CONFIRM_REDIRECT_URL },
      });
      if (error)
        return { ok: false, error: { kind: classifyAuthError(error) } };
      // With email confirmation on, Supabase hides an existing account behind
      // a placeholder user with no identities instead of returning an error.
      if (data.user && data.user.identities?.length === 0)
        return { ok: false, error: { kind: 'alreadyRegistered' } };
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

  /** Sends a new confirmation email after the first link expired. */
  async resendConfirmation(email: string): Promise<AuthResult> {
    if (!this.deps.isConfigured())
      return { ok: false, error: { kind: 'notConfigured' } };
    try {
      const { error } = await this.deps.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: CONFIRM_REDIRECT_URL },
      });
      if (error) return { ok: false, error: { kind: classifyAuthError(error) } };
      return { ok: true };
    } catch (error) {
      return { ok: false, error: { kind: classifyAuthError(error) } };
    }
  }

  /** Emails a reset link. Supabase answers the same whether or not the account exists. */
  async requestPasswordReset(email: string): Promise<AuthResult> {
    if (!this.deps.isConfigured())
      return { ok: false, error: { kind: 'notConfigured' } };
    try {
      const { error } = await this.deps.auth.resetPasswordForEmail(email, {
        redirectTo: RESET_REDIRECT_URL,
      });
      if (error) return { ok: false, error: { kind: classifyAuthError(error) } };
      return { ok: true };
    } catch (error) {
      return { ok: false, error: { kind: classifyAuthError(error) } };
    }
  }

  /**
   * Handles a URL the app was opened with. Ignores anything that isn't an
   * auth link. A confirmation link signs the user in; a reset link moves to
   * passwordReset. Expired or broken links leave a notice for the sign-in screen.
   */
  async handleLink(url: string): Promise<void> {
    const link = authLinkKind(url);
    if (!link) return;
    const params = linkParams(url);

    const fail = (notice: AuthNotice): void => {
      // Never interrupt a signed-in user for a broken link.
      if (this.state.status !== 'signedIn') {
        this.setState({ status: 'signedOut', notice });
      }
    };

    if (params.has('error') || params.has('error_code')) {
      const expired = params.get('error_code') === 'otp_expired';
      fail({ kind: expired ? 'linkExpired' : 'linkInvalid', link });
      return;
    }
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    if (!accessToken || !refreshToken) {
      fail({ kind: 'linkInvalid', link });
      return;
    }

    this.handlingLink = true;
    let user: User | null = null;
    try {
      const { data, error } = await this.deps.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (error) {
        const kind = classifyAuthError(error);
        fail({ kind: kind === 'network' ? 'linkNetwork' : 'linkExpired', link });
        return;
      }
      user = data.user;
    } catch (error) {
      const kind = classifyAuthError(error);
      fail({ kind: kind === 'network' ? 'linkNetwork' : 'linkInvalid', link });
      return;
    } finally {
      this.handlingLink = false;
    }
    if (!user) {
      fail({ kind: 'linkInvalid', link });
      return;
    }

    if (link === 'reset') {
      this.setState({ status: 'passwordReset', email: user.email ?? '' });
      return;
    }
    const confirmed = user;
    await this.enqueue(() => this.activate(confirmed)).catch(() =>
      fail({ kind: 'linkInvalid', link }),
    );
  }

  /** Sets the new password chosen after a reset link, then signs the user in. */
  async completePasswordReset(password: string): Promise<AuthResult> {
    if (this.state.status !== 'passwordReset')
      return { ok: false, error: { kind: 'unknown' } };
    let user: User;
    try {
      const { data, error } = await this.deps.auth.updateUser({ password });
      if (error) return { ok: false, error: { kind: classifyAuthError(error) } };
      if (!data.user) return { ok: false, error: { kind: 'unknown' } };
      user = data.user;
    } catch (error) {
      return { ok: false, error: { kind: classifyAuthError(error) } };
    }
    try {
      await this.enqueue(() => this.activate(user, true));
    } catch {
      return { ok: false, error: { kind: 'storage' } };
    }
    return { ok: true };
  }

  /**
   * Leaves the reset screen without a new password. The reset session is
   * dropped; an account that was already signed in here reopens, cloud paused
   * because the link replaced its session.
   */
  async cancelPasswordReset(): Promise<void> {
    if (this.state.status !== 'passwordReset') return;
    this.loggingOut = true;
    try {
      await withTimeout(
        this.deps.auth.signOut({ scope: 'local' }),
        REVOKE_TIMEOUT_MS,
      );
      await this.deps.store
        .removeItem(SUPABASE_SESSION_KEY)
        .catch(() => undefined);
    } finally {
      this.loggingOut = false;
    }
    await this.enqueue(async () => {
      const account = parseAccount(
        await this.deps.store.getItem(ACTIVE_ACCOUNT_KEY).catch(() => null),
      );
      if (!account) {
        this.setState({ status: 'signedOut' });
        return;
      }
      const paused = { ...account, cloudPaused: true };
      await this.deps.store
        .setItem(ACTIVE_ACCOUNT_KEY, JSON.stringify(paused))
        .catch(() => undefined);
      this.setState({ status: 'signedIn', account: paused });
    });
  }

  /** The sign-in screen showed the notice; don't show it again. */
  clearNotice(): void {
    if (this.state.status === 'signedOut' && this.state.notice) {
      this.setState({ status: 'signedOut' });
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
  private async activate(user: User, force = false): Promise<void> {
    const current = this.getActiveAccount();
    const account: ActiveAccount = {
      userId: user.id,
      email: user.email ?? '',
      cloudPaused: false,
    };
    if (
      !force &&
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
    const key =
      next.status === 'signedIn'
        ? `${next.account.userId}:${next.account.cloudPaused}`
        : next.status;
    if (key !== this.accountKey) {
      this.accountKey = key;
      this.generation += 1;
      this.restartTasks();
    }
    this.listeners.forEach(listener => listener(next));
  }

  private restartTasks(): void {
    for (const [task, cleanup] of this.tasks) {
      this.tasks.set(task, undefined);
      if (cleanup) {
        try {
          cleanup();
        } catch {
          // A failing cleanup must not block the account change.
        }
      }
    }
    const account = this.getActiveAccount();
    if (!account) return;
    for (const task of this.tasks.keys()) this.runTask(task, account);
  }

  private runTask(task: AccountTask, account: ActiveAccount): void {
    try {
      this.tasks.set(task, task({ account, generation: this.generation }));
    } catch {
      this.tasks.set(task, undefined);
    }
  }
}

/** The app-wide auth service. */
export const authService = new AuthService({
  auth: supabase.auth,
  store: defaultStore,
  isConfigured: isSupabaseConfigured,
});

// Realtime channels belong to one account: close them on logout, switch and pause.
authService.onActiveAccount(() => () => {
  supabase.removeAllChannels?.().catch(() => undefined);
});
