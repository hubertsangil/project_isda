/**
 * @format
 */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme';

let mockCameraStatus = 'authorized';

jest.mock('react-native-vision-camera', () => {
  const mockReact = require('react');
  return {
    Camera: (props: object) => mockReact.createElement('Camera', props),
    useCameraDevice: () => ({ id: 'back' }),
    usePhotoOutput: () => ({ capturePhotoToFile: jest.fn() }),
    VisionCamera: {
      get cameraPermissionStatus() {
        return mockCameraStatus;
      },
      requestCameraPermission: jest.fn(async () => true),
    },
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
    signOut: jest.fn(async () => {}),
    requestPasswordReset: jest.fn(async () => ({ ok: true })),
    resendConfirmation: jest.fn(async () => ({ ok: true })),
    completePasswordReset: jest.fn(async () => ({ ok: false, error: { kind: 'samePassword' } })),
    cancelPasswordReset: jest.fn(async () => {}),
    clearNotice: jest.fn(),
    getActiveAccount: jest.fn(() => null),
    getState: jest.fn(() => mockAuthState),
    subscribe: jest.fn(() => () => {}),
  },
}));
let mockAuthState: object = { status: 'signedOut' };

import { AuthScreen } from '../AuthScreen/AuthScreen';
import { CaptureScreen } from '../CaptureScreen/CaptureScreen';
import { SpeciesScreen } from '../SpeciesScreen/SpeciesScreen';
import { ForgotPasswordScreen } from '../AuthScreen/ForgotPasswordScreen';
import { SetNewPasswordScreen } from '../AuthScreen/SetNewPasswordScreen';
import { SettingsScreen } from '../SettingsScreen/SettingsScreen';
import { authService } from '../../services/AuthService';
import { PASSWORD_RE } from '../AuthScreen/authCopy';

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

test('species: displays all five offline profiles and reveals their provenance', () => {
  const tree = render(<SpeciesScreen />);
  for (const label of ['Nile Tilapia, Tilapia', 'Milkfish, Bangus', 'African Catfish, Hito', 'Striped Snakehead, Dalag', 'Common Carp, Carpa']) {
    expect(pressable(tree, label).props.accessibilityState.expanded).toBe(false);
  }
  ReactTestRenderer.act(() => pressable(tree, 'Milkfish, Bangus').props.onPress());
  expect(pressable(tree, 'Milkfish, Bangus').props.accessibilityState.expanded).toBe(true);
  expect(textOf(tree)).toContain('Profile version');
  expect(textOf(tree)).toContain('https://www.seafdec.org.ph/milkfish/');
  expect(textOf(tree)).toContain('ppt');
  expect(textOf(tree)).toContain('°C');
  ReactTestRenderer.act(() => pressable(tree, 'Striped Snakehead, Dalag').props.onPress());
  expect(pressable(tree, 'Milkfish, Bangus').props.accessibilityState.expanded).toBe(false);
  expect(textOf(tree)).toContain('https://ctujsvn.ctu.edu.vn/index.php/ctujsvn/article/view/49');
  ReactTestRenderer.act(() => tree.unmount());
});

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

/** Renders and lets the async permission check settle. */
const renderSettled = async (node: React.ReactElement) => {
  const tree = render(node);
  await ReactTestRenderer.act(async () => {});
  return tree;
};

test('capture: camera chrome with GPS chip and capture tips', async () => {
  const tree = await renderSettled(<CaptureScreen onCancel={() => {}} onPhotoTips={() => {}} />);
  const t = textOf(tree);
  expect(t).toContain('Finding location…');
  expect(t).toContain('Need ±20 m to save · keep framing');
  expect(t).toContain('Only water in the frame');
  expect(t).toContain('Photo tips');
  expect(tree.root.findAll(n => n.props.accessibilityLabel === 'Take photo').length).toBeGreaterThan(0);
  // The preview is cropped to fill, which the saved preview geometry assumes.
  expect(tree.root.find(n => (n.type as unknown) === 'Camera').props.resizeMode).toBe('cover');
});

test('capture: permission needed explains camera and location before asking', async () => {
  mockCameraStatus = 'not-determined';
  const tree = await renderSettled(<CaptureScreen />);
  const t = textOf(tree);
  expect(t).toContain('Linaw needs the camera');
  expect(t).toContain('precise location');
  expect(t).toContain('Continue');
  expect(t).not.toContain('microphone');
  mockCameraStatus = 'authorized';
});

test('capture: a refused camera points to Settings', async () => {
  mockCameraStatus = 'denied';
  const t = textOf(await renderSettled(<CaptureScreen />));
  expect(t).toContain('Camera access is off. Turn it on for Linaw in Settings.');
  expect(t).toContain('Open Settings');
  mockCameraStatus = 'authorized';
});

test('capture: a restricted camera says who can change it', async () => {
  mockCameraStatus = 'restricted';
  const t = textOf(await renderSettled(<CaptureScreen />));
  expect(t).toContain('restricted on this phone');
  mockCameraStatus = 'authorized';
});

