/**
 * SettingsScreen - 11 Settings (docs/screens/index.html): a grouped list on the
 * surface page. Account, field help, About, then Sign out kept apart.
 * Offline maps, haptics, Restore and Delete account join with their features
 * (MAP-01–05, #96 restore, PRIV-01); nothing here is a control that does nothing.
 * Backup is off by default and turned on only after the opt-in dialog
 * (DATA_POLICY §6.2); clearing cloud backups follows §6.3. Sign out follows §1.3.
 * Dialog copy is DATA_POLICY §6.7.
 */

import React, { useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Banner, ListGroup, ListRow, Text } from '../../components';
import { createStyles, inset, radius, space, touch } from '../../theme';
import { useAuthService, useAuthState } from '../../app/auth/AuthProvider';
import { useBackup } from '../../app/backup/useBackup';
import type { BackupErrorKind } from '../../services/backup/BackupService';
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

const BACKUP_OPT_IN_MESSAGE =
  'Linaw will upload your surveys’ locations, times, values, notes and results to your account, so you can restore them on another phone. Photos are never uploaded. You can turn this off at any time. Turning it off doesn’t delete what’s already backed up.';

const CLEAR_BACKUPS_MESSAGE =
  'This deletes all your backed-up surveys from the cloud and turns backup off on every phone signed in to this account. Surveys on your phones aren’t affected. This can’t be undone.';

export const CLEARED_ELSEWHERE_MESSAGE =
  'Cloud backups for this account were deleted from another device. Backup is now off on this phone. Your surveys here haven’t changed.';

/** Opt-in dialog (§6.7). Resolves true when the user taps Turn on backup. */
function confirmBackupOptIn(): Promise<boolean> {
  return new Promise(resolve => {
    Alert.alert(
      'Back up surveys?',
      BACKUP_OPT_IN_MESSAGE,
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Turn on backup', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Destructive confirmation (§6.7): an action sheet on iOS, a dialog on Android. */
function confirmClearBackups(): Promise<boolean> {
  return new Promise(resolve => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: 'Delete cloud backups?',
          message: CLEAR_BACKUPS_MESSAGE,
          options: ['Delete cloud backups', 'Cancel'],
          destructiveButtonIndex: 0,
          cancelButtonIndex: 1,
        },
        index => resolve(index === 0),
      );
      return;
    }
    Alert.alert(
      'Delete cloud backups?',
      CLEAR_BACKUPS_MESSAGE,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Delete cloud backups', style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** What went wrong, in plain words. Every failure here leaves things as they were. */
function backupErrorDetail(kind: BackupErrorKind): string {
  switch (kind) {
    case 'network':
      return 'Connect to the internet and try once more. Nothing was changed.';
    case 'cloudPaused':
      return 'Sign in again first. Your surveys on this phone are safe.';
    case 'notConfigured':
      return 'Backup isn’t available in this version of Linaw.';
    case 'storage':
      return 'This phone couldn’t save the setting. Nothing was changed.';
    case 'accountChanged':
      return 'The signed-in account changed. Nothing was changed.';
    default:
      return 'Something went wrong. Nothing was changed.';
  }
}

function formatLastBackup(iso: string | null): string {
  if (!iso) return 'Not yet';
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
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
  const backup = useBackup(account?.userId ?? null);
  const [backupError, setBackupError] = useState<{ title: string; kind: BackupErrorKind } | null>(null);

  const handleBackupToggle = async (next: boolean): Promise<void> => {
    if (backup.busy) return;
    setBackupError(null);
    if (!next) {
      const result = await backup.service.disable();
      if (!result.ok) setBackupError({ title: 'Couldn’t turn off backup.', kind: result.error });
      return;
    }
    if (!(await confirmBackupOptIn())) return;
    const result = await backup.service.enable();
    if (!result.ok) setBackupError({ title: 'Couldn’t turn on backup.', kind: result.error });
  };

  const handleClearBackups = async (): Promise<void> => {
    if (backup.busy || !(await confirmClearBackups())) return;
    setBackupError(null);
    const result = await backup.service.clearCloud();
    if (!result.ok) setBackupError({ title: 'Couldn’t delete cloud backups.', kind: result.error });
  };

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

        {account && backup.settings.clearedElsewhere ? (
          <Banner
            tone="warning"
            title="Backup is off on this phone."
            detail={CLEARED_ELSEWHERE_MESSAGE}
            action={{ label: 'OK', onPress: () => backup.service.dismissClearedNotice(account.userId) }}
          />
        ) : null}

        {backupError ? (
          <Banner tone="error" title={backupError.title} detail={backupErrorDetail(backupError.kind)} />
        ) : null}

        {account ? (
          <ListGroup
            label="Backup"
            footer={
              backup.settings.enabled
                ? 'Photos are never backed up — only your survey records. Turning backup off doesn’t delete what’s already backed up.'
                : 'Off by default. Photos are never backed up — only your survey records, and only when you turn this on.'
            }
          >
            <ListRow
              title="Back up survey records"
              toggle={{
                value: backup.settings.enabled,
                onValueChange: handleBackupToggle,
                busy: backup.busy,
                // Turning on needs the cloud; turning off always works.
                disabled: !backup.loaded || (!backup.settings.enabled && account.cloudPaused),
              }}
              accessibilityHint={
                backup.settings.enabled
                  ? 'Stops future uploads. Doesn’t delete what’s already backed up.'
                  : 'Asks before uploading. Photos are never uploaded.'
              }
            />
            {backup.settings.enabled ? (
              <ListRow title="Last backup" value={formatLastBackup(backup.settings.lastSuccessAt)} />
            ) : null}
          </ListGroup>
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

        {account && backup.settings.epoch !== null ? (
          <ListGroup footer="Removes backups from the cloud only. Surveys on your phones stay.">
            <ListRow
              title="Delete cloud backups"
              action="destructive"
              onPress={backup.busy ? undefined : handleClearBackups}
              accessibilityHint="Needs internet. Turns backup off on every phone signed in to this account."
            />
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
