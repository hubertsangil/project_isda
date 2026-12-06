/**
 * @format
 */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme';

const mockPermission = { hasPermission: true, canRequestPermission: false, requestPermission: jest.fn(), status: 'authorized' };

jest.mock('react-native-vision-camera', () => {
  const mockReact = require('react');
  return {
    Camera: (props: object) => mockReact.createElement('Camera', props),
    useCameraDevice: () => ({ id: 'back' }),
    useCameraPermission: () => mockPermission,
    usePhotoOutput: () => ({ capturePhotoToFile: jest.fn() }),
  };
});
jest.mock('@react-native-community/geolocation', () => ({
  requestAuthorization: jest.fn(),
  getCurrentPosition: jest.fn(),
  watchPosition: jest.fn(() => 1),
  clearWatch: jest.fn(),
}));
jest.mock('uuid', () => ({ v4: () => 'test-uuid' }));
jest.mock('../../services/database', () => ({ initDatabase: jest.fn(), createSurvey: jest.fn() }));
jest.mock('../../services/AuthService', () => ({
  authService: {
    signIn: jest.fn(async () => ({ ok: false, error: { kind: 'invalidCredentials' } })),
    signUp: jest.fn(),
    getActiveAccount: jest.fn(() => null),
    getState: jest.fn(() => ({ status: 'signedOut' })),
    subscribe: jest.fn(() => () => {}),
  },
}));

import { AuthScreen } from '../AuthScreen/AuthScreen';
import { CaptureScreen } from '../CaptureScreen/CaptureScreen';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

const render = (node: React.ReactElement) => {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>{node}</ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  return tree;
};
const textOf = (tree: ReactTestRenderer.ReactTestRenderer) => JSON.stringify(tree.toJSON());
/** The pressable (not its host view) carrying this accessibility label. */
const pressable = (tree: ReactTestRenderer.ReactTestRenderer, label: string) =>
  tree.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
const input = (tree: ReactTestRenderer.ReactTestRenderer, label: string) =>
  tree.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onChangeText === 'function');

test('auth: labelled fields, one primary, plain-language errors', async () => {
  const tree = render(<AuthScreen />);
  expect(textOf(tree)).toContain('Email');
  expect(textOf(tree)).toContain('Create an account');

  // Empty submit: inline field errors, no service call
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Sign in').props.onPress();
  });
  expect(textOf(tree)).toContain('Enter your email address.');

  ReactTestRenderer.act(() => {
    input(tree, 'Email').props.onChangeText('ana@example.com');
    input(tree, 'Password').props.onChangeText('wrongpass1');
  });
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Sign in').props.onPress();
  });
  expect(textOf(tree)).toContain('Email or password is incorrect.');
  expect(textOf(tree)).not.toContain('Invalid login credentials');
});

test('auth: sign-up shows the password rule up front', () => {
  const tree = render(<AuthScreen />);
  ReactTestRenderer.act(() => pressable(tree, 'Create an account').props.onPress());
  expect(textOf(tree)).toContain('8 or more characters');
  expect(textOf(tree)).toContain('Confirm password');
  expect(textOf(tree)).toContain('works offline');
});

test('capture: camera chrome with GPS chip and capture tips', () => {
  const tree = render(<CaptureScreen onCancel={() => {}} onPhotoTips={() => {}} />);
  const t = textOf(tree);
  expect(t).toContain('Finding location…');
  expect(t).toContain('Need ±20 m to save · keep framing');
  expect(t).toContain('Only water in the frame');
  expect(t).toContain('Photo tips');
  expect(tree.root.findAll(n => n.props.accessibilityLabel === 'Take photo').length).toBeGreaterThan(0);
});

test('capture: permission needed explains why before asking', () => {
  mockPermission.hasPermission = false;
  mockPermission.canRequestPermission = true;
  const tree = render(<CaptureScreen />);
  const t = textOf(tree);
  expect(t).toContain('Linaw needs the camera');
  expect(t).toContain('Continue');
  mockPermission.hasPermission = true;
});
