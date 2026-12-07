/**
 * SetNewPasswordScreen - F-01: shown after a password-reset link opens the app.
 * Saving the password signs the user in; Cancel drops the reset session.
 */

import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { ActionBar, Banner, Button, Text, TextField, type TextFieldRef } from '../../components';
import { createStyles, space } from '../../theme';
import { useAuthService } from '../../app/auth/AuthProvider';
import { PASSWORD_RE, PASSWORD_RULE, friendlyAuthError } from './authCopy';

type FieldErrors = { password?: string; confirm?: string };

export const SetNewPasswordScreen = ({ email }: { email: string }): React.ReactElement => {
  const s = useStyles();
  const authService = useAuthService();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const confirmRef = useRef<TextFieldRef>(null);

  const handleSet = async (): Promise<void> => {
    if (loading) return;
    const errors: FieldErrors = {};
    if (!password) errors.password = 'Enter a new password.';
    else if (!PASSWORD_RE.test(password)) errors.password = `Use ${PASSWORD_RULE}.`;
    if (password && password !== confirmPassword) errors.confirm = 'The passwords don’t match.';
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length) return;

    setLoading(true);
    try {
      // Success: the root navigator opens the app on its own.
      const result = await authService.completePasswordReset(password);
      if (!result.ok) setFormError(friendlyAuthError(result.error.kind, 'newPassword'));
    } catch {
      setFormError(friendlyAuthError('unknown', 'newPassword'));
    } finally {
      setLoading(false);
    }
  };

  const edit = (key: keyof FieldErrors, set: (v: string) => void) => (v: string) => {
    set(v);
    if (fieldErrors[key]) setFieldErrors(prev => ({ ...prev, [key]: undefined }));
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <Text variant="largeTitle" accessibilityRole="header">
            Set a new password
          </Text>
          <Text variant="body" color="slate">
            {email ? `For ${email}. ` : ''}You’ll use it to sign in on any phone.
          </Text>
        </View>

        {formError ? <Banner tone="error" title={formError} /> : null}

        <View style={s.fields}>
          <TextField
            label="New password"
            secure
            value={password}
            onChangeText={edit('password', setPassword)}
            error={fieldErrors.password}
            helper={PASSWORD_RULE}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
            submitBehavior="submit"
          />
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
            onSubmitEditing={handleSet}
          />
        </View>

        <Button
          variant="plain"
          label="Cancel"
          disabled={loading}
          onPress={() => {
            authService.cancelPasswordReset();
          }}
        />
      </ScrollView>

      <ActionBar
        primary={
          <Button label="Set new password" busy={loading} busyLabel="Setting password…" onPress={handleSet} />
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
