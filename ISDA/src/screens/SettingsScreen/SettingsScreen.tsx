/**
 * SettingsScreen - 11 Settings (docs/screens/index.html): a grouped list on the
 * surface page. Account, field help, About, then Sign out kept apart.
 * Offline maps lists the saved map areas (#95). Appearance (Match phone, Light,
 * Dark) and Haptics are phone settings, kept when signing out. Restore joins with its feature (#96); nothing here is a
 * control that does nothing.
 * Backup is off by default and turned on only after the opt-in dialog
 * (DATA_POLICY §6.2); clearing cloud backups follows §6.3. Sign out, and
 * "Sign out and remove from this phone", follow §1.3. Delete account files a
 * request (§6.5) and never claims the account is already deleted.
 * Dialog copy is DATA_POLICY §6.7.
 */

import React, { useEffect, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Banner, IconButton, ListGroup, ListRow, StatusBarScrim, Text, Stagger } from '../../components';
import {
  APPEARANCE_OPTIONS,
  createStyles,
  elevation,
  inset,
  radius,
  shape,
  space,
  touch,
  useAppearancePreference,
  type AppearancePreference,
} from '../../theme';
import { useAuthService, useAuthState } from '../../app/auth/AuthProvider';
import { useBackup } from '../../app/backup/useBackup';
import type { BackupErrorKind } from '../../services/backup/BackupService';
import { accountDeletionService, type DeletionStatus } from '../../services/account';
import { removeLocalAccountData, summarizeLocalData, type LocalDataSummary } from '../../services/localData';
import { version } from '../../../package.json';
import { mapProvider } from '../../services/map/mapProvider';
import { loadHapticsPreference, saveHapticsPreference } from '../../services/preferences/hapticsPreference';
import { saveAppearancePreference } from '../../services/preferences/appearancePreference';

const SIGN_OUT_MESSAGE =
  'Your surveys stay on this phone, hidden until you sign in again. You’ll need internet to sign back in.';

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "3 changes haven't been backed up yet…", only when backup is on and something is waiting. */
export function signOutMessage(summary: LocalDataSummary | null, backupOn: boolean): string {
  if (!summary || !backupOn || summary.unsynced === 0) return SIGN_OUT_MESSAGE;
  const changes = plural(summary.unsynced, 'change hasn’t', 'changes haven’t');
  return `${SIGN_OUT_MESSAGE} ${changes} been backed up yet. They’ll be backed up after you sign back in.`;
}

/** Confirmation for removing this account's data from the phone (§6.7). */
export function removeFromPhoneMessage(summary: LocalDataSummary | null): string {
  const what = summary
    ? `This deletes this account’s ${plural(summary.surveys, 'survey', 'surveys')} and their photos from this phone.`
    : 'This deletes this account’s surveys and their photos from this phone.';
  const lost =
    summary && summary.unsynced > 0
      ? ` ${plural(summary.unsynced, 'change hasn’t', 'changes haven’t')} been backed up and will be lost.`
      : '';
  return `${what}${lost} This can’t be undone.`;
}

type SignOutChoice = 'cancel' | 'signOut' | 'remove';

/** Native choice: an action sheet on iOS, a dialog on Android. */
function chooseSignOut(message: string): Promise<SignOutChoice> {
  return new Promise(resolve => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: 'Sign out?',
          message,
          options: ['Sign out', 'Sign out and remove from this phone', 'Cancel'],
          destructiveButtonIndex: 1,
          cancelButtonIndex: 2,
        },
        index => resolve(index === 0 ? 'signOut' : index === 1 ? 'remove' : 'cancel'),
      );
      return;
    }
    Alert.alert(
      'Sign out?',
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve('cancel') },
        { text: 'Sign out and remove from this phone', style: 'destructive', onPress: () => resolve('remove') },
        { text: 'Sign out', onPress: () => resolve('signOut') },
      ],
      { cancelable: true, onDismiss: () => resolve('cancel') },
    );
  });
}

