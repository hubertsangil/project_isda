/**
 * SettingsScreen - F-01 account section: who is signed in, cloud paused, and
 * Log out (DATA_POLICY §1.3, copy from §6). Sync, backup and privacy controls
 * join this screen with SYNC-01 and PRIV-01.
 */

import React, { useState } from 'react';
import { ActionSheetIOS, Alert, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Banner, Button, Card, SectionLabel, Text } from '../../components';
import { createStyles, space } from '../../theme';
import { useAuthService, useAuthState } from '../../app/auth/AuthProvider';

const LOGOUT_MESSAGE =
  'Your surveys stay on this phone, hidden until you log in again. You’ll need internet to log back in.';

/** Native confirmation: an action sheet on iOS, a dialog on Android. Resolves true to log out. */
function confirmLogout(): Promise<boolean> {
  return new Promise(resolve => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { title: 'Log out?', message: LOGOUT_MESSAGE, options: ['Log out', 'Cancel'], cancelButtonIndex: 1 },
        index => resolve(index === 0),
      );
      return;
    }
    Alert.alert(
      'Log out?',
      LOGOUT_MESSAGE,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Log out', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

export const SettingsScreen = ({
  onSignInAgain,
}: {
  /** Opens "Sign in again" when cloud work is paused. */
  onSignInAgain?: () => void;
} = {}): React.ReactElement => {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const authService = useAuthService();
  const state = useAuthState();
  const account = state.status === 'signedIn' ? state.account : null;
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async (): Promise<void> => {
    if (loggingOut || !(await confirmLogout())) return;
    setLoggingOut(true);
    try {
      // Works offline. On success the root navigator returns to sign-in.
      await authService.signOut();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: insets.top + space[16] }]}>
      <View style={s.gutter}>
        <Text variant="largeTitle" accessibilityRole="header">
          Settings
        </Text>
      </View>

      <SectionLabel first>Account</SectionLabel>
      <View style={s.section}>
        {account?.cloudPaused ? (
          <Banner
            tone="warning"
            title="Sign in again to back up."
            detail="Your surveys on this phone are safe."
            action={onSignInAgain ? { label: 'Sign in', onPress: onSignInAgain } : undefined}
          />
        ) : null}
        <Card>
          <Text variant="callout" color="slate">
            Signed in as
          </Text>
          <Text variant="headline" selectable>
            {account?.email || 'Your account'}
          </Text>
        </Card>
        <Button
          variant="secondary"
          label="Log out"
          busy={loggingOut}
          busyLabel="Logging out…"
          onPress={handleLogout}
        />
        <Text variant="footnote" color="slate">
          Logging out works without internet. Your surveys stay on this phone.
        </Text>
      </View>
    </ScrollView>
  );
};

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  content: { paddingBottom: space[32] },
  gutter: { paddingHorizontal: space.gutter, paddingBottom: space[8] },
  section: { paddingHorizontal: space.gutter, gap: space[12] },
}));
