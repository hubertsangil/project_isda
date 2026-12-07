/**
 * AuthScreen - F-01: Sign in / create account.
 * Built on the Linaw kit (.claude/skills/linaw-design-system).
 */

import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { ActionBar, Banner, Button, Text, TextField, type TextFieldRef } from '../../components';
import { createStyles, space } from '../../theme';
import { useAuthService, useAuthState } from '../../app/auth/AuthProvider';
import {
  EMAIL_RE,
  PASSWORD_RE,
  PASSWORD_RULE,
  friendlyAuthError as friendly,
  noticeCopy,
} from './authCopy';

type FieldErrors = { email?: string; password?: string; confirm?: string };

const friendlyAuthError = (kind: Parameters<typeof friendly>[0], isSignUp: boolean): string =>
  friendly(kind, isSignUp ? 'signUp' : 'signIn');

export const AuthScreen = ({
  onForgotPassword,
  reauthEmail,
  onDone,
  initialSignUp = false,
}: {
  /** Open on "Create account" (from Welcome → Get started). */
  initialSignUp?: boolean;
  /** Opens the reset-password request, prefilled with the typed email. */
  onForgotPassword?: (email: string) => void;
  /**
   * "Sign in again" from cloud paused (DATA_POLICY §1.4): sign-in only,
   * prefilled. The same account clears the pause; another one is a switch.
   */
  reauthEmail?: string;
  /** Reauth only: called after signing in, and by Cancel. */
  onDone?: () => void;
}): React.ReactElement => {
  const reauth = reauthEmail !== undefined;
  const s = useStyles();
  const authState = useAuthState();
  const notice = authState.status === 'signedOut' ? authState.notice : undefined;
  const [canResend, setCanResend] = useState(false);
  const [resending, setResending] = useState(false);
  const [isSignUp, setIsSignUp] = useState(initialSignUp && reauthEmail === undefined);
  const [email, setEmail] = useState(reauthEmail ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmSentTo, setConfirmSentTo] = useState<string | null>(null);
  const authService = useAuthService();

  const passwordRef = useRef<TextFieldRef>(null);
  const confirmRef = useRef<TextFieldRef>(null);

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!email.trim()) errors.email = 'Enter your email address.';
    else if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter an email address like name@example.com.';
    if (!password) errors.password = 'Enter your password.';
    else if (isSignUp && !PASSWORD_RE.test(password)) errors.password = `Use ${PASSWORD_RULE}.`;
    if (isSignUp && password && password !== confirmPassword) errors.confirm = 'The passwords don’t match.';
    return errors;
  };

  const handleSubmit = async (): Promise<void> => {
    if (loading) return;
    const errors = validate();
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length) return;

    setLoading(true);
    setConfirmSentTo(null);
    setCanResend(false);
    authService.clearNotice();
    try {
      // Success: the root navigator switches to the app on its own.
      if (isSignUp) {
        const result = await authService.signUp(email.trim(), password);
        if (!result.ok) setFormError(friendlyAuthError(result.error.kind, true));
        else if (result.needsConfirmation) {
          setConfirmSentTo(email.trim());
          setIsSignUp(false);
          setPassword('');
          setConfirmPassword('');
        }
      } else {
        const result = await authService.signIn(email.trim(), password);
        if (result.ok) onDone?.();
        if (!result.ok) {
          setFormError(friendlyAuthError(result.error.kind, false));
          setCanResend(result.error.kind === 'emailNotConfirmed');
        }
      }
    } catch {
      setFormError(friendlyAuthError('unknown', isSignUp));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (): Promise<void> => {
    if (resending) return;
    setResending(true);
    try {
      const result = await authService.resendConfirmation(email.trim());
      if (result.ok) {
        setFormError(null);
        setCanResend(false);
        setConfirmSentTo(email.trim());
      } else {
        setFormError(friendly(result.error.kind, 'resend'));
      }
    } finally {
      setResending(false);
    }
  };

  const toggleMode = (): void => {
    setIsSignUp(prev => !prev);
    setFieldErrors({});
    setFormError(null);
    setCanResend(false);
    authService.clearNotice();
    setConfirmPassword('');
  };

  /** Clear a field's error as soon as the user edits it (validation reappears on submit). */
  const edit = (key: keyof FieldErrors, set: (v: string) => void) => (v: string) => {
    set(v);
    if (fieldErrors[key]) setFieldErrors(prev => ({ ...prev, [key]: undefined }));
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <Text variant="largeTitle" accessibilityRole="header">
            {isSignUp ? 'Create account' : reauth ? 'Sign in again' : 'Sign in'}
          </Text>
          <Text variant="body" color="slate">
            {isSignUp
              ? 'You need internet once to create your account. After that, Linaw works offline.'
              : reauth
                ? 'Sign in to back up your surveys again. Your surveys on this phone are safe.'
                : 'Sign in to see your surveys. After the first sign-in, Linaw works offline.'}
          </Text>
        </View>

        {notice && !formError ? (
          <Banner
            tone="warning"
            {...noticeCopy(notice)}
            action={
              notice.link === 'reset' && onForgotPassword
                ? {
                    label: 'Get a new link',
                    onPress: () => {
                      authService.clearNotice();
                      onForgotPassword(email.trim());
                    },
                  }
                : undefined
            }
          />
        ) : null}
        {formError ? (
          <Banner
            tone="error"
            title={formError}
            action={
              canResend && !resending
                ? { label: 'Send a new link', onPress: handleResend }
                : undefined
            }
          />
        ) : null}
        {confirmSentTo && !formError ? (
          <Text variant="body" accessibilityLiveRegion="polite">
            Check your email. Open the link we sent to {confirmSentTo}, then sign in here.
          </Text>
        ) : null}

        <View style={s.fields}>
          <TextField
            label="Email"
            value={email}
            onChangeText={edit('email', setEmail)}
            error={fieldErrors.email}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            textContentType={isSignUp ? 'emailAddress' : 'username'}
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            submitBehavior="submit"
          />
          <TextField
            ref={passwordRef}
            label="Password"
            secure
            value={password}
            onChangeText={edit('password', setPassword)}
            error={fieldErrors.password}
            helper={isSignUp ? PASSWORD_RULE : undefined}
            autoCapitalize="none"
            autoComplete={isSignUp ? 'new-password' : 'password'}
            textContentType={isSignUp ? 'newPassword' : 'password'}
            returnKeyType={isSignUp ? 'next' : 'go'}
            onSubmitEditing={isSignUp ? () => confirmRef.current?.focus() : handleSubmit}
            submitBehavior={isSignUp ? 'submit' : 'blurAndSubmit'}
          />
          {isSignUp ? (
            <TextField
              ref={confirmRef}
              label="Confirm password"
              secure
              value={confirmPassword}
              onChangeText={edit('confirm', setConfirmPassword)}
              error={fieldErrors.confirm}
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={handleSubmit}
            />
          ) : null}
        </View>

        {!isSignUp && onForgotPassword ? (
          <Button
            variant="plain"
            label="Forgot password?"
            onPress={() => {
              authService.clearNotice();
              onForgotPassword(email.trim());
            }}
            disabled={loading}
          />
        ) : null}

        {reauth ? (
          <Button variant="plain" label="Cancel" onPress={() => onDone?.()} disabled={loading} />
        ) : (
          <Button
            variant="plain"
            label={isSignUp ? 'I have an account' : 'Create an account'}
            onPress={toggleMode}
            disabled={loading}
          />
        )}

        <Text variant="footnote" color="slate" align="center">
          By continuing, you agree to the Terms of Service and Privacy Policy.
        </Text>
      </ScrollView>

      <ActionBar
        primary={
          <Button
            label={isSignUp ? 'Create account' : 'Sign in'}
            busy={loading}
            busyLabel={isSignUp ? 'Creating account…' : 'Signing in…'}
            onPress={handleSubmit}
          />
        }
      />
    </KeyboardAvoidingView>
  );
};

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  content: {
    flexGrow: 1,
    paddingHorizontal: space.gutter,
    paddingTop: space[64],
    paddingBottom: space[24],
    gap: space[24],
  },
  header: { gap: space[8] },
  fields: { gap: space[16] },
}));
