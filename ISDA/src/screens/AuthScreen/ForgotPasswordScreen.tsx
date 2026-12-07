/**
 * ForgotPasswordScreen - F-01: request a password-reset email.
 * The email returns to linaw://auth/reset, which opens SetNewPasswordScreen.
 */

import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { ActionBar, Banner, Button, Text, TextField } from '../../components';
import { createStyles, space } from '../../theme';
import { useAuthService } from '../../app/auth/AuthProvider';
import { EMAIL_RE, friendlyAuthError } from './authCopy';

export const ForgotPasswordScreen = ({
  initialEmail = '',
  onDone,
}: {
  initialEmail?: string;
  /** Back to sign-in. */
  onDone: () => void;
}): React.ReactElement => {
  const s = useStyles();
  const authService = useAuthService();
  const [email, setEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSend = async (): Promise<void> => {
    if (loading) return;
    const trimmed = email.trim();
    if (!trimmed) return setEmailError('Enter your email address.');
    if (!EMAIL_RE.test(trimmed)) return setEmailError('Enter an email address like name@example.com.');
    setEmailError(undefined);
    setFormError(null);
    setLoading(true);
    try {
      const result = await authService.requestPasswordReset(trimmed);
      if (result.ok) setSentTo(trimmed);
      else setFormError(friendlyAuthError(result.error.kind, 'reset'));
    } catch {
      setFormError(friendlyAuthError('unknown', 'reset'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <Text variant="largeTitle" accessibilityRole="header">
            Reset password
          </Text>
          <Text variant="body" color="slate">
            Enter the email you use for Linaw. We’ll send a link to set a new password. You need internet for
            this.
          </Text>
        </View>

        {formError ? <Banner tone="error" title={formError} /> : null}
        {sentTo ? (
          <Text variant="body" accessibilityLiveRegion="polite">
            Check your email. If there’s a Linaw account for {sentTo}, we sent it a link. Open it on this phone.
          </Text>
        ) : null}

        <TextField
          label="Email"
          value={email}
          onChangeText={v => {
            setEmail(v);
            if (emailError) setEmailError(undefined);
          }}
          error={emailError}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          returnKeyType="send"
          onSubmitEditing={handleSend}
        />

        <Button variant="plain" label="Back to sign in" onPress={onDone} disabled={loading} />
      </ScrollView>

      <ActionBar
        primary={
          <Button
            label={sentTo ? 'Send another link' : 'Send reset link'}
            busy={loading}
            busyLabel="Sending…"
            onPress={handleSend}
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
}));
