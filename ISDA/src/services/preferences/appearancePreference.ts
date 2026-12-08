/**
 * Settings → Appearance, remembered on this phone.
 *
 * Follows the phone unless the person picked Light or Dark. Like haptics, the
 * choice belongs to the phone, not the account, so signing out keeps it. Read
 * failures fall back to the phone's setting; a write failure still applies the
 * choice until Linaw restarts and reports that it wasn't saved.
 */
import { secureStore } from '../auth/secureStore';
import {
  isAppearancePreference,
  setAppearancePreference,
  type AppearancePreference,
} from '../../theme/appearance';
import type { PreferenceStore } from './hapticsPreference';

export const APPEARANCE_PREFERENCE_KEY = 'preference.appearance';

let loading: Promise<AppearancePreference> | null = null;

/** Reads the stored choice once and applies it; later calls share the result. */
export function loadAppearancePreference(store: PreferenceStore = secureStore): Promise<AppearancePreference> {
  if (!loading) {
    const read = store.getItem(APPEARANCE_PREFERENCE_KEY).then(
      value => (isAppearancePreference(value) ? value : 'system'),
      (): AppearancePreference => 'system',
    );
    loading = read;
    // A choice made in Settings before the read finished wins.
    read.then(choice => {
      if (loading === read) setAppearancePreference(choice);
    });
  }
  return loading;
}

/** Applies the choice now and stores it. Resolves false if it couldn't be stored. */
export async function saveAppearancePreference(
  choice: AppearancePreference,
  store: PreferenceStore = secureStore,
): Promise<boolean> {
  setAppearancePreference(choice);
  loading = Promise.resolve(choice);
  try {
    await store.setItem(APPEARANCE_PREFERENCE_KEY, choice);
    return true;
  } catch {
    return false;
  }
}

/** Forgets the cached read. Tests only. */
export function resetAppearancePreferenceLoadForTests(): void {
  loading = null;
}
