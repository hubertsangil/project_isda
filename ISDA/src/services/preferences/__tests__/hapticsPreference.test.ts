import {
  haptics,
  setHapticsEnabled,
  setHapticsImpl,
} from '../../../theme/haptics';
import {
  HAPTICS_PREFERENCE_KEY,
  loadHapticsPreference,
  resetHapticsPreferenceForTests,
  saveHapticsPreference,
  type PreferenceStore,
} from '../hapticsPreference';

const memoryStore = (
  initial: Record<string, string> = {},
): PreferenceStore & { items: Map<string, string> } => {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: async key => items.get(key) ?? null,
    setItem: async (key, value) => {
      items.set(key, value);
    },
  };
};

const played = jest.fn();

beforeEach(() => {
  resetHapticsPreferenceForTests();
  setHapticsEnabled(true);
  played.mockClear();
  setHapticsImpl(played);
});
afterAll(() => {
  setHapticsImpl(() => {});
  setHapticsEnabled(true);
});

test('haptics are on when nothing is stored', async () => {
  await expect(loadHapticsPreference(memoryStore())).resolves.toBe(true);
  haptics.success();
  expect(played).toHaveBeenCalledWith('success');
});

test('a stored "off" silences every haptic', async () => {
  await expect(
    loadHapticsPreference(memoryStore({ [HAPTICS_PREFERENCE_KEY]: 'off' })),
  ).resolves.toBe(false);
  haptics.selection();
  haptics.error();
  expect(played).not.toHaveBeenCalled();
});

test('a failed read falls back to on', async () => {
  const store = memoryStore();
  store.getItem = async () => {
    throw new Error('keychain locked');
  };
  await expect(loadHapticsPreference(store)).resolves.toBe(true);
});

test('saving applies at once, persists, and later loads see it', async () => {
  const store = memoryStore();
  await expect(saveHapticsPreference(false, store)).resolves.toBe(true);
  expect(store.items.get(HAPTICS_PREFERENCE_KEY)).toBe('off');
  haptics.light();
  expect(played).not.toHaveBeenCalled();
  await expect(loadHapticsPreference(store)).resolves.toBe(false);

  resetHapticsPreferenceForTests();
  await expect(loadHapticsPreference(store)).resolves.toBe(false);
});

test('a failed write still applies the choice and reports it', async () => {
  const store = memoryStore();
  store.setItem = async () => {
    throw new Error('disk full');
  };
  await expect(saveHapticsPreference(false, store)).resolves.toBe(false);
  haptics.warning();
  expect(played).not.toHaveBeenCalled();
});

test('a choice made while the stored value is still loading wins', async () => {
  let finishRead!: (value: string | null) => void;
  const store = memoryStore();
  store.getItem = () => new Promise(resolve => (finishRead = resolve));
  const load = loadHapticsPreference(store);
  await saveHapticsPreference(false, store);
  finishRead('on');
  await load;
  haptics.success();
  expect(played).not.toHaveBeenCalled();
});
