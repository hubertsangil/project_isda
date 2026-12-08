import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Appearance, Text } from 'react-native';
import {
  getAppearancePreference,
  resetAppearancePreferenceForTests,
  ThemeProvider,
  useTheme,
} from '../../../theme';
import {
  APPEARANCE_PREFERENCE_KEY,
  loadAppearancePreference,
  resetAppearancePreferenceLoadForTests,
  saveAppearancePreference,
} from '../appearancePreference';
import type { PreferenceStore } from '../hapticsPreference';

const memoryStore = (
  initial: Record<string, string> = {},
  failWrites = false,
): PreferenceStore & { items: Map<string, string> } => {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: async key => items.get(key) ?? null,
    setItem: async (key, value) => {
      if (failWrites) throw new Error('keychain unavailable');
      items.set(key, value);
    },
  };
};

let setColorScheme: jest.SpyInstance;
beforeEach(() => {
  resetAppearancePreferenceLoadForTests();
  resetAppearancePreferenceForTests();
  setColorScheme = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
});
afterEach(() => setColorScheme.mockRestore());

test('follows the phone when nothing is stored', async () => {
  await expect(loadAppearancePreference(memoryStore())).resolves.toBe('system');
  expect(getAppearancePreference()).toBe('system');
});

test('applies a stored choice to the app and the platform', async () => {
  await expect(
    loadAppearancePreference(memoryStore({ [APPEARANCE_PREFERENCE_KEY]: 'dark' })),
  ).resolves.toBe('dark');
  await Promise.resolve();
  expect(getAppearancePreference()).toBe('dark');
  expect(setColorScheme).toHaveBeenLastCalledWith('dark');
});

test('ignores a stored value it does not know', async () => {
  await expect(
    loadAppearancePreference(memoryStore({ [APPEARANCE_PREFERENCE_KEY]: 'sepia' })),
  ).resolves.toBe('system');
});

test('saving applies the choice now and hands "system" back to the phone', async () => {
  const store = memoryStore();
  await expect(saveAppearancePreference('light', store)).resolves.toBe(true);
  expect(store.items.get(APPEARANCE_PREFERENCE_KEY)).toBe('light');
  expect(getAppearancePreference()).toBe('light');

  await saveAppearancePreference('system', store);
  expect(setColorScheme).toHaveBeenLastCalledWith('unspecified');
});

test('a failed write still applies the choice and reports it', async () => {
  await expect(saveAppearancePreference('dark', memoryStore({}, true))).resolves.toBe(false);
  expect(getAppearancePreference()).toBe('dark');
});

test('ThemeProvider follows the choice, and a forced scheme still wins', async () => {
  const Probe = () => <Text>{useTheme().scheme}</Text>;
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <ThemeProvider>
        <Probe />
        <ThemeProvider scheme="light">
          <Probe />
        </ThemeProvider>
      </ThemeProvider>,
    );
  });
  const schemes = () => tree.root.findAllByType(Text).map(node => node.props.children);
  await ReactTestRenderer.act(async () => {
    await saveAppearancePreference('dark', memoryStore());
  });
  expect(schemes()).toEqual(['dark', 'light']);
  await ReactTestRenderer.act(async () => {
    await saveAppearancePreference('light', memoryStore());
  });
  expect(schemes()).toEqual(['light', 'light']);
});
