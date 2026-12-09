import {
  ALL_SURVEYS,
  MAP_AREA_PREFERENCE_KEY,
  loadDefaultMapArea,
  resolveDefaultArea,
  saveDefaultMapArea,
} from '../mapAreaPreference';
import type { PreferenceStore } from '../hapticsPreference';

const memoryStore = (initial: Record<string, string> = {}, fail = false): PreferenceStore & { items: Map<string, string> } => {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: async key => {
      if (fail) throw new Error('keychain unavailable');
      return items.get(key) ?? null;
    },
    setItem: async (key, value) => {
      if (fail) throw new Error('keychain unavailable');
      items.set(key, value);
    },
  };
};

test('the Map opens on all surveys until an area is pinned', async () => {
  await expect(loadDefaultMapArea(memoryStore())).resolves.toBe(ALL_SURVEYS);
  await expect(loadDefaultMapArea(memoryStore({}, true))).resolves.toBe(ALL_SURVEYS);
});

test('a pinned area is stored and read back', async () => {
  const store = memoryStore();
  await expect(saveDefaultMapArea('a1', store)).resolves.toBe(true);
  expect(store.items.get(MAP_AREA_PREFERENCE_KEY)).toBe('a1');
  await expect(loadDefaultMapArea(store)).resolves.toBe('a1');
  await expect(saveDefaultMapArea('a1', memoryStore({}, true))).resolves.toBe(false);
});

test('a pinned area that no longer exists falls back to all surveys', () => {
  expect(resolveDefaultArea('a1', ['a1', 'a2'])).toBe('a1');
  expect(resolveDefaultArea('gone', ['a1'])).toBe(ALL_SURVEYS);
  expect(resolveDefaultArea(ALL_SURVEYS, [])).toBe(ALL_SURVEYS);
});
