/**
 * The Map's default area, remembered on this phone: a saved area's id, or
 * "all" to frame every survey (the default until one is pinned). Like the
 * other phone settings, signing out keeps it. A pinned area that has since
 * been removed falls back to all surveys.
 */
import { secureStore } from '../auth/secureStore';
import type { PreferenceStore } from './hapticsPreference';

export const MAP_AREA_PREFERENCE_KEY = 'preference.mapDefaultArea';
export const ALL_SURVEYS = 'all';

/** The stored default, or "all" when nothing (or nothing readable) is stored. */
export async function loadDefaultMapArea(store: PreferenceStore = secureStore): Promise<string> {
  try {
    return (await store.getItem(MAP_AREA_PREFERENCE_KEY)) || ALL_SURVEYS;
  } catch {
    return ALL_SURVEYS;
  }
}

/** Stores the default. Resolves false if it couldn't be stored. */
export async function saveDefaultMapArea(areaId: string, store: PreferenceStore = secureStore): Promise<boolean> {
  try {
    await store.setItem(MAP_AREA_PREFERENCE_KEY, areaId);
    return true;
  } catch {
    return false;
  }
}

/** The default to use now: the pinned area if it still exists, otherwise all surveys. */
export function resolveDefaultArea(stored: string, areaIds: readonly string[]): string {
  return stored !== ALL_SURVEYS && areaIds.includes(stored) ? stored : ALL_SURVEYS;
}
