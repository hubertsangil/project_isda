/**
 * AuthScreen - F-01: Sign in / create account.
 * Built on the Linaw kit (.claude/skills/linaw-design-system).
 */

import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { ActionBar, Banner, Button, Text, TextField, type TextFieldRef } from '../../components';
import { createStyles, space } from '../../theme';
import { authService, type AuthResult } from '../../services/AuthService';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Mirrors AuthService.isValidPassword so the rule is shown before the server rejects it. */
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const PASSWORD_RULE = '8 or more characters, with an uppercase and a lowercase letter, a number and one of @ $ ! % * ? &';

type FieldErrors = { email?: string; password?: string; confirm?: string };

/** Plain-language versions of known auth errors (case study A15, Appendix A). */
function friendlyAuthError(message: string, isSignUp: boolean): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email or password is incorrect. Check them and try again.';
  if (m.includes('email not confirmed')) return 'Please confirm your email first. Open the link we sent you.';
  if (m.includes('already registered') || m.includes('already exists'))
    return 'An account with this email already exists. Sign in instead.';
  if (m.includes('network') || m.includes('fetch'))
    return isSignUp
      ? 'You need internet once to create your account. Connect and try again.'
      : 'You need internet to sign in the first time. Connect and try again.';
  return isSignUp ? 'Couldn’t create your account. Try again.' : 'Couldn’t sign in. Try again.';
}

export const AuthScreen = (): React.ReactElement => {
  const s = useStyles();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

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
    try {
      const result: AuthResult = isSignUp
        ? await authService.signUp(email.trim(), password)
        : await authService.signIn(email.trim(), password);
      // Success: navigation is handled by the auth state listener.
      if (result.error) setFormError(friendlyAuthError(result.error.message, isSignUp));
    } catch (err) {
      setFormError(friendlyAuthError(err instanceof Error ? err.message : '', isSignUp));
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = (): void => {
    setIsSignUp(prev => !prev);
    setFieldErrors({});
    setFormError(null);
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
            {isSignUp ? 'Create account' : 'Sign in'}
          </Text>
          <Text variant="body" color="slate">
            {isSignUp
              ? 'You need internet once to create your account. After that, Linaw works offline.'
              : 'Sign in to see your surveys. After the first sign-in, Linaw works offline.'}
          </Text>
        </View>

        {formError ? <Banner tone="error" title={formError} /> : null}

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

        <Button
          variant="plain"
          label={isSignUp ? 'I have an account' : 'Create an account'}
          onPress={toggleMode}
          disabled={loading}
        />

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
