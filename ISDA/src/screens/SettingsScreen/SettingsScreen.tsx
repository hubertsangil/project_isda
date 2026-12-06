/**
 * SettingsScreen - 11 Settings (docs/screens/index.html): a grouped list on the
 * surface page. Account, field help, About, then Sign out kept apart.
 * Backup, offline maps, haptics and Delete account join with their features
 * (SYNC-01, MAP-01–05, PRIV-01); nothing here is a control that does nothing.
 * Sign out follows DATA_POLICY §1.3. Wording follows the 11 Settings design ("Sign out"; DATA_POLICY §6 still says "Log out").
 */

import React, { useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Banner, ListGroup, ListRow, Text } from '../../components';
import { createStyles, inset, radius, space, touch } from '../../theme';
import { useAuthService, useAuthState } from '../../app/auth/AuthProvider';
import { version } from '../../../package.json';

const SIGN_OUT_MESSAGE =
  'Your surveys stay on this phone, hidden until you sign in again. You’ll need internet to sign back in.';

/** Native confirmation: an action sheet on iOS, a dialog on Android. Resolves true to sign out. */
function confirmSignOut(): Promise<boolean> {
  return new Promise(resolve => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { title: 'Sign out?', message: SIGN_OUT_MESSAGE, options: ['Sign out', 'Cancel'], cancelButtonIndex: 1 },
        index => resolve(index === 0),
      );
      return;
    }
    Alert.alert(
      'Sign out?',
      SIGN_OUT_MESSAGE,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Sign out', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

export const SettingsScreen = ({
  onSignInAgain,
  onPhotoTips,
  onCantMeasure,
}: {
  /** Opens "Sign in again" when cloud work is paused. */
  onSignInAgain?: () => void;
  onPhotoTips?: () => void;
  onCantMeasure?: () => void;
} = {}): React.ReactElement => {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const authService = useAuthService();
  const state = useAuthState();
  const account = state.status === 'signedIn' ? state.account : null;
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async (): Promise<void> => {
    if (signingOut || !(await confirmSignOut())) return;
    setSigningOut(true);
    try {
      // Works offline. On success the root navigator returns to Welcome.
      await authService.signOut();
    } finally {
      setSigningOut(false);
    }
  };

  const email = account?.email || 'Your account';
  const initial = (account?.email?.trim()[0] ?? '?').toUpperCase();

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingTop: insets.top + space[48] }}>
      <View style={s.header}>
        <Text variant="largeTitle" accessibilityRole="header">
          Settings
        </Text>
      </View>

      <View style={s.groups}>
        <View style={s.account} accessible accessibilityLabel={`Signed in as ${email}`}>
          <View style={s.avatar}>
            <Text variant="title3" color="accent">
              {initial}
            </Text>
          </View>
          <View style={s.accountText}>
            <Text variant="headline" selectable>
              {email}
            </Text>
            <Text variant="subhead" weight="400" color="slate">
              {account?.cloudPaused ? 'Signed in · backup paused' : 'Signed in · works offline'}
            </Text>
          </View>
        </View>

        {account?.cloudPaused ? (
          <Banner
            tone="warning"
            title="Sign in again to back up."
            detail="Your surveys on this phone are safe."
            action={onSignInAgain ? { label: 'Sign in', onPress: onSignInAgain } : undefined}
          />
        ) : null}

        {onPhotoTips ? (
          <ListGroup label="In the field">
            <ListRow title="Photo tips" chevron onPress={onPhotoTips} />
          </ListGroup>
        ) : null}

        {onCantMeasure ? (
          <ListGroup label="About">
            <ListRow title="What Linaw can’t measure" chevron onPress={onCantMeasure} />
          </ListGroup>
        ) : null}

        <ListGroup footer={`Linaw ${version}`} footerAlign="center">
          {signingOut ? (
            <View style={s.busyRow} accessibilityLabel="Signing out">
              <ActivityIndicator />
            </View>
          ) : (
            <ListRow
              title="Sign out"
              action="accent"
              onPress={handleSignOut}
              accessibilityHint="Works without internet. Your surveys stay on this phone."
            />
          )}
        </ListGroup>
      </View>
    </ScrollView>
  );
};

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.surface },
  header: { paddingHorizontal: space.gutter, paddingBottom: space[12] },
  groups: { gap: space[24] + space[4], paddingHorizontal: space[16], paddingTop: space[8], paddingBottom: space[32] },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: inset.rowCompact,
    paddingVertical: inset.rowCompact,
    paddingHorizontal: space[16],
    borderRadius: radius.card,
    backgroundColor: t.colors.bg,
  },
  avatar: {
    width: space[48],
    height: space[48],
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.accentSoft,
  },
  accountText: { flex: 1 },
  busyRow: { minHeight: touch.primary, alignItems: 'center', justifyContent: 'center' },
}));