/** Second, destructive confirmation before local data is removed. */
function confirmRemoveFromPhone(message: string): Promise<boolean> {
  return new Promise(resolve => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: 'Remove from this phone?',
          message,
          options: ['Remove from this phone', 'Cancel'],
          destructiveButtonIndex: 0,
          cancelButtonIndex: 1,
        },
        index => resolve(index === 0),
      );
      return;
    }
    Alert.alert(
      'Remove from this phone?',
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Remove from this phone', style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

// §6.5: processing time (30 days) is the draft until the team agrees it (P-1).
// The team inbox is left out until one is named.
export const DELETE_ACCOUNT_MESSAGE =
  'We’ll delete your account, your email and all your cloud backups within 30 days. Surveys on this phone stay here unless you remove them. You’ll receive a confirmation at your account email. This can’t be undone.';

type DeleteChoice = 'cancel' | 'request' | 'requestAndRemove';

/**
 * Delete account confirmation (§6.7). A native sheet can't hold the
 * "Also remove my data from this phone" toggle, so it is a second destructive option.
 */
function chooseDeleteAccount(): Promise<DeleteChoice> {
  const pick = (index: number): DeleteChoice =>
    index === 0 ? 'request' : index === 1 ? 'requestAndRemove' : 'cancel';
  return new Promise(resolve => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: 'Delete account?',
          message: DELETE_ACCOUNT_MESSAGE,
          options: ['Request deletion', 'Request deletion and remove from this phone', 'Cancel'],
          destructiveButtonIndex: [0, 1],
          cancelButtonIndex: 2,
        },
        index => resolve(pick(index)),
      );
      return;
    }
    Alert.alert(
      'Delete account?',
      DELETE_ACCOUNT_MESSAGE,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve('cancel') },
        { text: 'Request deletion and remove from this phone', style: 'destructive', onPress: () => resolve('requestAndRemove') },
        { text: 'Request deletion', style: 'destructive', onPress: () => resolve('request') },
      ],
      { cancelable: true, onDismiss: () => resolve('cancel') },
    );
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });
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
  onBack,
  onSignInAgain,
  onPhotoTips,
  onGuide,
  onCantMeasure,
  onPrivacy,
  onSavedAreas,
  savedAreasSummary,
}: {
  /** Settings is pushed from Home: the round back button. */
  onBack?: () => void;
  /** Opens "Sign in again" when cloud work is paused. */
  onSignInAgain?: () => void;
  onPhotoTips?: () => void;
  /** "How Linaw works": the onboarding guide again. */
  onGuide?: () => void;
  onCantMeasure?: () => void;
  onPrivacy?: () => void;
  onSavedAreas?: () => void;
  /** "None" or "1 area · 24 MB", from the Map's saved areas. */
  savedAreasSummary?: string;
} = {}): React.ReactElement => {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const authService = useAuthService();
  const state = useAuthState();
  const account = state.status === 'signedIn' ? state.account : null;
  const [signingOut, setSigningOut] = useState(false);
  const backup = useBackup(account?.userId ?? null);
  const [backupError, setBackupError] = useState<{ title: string; kind: BackupErrorKind } | null>(null);

  // null until the stored choice has been read.
  const [hapticsOn, setHapticsOn] = useState<boolean | null>(null);
  const [hapticsNotSaved, setHapticsNotSaved] = useState(false);
  useEffect(() => {
    let live = true;
    loadHapticsPreference().then(value => {
      if (live) setHapticsOn(value);
    });
    return () => {
      live = false;
    };
  }, []);
  const handleHapticsToggle = async (next: boolean): Promise<void> => {
    setHapticsOn(next);
    setHapticsNotSaved(!(await saveHapticsPreference(next)));
  };

  // Applied the moment it's picked; App loaded the stored choice at launch.
  const appearance = useAppearancePreference();
  const [appearanceNotSaved, setAppearanceNotSaved] = useState(false);
  const handleAppearance = async (next: AppearancePreference): Promise<void> => {
    if (next === appearance) return;
    setAppearanceNotSaved(!(await saveAppearancePreference(next)));
  };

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

  const [deletion, setDeletion] = useState<DeletionStatus>({ kind: 'unknown' });
  const [requesting, setRequesting] = useState(false);
  const [accountError, setAccountError] = useState<{ title: string; detail: string; retry?: () => void } | null>(
    null,
  );
  const userId = account?.userId ?? null;

  useEffect(() => {
    if (!userId) return;
    let live = true;
    accountDeletionService.status(userId).then(status => {
      if (live) setDeletion(status);
    });
    return () => {
      live = false;
    };
  }, [userId]);

  const summarize = (id: string): Promise<LocalDataSummary | null> => summarizeLocalData(id).catch(() => null);

  /** The account and auth generation a confirmation was opened for. */
  type Confirmed = { ownerUid: string; generation: number };
  const confirmFor = (ownerUid: string): Confirmed => ({ ownerUid, generation: authService.getGeneration() });
  /** True while the signed-in account is still the one the user confirmed for. */
  const stillConfirmed = ({ ownerUid, generation }: Confirmed): boolean =>
    authService.getGeneration() === generation && authService.getActiveAccount()?.userId === ownerUid;

  const showAccountChanged = (): void =>
    setAccountError({ title: 'Nothing was removed from this phone.', detail: 'The signed-in account changed.' });

  /**
   * The rest of "remove from this phone" once the surveys are gone: forget the
   * account's backup settings, then sign out. If the settings can't be removed
   * the user stays signed in and can try again, so they don't come back later.
   */
  const finishRemoval = async (confirmed: Confirmed): Promise<boolean> => {
    if (!stillConfirmed(confirmed)) {
      showAccountChanged();
      return false;
    }
    const forgot = await backup.service.forget(confirmed.ownerUid);
    if (!forgot.ok) {
      setAccountError({
        title: 'Couldn’t finish removing your data from this phone.',
        detail: 'Your surveys were removed, but your backup settings weren’t. You’re still signed in.',
        retry: () => retryRemoval(confirmed),
      });
      return false;
    }
    await authService.signOut();
    return true;
  };

  /** "Try again" on the banner. Hiding the banner first keeps it from running twice. */
  const retryRemoval = async (confirmed: Confirmed): Promise<void> => {
    setAccountError(null);
    setSigningOut(true);
    try {
      await finishRemoval(confirmed);
    } finally {
      setSigningOut(false);
    }
  };

  /** Removes the confirmed account's data from the phone, then signs out. False if anything failed. */
  const removeAndSignOut = async (confirmed: Confirmed): Promise<boolean> => {
    if (!stillConfirmed(confirmed)) {
      showAccountChanged();
      return false;
    }
    try {
      await removeLocalAccountData(confirmed.ownerUid);
    } catch {
      setAccountError({
        title: 'Couldn’t remove your data from this phone.',
        detail: 'Nothing was deleted, and you’re still signed in.',
      });
      return false;
    }
    return finishRemoval(confirmed);
  };

  const handleSignOut = async (): Promise<void> => {
    if (signingOut || !userId) return;
    const confirmed = confirmFor(userId);
    const summary = await summarize(userId);
    const choice = await chooseSignOut(signOutMessage(summary, backup.settings.enabled));
    if (choice === 'cancel') return;
    if (choice === 'remove' && !(await confirmRemoveFromPhone(removeFromPhoneMessage(summary)))) return;
    setAccountError(null);
    setSigningOut(true);
    try {
      // Works offline. On success the root navigator returns to Welcome.
      if (choice === 'remove') await removeAndSignOut(confirmed);
      else await authService.signOut();
    } finally {
      setSigningOut(false);
    }
  };

  const handleDeleteAccount = async (): Promise<void> => {
    if (requesting || !userId) return;
    // Bound to the account the dialogs open for: a switch meanwhile sends and removes nothing.
    const confirmed = confirmFor(userId);
    const choice = await chooseDeleteAccount();
    if (choice === 'cancel') return;
    let summary: LocalDataSummary | null = null;
    if (choice === 'requestAndRemove') {
      summary = await summarize(confirmed.ownerUid);
      if (!(await confirmRemoveFromPhone(removeFromPhoneMessage(summary)))) return;
    }
    setAccountError(null);
    setRequesting(true);
    try {
      const result = await accountDeletionService.request(confirmed.ownerUid, confirmed.generation);
      if (!result.ok) {
        setAccountError({ title: 'Couldn’t send your deletion request.', detail: backupErrorDetail(result.error) });
        return;
      }
      setDeletion({ kind: 'pending', requestedAt: result.requestedAt });
      if (choice === 'requestAndRemove') {
        setSigningOut(true);
        try {
          await removeAndSignOut(confirmed);
        } finally {
          setSigningOut(false);
        }
      }
    } finally {
      setRequesting(false);
    }
  };

  const email = account?.email || 'Your account';
  const initial = (account?.email?.trim()[0] ?? '?').toUpperCase();

  return (
    <View style={s.screen}>
      <ScrollView style={s.flex} contentContainerStyle={{ paddingTop: insets.top + space[8], paddingBottom: insets.bottom }}>
        <Stagger>
        <View style={s.header}>
          {onBack ? (
            <View style={s.backRow}>
              <IconButton icon="chevronLeft" accessibilityLabel="Back" onPress={onBack} />
            </View>
          ) : (
            <View style={s.backRow} />
          )}
          <Text variant="largeTitle" accessibilityRole="header">
            Settings
          </Text>
        </View>

        <View style={s.groups}>
          <View
            style={s.account}
            accessible
            accessibilityLabel={`Signed in as ${email}. ${account?.cloudPaused ? 'Backup paused' : 'Works offline'}`}
          >
            <View style={s.avatar} importantForAccessibility="no-hide-descendants">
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

          {accountError ? (
            <Banner
              tone="error"
              title={accountError.title}
              detail={accountError.detail}
              action={accountError.retry ? { label: 'Try again', onPress: accountError.retry } : undefined}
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

          {onSavedAreas ? (
            <ListGroup label="Offline maps" footer="Saved areas show the map without internet. Your surveys always show on the Map, saved area or not.">
              <ListRow title="Saved areas" value={savedAreasSummary} chevron onPress={onSavedAreas} />
            </ListGroup>
          ) : null}

          {onPhotoTips ? (
            <ListGroup label="In the field">
              {onGuide ? <ListRow title="How Linaw works" chevron onPress={onGuide} /> : null}
              <ListRow title="Photo tips" chevron onPress={onPhotoTips} />
            </ListGroup>
          ) : null}

          <ListGroup
            label="Appearance"
            footer={
              appearanceNotSaved
                ? 'Couldn’t save this on your phone. It goes back to the last choice when Linaw restarts.'
                : 'Match phone follows your phone’s light or dark setting. Light reads best in bright sun; Dark is easier on the eyes at night.'
            }
          >
            {APPEARANCE_OPTIONS.map(option => (
              <ListRow
                key={option.value}
                title={option.label}
                selected={appearance === option.value}
                onPress={() => handleAppearance(option.value)}
              />
            ))}
          </ListGroup>

          <ListGroup
            label="Haptics"
            footer={
              hapticsNotSaved
                ? 'Couldn’t save this on your phone. It goes back to the last choice when Linaw restarts.'
                : 'Short vibrations when you press Capture, change a value or get a result. Everything they signal is also on screen.'
            }
          >
            <ListRow
              title="Vibrate on taps and results"
              toggle={{ value: hapticsOn ?? true, onValueChange: handleHapticsToggle, disabled: hapticsOn === null }}
            />
          </ListGroup>

          {onCantMeasure || onPrivacy || onSavedAreas ? (
            <ListGroup label="About">
              {onPrivacy ? <ListRow title="Your data and privacy" chevron onPress={onPrivacy} /> : null}
              {onCantMeasure ? <ListRow title="What Linaw can’t measure" chevron onPress={onCantMeasure} /> : null}
              {onSavedAreas ? <ListRow title="Map data" value={`${mapProvider.attribution} · ${mapProvider.name}`} /> : null}
            </ListGroup>
          ) : null}

          {account && backup.settings.epoch !== null ? (
            <ListGroup footer="Removes backups from the cloud only. Surveys on your phones stay. Turning backup on again uploads this phone’s surveys.">
              <ListRow
                title="Delete cloud backups"
                action="destructive"
                onPress={backup.busy ? undefined : handleClearBackups}
                accessibilityHint="Needs internet. Turns backup off on every phone signed in to this account."
              />
            </ListGroup>
          ) : null}

          {account ? (
            deletion.kind === 'pending' ? (
              <ListGroup footer="We’ll email you when your account has been deleted. Until then you can keep using Linaw.">
                <ListRow title="Deletion requested" value={formatDate(deletion.requestedAt)} />
              </ListGroup>
            ) : requesting ? (
              <ListGroup>
                <View
                  style={s.busyRow}
                  accessible
                  accessibilityLabel="Sending deletion request"
                  accessibilityState={{ busy: true }}
                  accessibilityLiveRegion="polite"
                >
                  <ActivityIndicator />
                </View>
              </ListGroup>
            ) : (
              <ListGroup footer="Needs internet. Asks us to delete your account and cloud backups.">
                <ListRow
                  title="Delete account"
                  action="destructive"
                  onPress={handleDeleteAccount}
                  accessibilityHint="Asks before sending. Surveys on this phone stay unless you remove them."
                />
              </ListGroup>
            )
          ) : null}

          <ListGroup footer={`Linaw ${version}`} footerAlign="center">
            {signingOut ? (
              <View
                style={s.busyRow}
                accessible
                accessibilityLabel="Signing out"
                accessibilityState={{ busy: true }}
                accessibilityLiveRegion="polite"
              >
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
        </Stagger>
      </ScrollView>
      <StatusBarScrim />
    </View>
  );
};

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  flex: { flex: 1 },
  /**
   * Title, cards, group labels and footers all hang off the one screen gutter,
   * like Home, History and Fish. The round back button's edge sits on it too.
   */
  header: { paddingHorizontal: space.gutter, paddingBottom: space[12], gap: space[12] },
  /** Same height with or without the back button, so the title never shifts. */
  backRow: { flexDirection: 'row', minHeight: touch.min },
  groups: { gap: space[24], paddingHorizontal: space.gutter, paddingTop: space[8], paddingBottom: space[32] },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: inset.rowCompact,
    paddingVertical: inset.rowCompact,
    paddingHorizontal: space[16],
    borderRadius: radius.card,
    ...shape.continuous,
    backgroundColor: t.colors.card,
    // Matches the list groups below it: one soft lift in light mode.
    ...(t.scheme === 'light' ? elevation.card : null),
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
