/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import App from '../App';
import { authService } from '../src/services/AuthService';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

// Launch photo clean-up reads SQLite and the file system; it has its own tests.
jest.mock('../src/services/capture/cleanUp', () => ({ cleanUpCapturePhotos: jest.fn(async () => ({ deleted: [], failed: [] })) }));

// The tabs pull in camera and GPS natives; routing is what this test checks.
jest.mock('../src/app/navigation/MainNavigator', () => ({
  MainNavigator: () => {
    const { Text: RNText } = require('react-native');
    return <RNText>Main tabs</RNText>;
  },
}));

const textOf = (tree: ReactTestRenderer.ReactTestRenderer) =>
  JSON.stringify(tree.toJSON());

let mounted: ReactTestRenderer.ReactTestRenderer | undefined;

async function renderApp() {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  mounted = tree;
  return tree;
}

afterEach(async () => {
  // Unmount so the launch splash's timers don't fire after the test ends.
  const tree = mounted;
  mounted = undefined;
  if (tree) await ReactTestRenderer.act(async () => tree.unmount());
  await Keychain.resetGenericPassword({ service: 'linaw.active-account' });
  authService.stop();
});

test('signed out: opens on the How Linaw works guide', async () => {
  const tree = await renderApp();
  expect(textOf(tree)).toContain('Know your water before you stock it.');
  expect(textOf(tree)).toContain('See how it works');
  expect(textOf(tree)).toContain('I already have an account');
  expect(textOf(tree)).not.toContain('Main tabs');
});

test('stored account: opens the app without signing in again', async () => {
  await Keychain.setGenericPassword(
    'active-account',
    JSON.stringify({
      userId: 'user-1',
      email: 'a@example.com',
      cloudPaused: false,
    }),
    { service: 'linaw.active-account' },
  );
  const tree = await renderApp();
  expect(textOf(tree)).toContain('Main tabs');
  expect(textOf(tree)).not.toContain('Create an account');
});
