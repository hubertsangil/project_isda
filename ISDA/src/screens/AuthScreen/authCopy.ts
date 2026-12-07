/**
 * Shared sign-in copy and rules for the auth screens.
 * Plain language only (case study A15, Appendix A): never raw backend text.
 */
import type { AuthErrorKind, AuthNotice } from '../../services/AuthService';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/**
 * The password rule (PRD F-01): 8 or more characters with at least one letter
 * and one number; any other characters are allowed. Supabase must match:
 * Auth → Providers → Email → minimum length 8, "Letters and digits" (README).
 * Shown up front so the server never has to reject it.
 */
export const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/s;
export const PASSWORD_RULE = '8 or more characters, with at least one letter and one number';

export type AuthAction = 'signIn' | 'signUp' | 'reset' | 'newPassword' | 'resend';

export function friendlyAuthError(kind: AuthErrorKind, action: AuthAction): string {
  switch (kind) {
    case 'invalidCredentials':
      return 'Email or password is incorrect. Check them and try again.';
    case 'emailNotConfirmed':
      return 'Please confirm your email first. Open the link we sent you.';
    case 'alreadyRegistered':
      return 'An account with this email already exists. Sign in instead.';
    case 'weakPassword':
      return `Choose a stronger password: ${PASSWORD_RULE}.`;
    case 'samePassword':
      return 'Choose a password that’s different from your old one.';
    case 'rateLimited':
      return 'Too many attempts. Wait a minute and try again.';
    case 'network':
      switch (action) {
        case 'signUp':
          return 'You need internet once to create your account. Connect and try again.';
        case 'signIn':
          return 'You need internet to sign in. Connect and try again.';
        default:
          return 'You need internet for this. Connect and try again.';
      }
    case 'notConfigured':
      return 'This build of Linaw isn’t set up to sign in yet. Contact the Linaw team.';
    case 'storage':
      return 'Linaw couldn’t save your sign-in on this phone. Try again.';
    default:
      switch (action) {
        case 'signUp':
          return 'Couldn’t create your account. Try again.';
        case 'reset':
        case 'resend':
          return 'Couldn’t send the email. Try again.';
        case 'newPassword':
          return 'Couldn’t set your new password. Try again.';
        default:
          return 'Couldn’t sign in. Try again.';
      }
  }
}

/** Banner copy for an email link that didn't work. */
export function noticeCopy(notice: AuthNotice): { title: string; detail: string } {
  const confirm = notice.link === 'confirm';
  switch (notice.kind) {
    case 'linkExpired':
      return confirm
        ? {
            title: 'This confirmation link has expired or was already used.',
            detail: 'Sign in with your email and password to get a new link.',
          }
        : {
            title: 'This reset link has expired or was already used.',
            detail: 'Ask for a new link below. Only the newest one works.',
          };
    case 'linkNetwork':
      return {
        title: 'You need internet to open this link.',
        detail: 'Connect, then open the link from your email again.',
      };
    default:
      return {
        title: 'This link didn’t work.',
        detail: confirm
          ? 'Sign in with your email and password to get a new link.'
          : 'Ask for a new link below.',
      };
  }
}
