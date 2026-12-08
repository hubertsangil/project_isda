/**
 * Settings → Haptics, remembered on this phone (design system §10).
 *
 * Haptics are on unless the person turned them off. The choice belongs to the
 * phone, not the account, so signing out keeps it. Read failures fall back to
 * on; a write failure still applies the choice until Linaw restarts and
 * reports that it wasn't saved.
 */
import { secureStore } from '../auth/secureStore';
import { setHapticsEnabled } from '../../theme/haptics';

export const HAPTICS_PREFERENCE_KEY = 'preference.haptics';

export interface PreferenceStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

let loading: Promise<boolean> | null = null;

/** Reads the stored choice once and applies it; later calls share the result. */
export function loadHapticsPreference(
  store: PreferenceStore = secureStore,
): Promise<boolean> {
  if (!loading) {
    const read = store.getItem(HAPTICS_PREFERENCE_KEY).then(
      value => value !== 'off',
      () => true,
    );
    loading = read;
    // A choice made in Settings before the read finished wins.
    read.then(enabled => {
      if (loading === read) setHapticsEnabled(enabled);
    });
  }
  return loading;
}

/** Applies the choice now and stores it. Resolves false if it couldn't be stored. */
export async function saveHapticsPreference(
  enabled: boolean,
  store: PreferenceStore = secureStore,
): Promise<boolean> {
  setHapticsEnabled(enabled);
  loading = Promise.resolve(enabled);
  try {
    await store.setItem(HAPTICS_PREFERENCE_KEY, enabled ? 'on' : 'off');
    return true;
  } catch {
    return false;
  }
}

/** Forgets the cached read. Tests only. */
export function resetHapticsPreferenceForTests() {
  loading = null;
}