test('auth: an expired reset link explains itself and offers a new link', () => {
  mockAuthState = { status: 'signedOut', notice: { kind: 'linkExpired', link: 'reset' } };
  const onForgot = jest.fn();
  const tree = render(<AuthScreen onForgotPassword={onForgot} />);
  expect(textOf(tree)).toContain('This reset link has expired or was already used.');
  ReactTestRenderer.act(() => pressable(tree, 'Get a new link').props.onPress());
  expect(onForgot).toHaveBeenCalled();
  mockAuthState = { status: 'signedOut' };
});

test('auth: an unconfirmed email can ask for a new confirmation link', async () => {
  (authService.signIn as jest.Mock).mockResolvedValueOnce({ ok: false, error: { kind: 'emailNotConfirmed' } });
  const tree = render(<AuthScreen onForgotPassword={() => {}} />);
  expect(textOf(tree)).toContain('Forgot password?');
  ReactTestRenderer.act(() => {
    input(tree, 'Email').props.onChangeText('ana@example.com');
    input(tree, 'Password').props.onChangeText('pw');
  });
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Sign in').props.onPress();
  });
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Send a new link').props.onPress();
  });
  expect(authService.resendConfirmation).toHaveBeenCalledWith('ana@example.com');
  expect(textOf(tree)).toContain('Check your email');
});

test('forgot password: validates, sends, and never says whether the account exists', async () => {
  const tree = render(<ForgotPasswordScreen onDone={() => {}} />);
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Send reset link').props.onPress();
  });
  expect(textOf(tree)).toContain('Enter your email address.');
  expect(authService.requestPasswordReset).not.toHaveBeenCalled();

  ReactTestRenderer.act(() => input(tree, 'Email').props.onChangeText('ana@example.com'));
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Send reset link').props.onPress();
  });
  expect(authService.requestPasswordReset).toHaveBeenCalledWith('ana@example.com');
  expect(textOf(tree)).toContain('If there’s a Linaw account for');
});

test('new password: rule up front, mismatch caught, server errors in plain words', async () => {
  const tree = render(<SetNewPasswordScreen email="ana@example.com" />);
  expect(textOf(tree)).toContain('8 or more characters');
  ReactTestRenderer.act(() => {
    input(tree, 'New password').props.onChangeText('Goodpass1!');
    input(tree, 'Confirm password').props.onChangeText('Otherpass1!');
  });
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Set new password').props.onPress();
  });
  expect(textOf(tree)).toContain('The passwords don’t match.');
  expect(authService.completePasswordReset).not.toHaveBeenCalled();

  ReactTestRenderer.act(() => input(tree, 'Confirm password').props.onChangeText('Goodpass1!'));
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Set new password').props.onPress();
  });
  expect(textOf(tree)).toContain('different from your old one');
  ReactTestRenderer.act(() => pressable(tree, 'Cancel').props.onPress());
  expect(authService.cancelPasswordReset).toHaveBeenCalled();
});

test('settings: shows the account, cloud paused, and signs out after confirming', async () => {
  mockAuthState = {
    status: 'signedIn',
    account: { userId: 'u', email: 'ana@example.com', cloudPaused: true },
  };
  // Jest runs as iOS: confirm through the action sheet (index 0 is Sign out).
  const { ActionSheetIOS } = require('react-native');
  const alert = jest
    .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
    .mockImplementation((...args: unknown[]) => (args[1] as (i: number) => void)(0));
  const onSignInAgain = jest.fn();
  const tree = render(<SettingsScreen onSignInAgain={onSignInAgain} />);
  const t = textOf(tree);
  ReactTestRenderer.act(() => pressable(tree, 'Sign in').props.onPress());
  expect(onSignInAgain).toHaveBeenCalled();
  expect(t).toContain('ana@example.com');
  expect(t).toContain('Sign in again to back up.');
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Sign out').props.onPress();
  });
  expect((alert.mock.calls[0][0] as { message: string }).message).toContain(
    'You’ll need internet to sign back in.',
  );
  expect(authService.signOut).toHaveBeenCalled();
  alert.mockRestore();
  mockAuthState = { status: 'signedOut' };
});

test('password rule matches PRD F-01: 8+ characters, a letter and a number, anything else allowed', () => {
  expect(PASSWORD_RE.test('fishpond7')).toBe(true);
  expect(PASSWORD_RE.test('tilapia-2024!')).toBe(true);
  expect(PASSWORD_RE.test('ilog 2 sa bayan')).toBe(true);
  expect(PASSWORD_RE.test('short1')).toBe(false);
  expect(PASSWORD_RE.test('nonumbers')).toBe(false);
  expect(PASSWORD_RE.test('12345678')).toBe(false);
});

test('sign in again: prefilled, sign-in only, returns when done', async () => {
  (authService.signIn as jest.Mock).mockResolvedValueOnce({ ok: true });
  const onDone = jest.fn();
  const tree = render(<AuthScreen reauthEmail="ana@example.com" onDone={onDone} />);
  const t = textOf(tree);
  expect(t).toContain('Sign in again');
  expect(t).toContain('Your surveys on this phone are safe.');
  expect(t).not.toContain('Create an account');
  expect(input(tree, 'Email').props.value).toBe('ana@example.com');
  ReactTestRenderer.act(() => input(tree, 'Password').props.onChangeText('fishpond7'));
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Sign in').props.onPress();
  });
  expect(authService.signIn).toHaveBeenLastCalledWith('ana@example.com', 'fishpond7');
  expect(onDone).toHaveBeenCalled();
});
