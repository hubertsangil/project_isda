/**
 * @format
 */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme';

let mockCameraStatus = 'authorized';
/** Whether the mocked native session reports onStarted after mounting. */
let mockCameraStarts = true;
/** Whether the mocked phone fails to configure preview + photo + frame outputs together. */
let mockFramesUnsupported = false;
/** The outputs of each session the Capture screen configured, in order. */
const mockSessions: unknown[][] = [];
/** The latest frame callback the Capture screen handed its frame output. */
const mockFrameOutput: { onFrame: ((frame: unknown) => void) | null } = { onFrame: null };

jest.mock('react-native-vision-camera', () => {
  const mockReact = require('react');
  // Stable, like the real hooks (useMemo): the session reports its outputs once per mount.
  // Reported in sensor axes, 4:3 like the photo and the frame stream.
  const previewOutput = { currentResolution: { width: 1440, height: 1080 } };
  const photoOutput = { capturePhotoToFile: jest.fn() };
  const frameOutput = {};
  return {
    NativePreviewView: (props: object) => mockReact.createElement('Camera', props),
    useCamera: (props: { outputs: unknown[]; onStarted?: () => void; onError?: (error: Error) => void }) => {
      mockReact.useEffect(() => {
        mockSessions.push(props.outputs);
        if (mockFramesUnsupported && props.outputs.includes(frameOutput)) {
          props.onError?.(new Error('No supported surface combination'));
        } else if (mockCameraStarts) {
          props.onStarted?.();
        }
      }, []);
    },
    usePreviewOutput: () => previewOutput,
    useCameraDevice: () => ({ id: 'back' }),
    usePhotoOutput: () => photoOutput,
    // The live framing check: tests feed frames to the latest onFrame by hand.
    useFrameOutput: (props: { onFrame: (frame: unknown) => void }) => {
      mockFrameOutput.onFrame = props.onFrame;
      return frameOutput;
    },
    CommonResolutions: { VGA_4_3: { width: 480, height: 640 } },
    VisionCamera: {
      get cameraPermissionStatus() {
        return mockCameraStatus;
      },
      requestCameraPermission: jest.fn(async () => true),
    },
  };
});
jest.mock('@react-native-community/geolocation', () => ({
  setRNConfiguration: jest.fn(),
  requestAuthorization: jest.fn(),
  getCurrentPosition: jest.fn(),
  watchPosition: jest.fn(() => 1),
  clearWatch: jest.fn(),
}));
jest.mock('uuid', () => ({ v4: () => 'test-uuid' }));
jest.mock('../../services/database', () => ({ countSurveys: jest.fn(async () => 0), listPhotoUris: jest.fn(async () => []) }));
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
    getActiveAccount: jest.fn(() => (mockAuthState as { account?: object }).account ?? null),
    getGeneration: jest.fn(() => 1),
    getState: jest.fn(() => mockAuthState),
    subscribe: jest.fn(() => () => {}),
  },
}));
let mockAuthState: object = { status: 'signedOut' };
const mockBackupRpc = jest.fn(async (fn: string) => ({ data: { epoch: fn === 'backup_clear' ? 2 : 1 }, error: null }));
// The real BackupService with in-memory storage and a fake RPC (the index wires Supabase).
jest.mock('../../services/backup', () => {
  const actual = jest.requireActual('../../services/backup/BackupService');
  const stored = new Map<string, string>();
  return {
    ...actual,
    backupService: new actual.BackupService({
      store: {
        getItem: async (key: string) => stored.get(key) ?? null,
        setItem: async (key: string, value: string) => {
          stored.set(key, value);
        },
      },
      rpc: (fn: string) => mockBackupRpc(fn),
      sessionUserId: async () => 'backup-user',
      isConfigured: () => true,
      auth: {
        getActiveAccount: () => (mockAuthState as { account?: object }).account ?? null,
        getGeneration: () => 1,
      },
    }),
  };
});

const mockDeletion = {
  status: jest.fn(async () => ({ kind: 'none' })),
  request: jest.fn(async () => ({ ok: true, requestedAt: '2026-12-07T05:00:00.000Z' })),
};
jest.mock('../../services/account', () => ({
  get accountDeletionService() {
    return mockDeletion;
  },
}));
const mockLocalData = {
  summarizeLocalData: jest.fn(async (_id: string) => ({ surveys: 42, unsynced: 3 })),
  removeLocalAccountData: jest.fn(async (_id: string) => undefined),
  resetSyncAfterClear: jest.fn(async (_id: string) => undefined),
};
jest.mock('../../services/localData', () => ({
  summarizeLocalData: (id: string) => mockLocalData.summarizeLocalData(id),
  removeLocalAccountData: (id: string) => mockLocalData.removeLocalAccountData(id),
  resetSyncAfterClear: (id: string) => mockLocalData.resetSyncAfterClear(id),
}));

import { AuthScreen } from '../AuthScreen/AuthScreen';
import { CaptureScreen } from '../CaptureScreen/CaptureScreen';
import { BUNDLED_PROFILE_VERSION, bundledSpeciesProfiles } from '../../services/seedProfilesV2';
import { SpeciesScreen, type StoredSpeciesProfile } from '../SpeciesScreen/SpeciesScreen';
import { FishDetailScreen } from '../SpeciesScreen/FishDetailScreen';
import { ForgotPasswordScreen } from '../AuthScreen/ForgotPasswordScreen';
import { SetNewPasswordScreen } from '../AuthScreen/SetNewPasswordScreen';
import { SettingsScreen } from '../SettingsScreen/SettingsScreen';
import { PrivacyScreen } from '../SettingsScreen/PrivacyScreen';
import { authService } from '../../services/AuthService';
import Geolocation from '@react-native-community/geolocation';
import { usePhotoOutput } from 'react-native-vision-camera';
import * as photoStore from '../../services/capture/photoStore';
import { PASSWORD_RE } from '../AuthScreen/authCopy';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

// Every tree is unmounted after its test, so live timers (the GPS chip's seconds) don't outlive Jest.
const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
afterEach(() => {
  mounted.splice(0).forEach(tree => ReactTestRenderer.act(() => tree.unmount()));
});

const render = (node: React.ReactElement) => {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>{node}</ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  mounted.push(tree);
  return tree;
};
const textOf = (tree: ReactTestRenderer.ReactTestRenderer) => JSON.stringify(tree.toJSON());
/** The pressable (not its host view) carrying this accessibility label. */
const pressable = (tree: ReactTestRenderer.ReactTestRenderer, label: string) =>
  tree.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
const input = (tree: ReactTestRenderer.ReactTestRenderer, label: string) =>
  tree.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onChangeText === 'function');

const storedTestProfiles: StoredSpeciesProfile[] = bundledSpeciesProfiles.map(p => ({
  id: p.id,
  version: BUNDLED_PROFILE_VERSION,
  commonName: p.commonName,
  localName: p.localName,
  scientificName: p.scientificName,
  temperature: p.temperature.map(([x, y]) => [x, y] as const),
  salinity: p.salinity.map(([x, y]) => [x, y] as const),
  citations: [...p.citations],
  publishedAt: '2026-12-06T00:00:00+08:00',
}));

test('fish catalog: five offline profiles from the v2 store, local name first, best ranges, opens a fish', async () => {
  const loader = jest.fn(async () => storedTestProfiles);
  const onOpen = jest.fn();
  const tree = render(<SpeciesScreen loadProfiles={loader} onOpen={onOpen} />);
  await ReactTestRenderer.act(async () => {
    await Promise.resolve();
  });

  for (const label of ['Tilapia, Nile Tilapia', 'Bangus, Milkfish', 'Hito, African Catfish', 'Dalag, Striped Snakehead', 'Carpa, Common Carp']) {
    expect(pressable(tree, label)).toBeTruthy();
  }
  // Best salinity for milkfish, read from its curve; the fish is drawn on each card.
  expect(textOf(tree)).toContain('10–32 ppt');
  expect(tree.root.findAll(n => n.type === ('SkiaCanvas' as never)).length).toBeGreaterThanOrEqual(5);
  ReactTestRenderer.act(() => pressable(tree, 'Bangus, Milkfish').props.onPress());
  expect(onOpen).toHaveBeenCalledWith('milkfish');
  ReactTestRenderer.act(() => tree.unmount());

  // Error + real retry state
  const failingLoader = jest
    .fn<Promise<StoredSpeciesProfile[]>, []>()
    .mockRejectedValueOnce(new Error('Five current species profiles are required'))
    .mockResolvedValueOnce(storedTestProfiles);
  const errorTree = render(<SpeciesScreen loadProfiles={failingLoader} />);
  await ReactTestRenderer.act(async () => {
    await Promise.resolve();
  });
  expect(textOf(errorTree)).toContain('Approved profiles unavailable');
  await ReactTestRenderer.act(async () => {
    pressable(errorTree, 'Try again').props.onPress();
    await Promise.resolve();
  });
  expect(failingLoader).toHaveBeenCalledTimes(2);
  expect(textOf(errorTree)).toContain('Nile Tilapia');
  ReactTestRenderer.act(() => errorTree.unmount());
});

test('fish page: ranges, endpoint notes, sources and version for one fish; back returns', async () => {
  const onBack = jest.fn();
  const tree = render(<FishDetailScreen speciesId="milkfish" onBack={onBack} loadProfiles={async () => storedTestProfiles} />);
  await ReactTestRenderer.act(async () => {
    await Promise.resolve();
  });
  const text = textOf(tree);
  expect(text).toContain('Bangus');
  expect(text).toContain('Milkfish');
  expect(text).toContain('Chanos chanos');
  expect(text).toContain('Profile version');
  expect(text).toContain('10–32 ppt');
  expect(text).toContain('At 0 ppt, suitability is 0.5');
  expect(text).toContain('https://www.seafdec.org.ph/milkfish/');
  expect(text).toContain('°C');
  expect(text).toContain('Water appearance');
  ReactTestRenderer.act(() => pressable(tree, 'Back').props.onPress());
  expect(onBack).toHaveBeenCalled();
  ReactTestRenderer.act(() => tree.unmount());

  const snakehead = render(<FishDetailScreen speciesId="snakehead_striped" onBack={onBack} loadProfiles={async () => storedTestProfiles} />);
  await ReactTestRenderer.act(async () => {
    await Promise.resolve();
  });
  expect(textOf(snakehead)).toContain('0–6 ppt');
  expect(textOf(snakehead)).toContain('https://ctujsvn.ctu.edu.vn/index.php/ctujsvn/article/view/49');
  ReactTestRenderer.act(() => snakehead.unmount());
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

test('capture: camera chrome with GPS chip and a Photo tips control', async () => {
  const tree = await renderSettled(<CaptureScreen onCancel={() => {}} onPhotoTips={() => {}} />);
  const t = textOf(tree);
  expect(t).toContain('Finding location…');
  expect(t).toContain('Need ±20 m to save · keep framing');
  // The habits live in Photo tips, not in a card over the camera.
  expect(t).not.toContain('Only water in the frame');
  expect(t).toContain('Photo tips');
  // The live session hands up its own outputs, which arms the shutter.
  const shutter = tree.root.find(n => n.props.accessibilityLabel === 'Take photo' && n.props.accessibilityState);
  expect(shutter.props.accessibilityState.busy).toBe(false);
  // The search counts its seconds live, so it never looks frozen.
  expect(t).toMatch(/\d+ s/);
  // The preview is cropped to fill, which the saved preview geometry assumes.
  expect(tree.root.find(n => (n.type as unknown) === 'Camera').props.resizeMode).toBe('cover');
});

test('capture: the shutter waits for the native camera session to start', async () => {
  mockCameraStarts = false;
  const tree = await renderSettled(<CaptureScreen />);
  const shutter = tree.root.find(n => n.props.accessibilityLabel === 'Take photo' && n.props.accessibilityState);
  expect(shutter.props.accessibilityState.busy).toBe(true);
  mockCameraStarts = true;
});

test('capture: a phone that can’t stream the framing check still takes photos', async () => {
  mockFramesUnsupported = true;
  mockSessions.length = 0;
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const tree = await renderSettled(<CaptureScreen />);
    // The first session asked for preview, photo and frames, and failed to configure;
    // a fresh session without the frame stream starts and arms the shutter.
    expect(mockSessions.map(outputs => outputs.length)).toEqual([3, 2]);
    const shutter = tree.root.find(n => n.props.accessibilityLabel === 'Take photo' && n.props.accessibilityState);
    expect(shutter.props.accessibilityState.busy).toBe(false);
  } finally {
    warn.mockRestore();
    mockFramesUnsupported = false;
  }
});

test('capture: GPS stops once the photo’s location window closes, and Retake restarts it', async () => {
  jest.useFakeTimers();
  try {
    jest.mocked(Geolocation.requestAuthorization).mockImplementation(ok => ok?.());
    jest.mocked(usePhotoOutput().capturePhotoToFile).mockResolvedValue({
      filePath: '/tmp/shot.jpg',
      width: 4032,
      height: 3024,
      orientation: 'up',
      isMirrored: false,
    } as never);
    const adopt = jest.spyOn(photoStore, 'adoptCapture').mockResolvedValue('/captures/pending/test-uuid.jpg');
    const discard = jest.spyOn(photoStore, 'discardPending').mockResolvedValue(true);
    const watch = jest.mocked(Geolocation.watchPosition);
    const clear = jest.mocked(Geolocation.clearWatch);

    const tree = await renderSettled(<CaptureScreen />);
    expect(watch).toHaveBeenCalledTimes(1);
    await ReactTestRenderer.act(async () => {
      await pressable(tree, 'Take photo').props.onPress();
    });
    expect(textOf(tree)).toContain('Your photo');
    // Still searching for this photo's location: the watch keeps running.
    expect(clear).not.toHaveBeenCalled();

    await ReactTestRenderer.act(async () => {
      jest.advanceTimersByTime(61_000);
    });
    expect(textOf(tree)).toContain('Retake the photo to save it');
    expect(clear).toHaveBeenCalledTimes(1);

    await ReactTestRenderer.act(async () => {
      pressable(tree, 'Retake').props.onPress();
    });
    expect(watch).toHaveBeenCalledTimes(2);
    adopt.mockRestore();
    discard.mockRestore();
  } finally {
    jest.mocked(Geolocation.requestAuthorization).mockReset();
    jest.mocked(Geolocation.watchPosition).mockClear();
    jest.mocked(Geolocation.clearWatch).mockClear();
    jest.useRealTimers();
  }
});

/** A small 3:4 upright BGRA frame of one colour with +/-1 jitter, as VisionCamera hands it over. */
function fakeFrame(rgb: readonly number[]) {
  const width = 120;
  const height = 160;
  const pixels = new Uint8Array(width * height * 4);
  let state = 13;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    for (const [channel, index] of [[0, 2], [1, 1], [2, 0]]) {
      state = (state * 48271) % 2147483647;
      pixels[offset + index] = Math.max(1, Math.min(254, rgb[channel] + (state % 3) - 1));
    }
    pixels[offset + 3] = 255;
  }
  return {
    pixelFormat: 'rgb-bgra-8-bit',
    width,
    height,
    bytesPerRow: width * 4,
    orientation: 'up',
    getPixelBuffer: () => pixels.buffer,
    dispose: jest.fn(),
  };
}

/** Lays out the camera screen (the test renderer has no layout pass): a 300 x 400 preview, 3:4 like the frame. */
function layOutCamera(tree: ReactTestRenderer.ReactTestRenderer) {
  const withLayout = tree.root.findAll(n => typeof n.props.onLayout === 'function' && typeof n.type === 'string');
  const event = (x: number, y: number, width: number, height: number) => ({ nativeEvent: { layout: { x, y, width, height } } });
  ReactTestRenderer.act(() => {
    withLayout[0].props.onLayout(event(0, 0, 300, 400)); // screen
    withLayout[1].props.onLayout(event(0, 60, 300, 240)); // viewfinder
    withLayout[2].props.onLayout(event(50, 20, 200, 200)); // reticle
  });
}

/** Feeds one frame every 200 ms for `ms`, letting each verdict reach the screen. */
async function feedFrames(rgb: readonly number[], ms: number) {
  const frame = fakeFrame(rgb);
  for (let elapsed = 0; elapsed <= ms; elapsed += 200) {
    jest.setSystemTime(Date.now() + 200);
    await ReactTestRenderer.act(async () => {
      mockFrameOutput.onFrame?.(frame);
    });
  }
}

const NOT_WATER_HINT = 'Point the camera at open water. Keep banks and sky out of the square.';

test('capture: a frame that isn’t water shows an advisory hint that clears over water', async () => {
  jest.useFakeTimers({ doNotFake: ['queueMicrotask', 'nextTick'] });
  try {
    const tree = await renderSettled(<CaptureScreen />);
    layOutCamera(tree);
    await feedFrames([150, 150, 145], 400); // concrete, briefly: no hint yet
    expect(textOf(tree)).not.toContain(NOT_WATER_HINT);
    await feedFrames([150, 150, 145], 400);
    expect(textOf(tree)).toContain(NOT_WATER_HINT);
    // Advisory only: the shutter stays armed.
    const shutter = tree.root.find(n => n.props.accessibilityLabel === 'Take photo' && n.props.accessibilityState);
    expect(shutter.props.accessibilityState.busy).toBe(false);
    await feedFrames([68, 119, 70], 800); // FU 8 water
    expect(textOf(tree)).not.toContain(NOT_WATER_HINT);
  } finally {
    jest.useRealTimers();
  }
});

test('capture: no framing hint when the preview and frame streams differ in shape', async () => {
  jest.useFakeTimers({ doNotFake: ['queueMicrotask', 'nextTick'] });
  const previewOutput = require('react-native-vision-camera').usePreviewOutput();
  const resolution = previewOutput.currentResolution;
  // 16:9 preview over a 3:4 frame: they show different crops, so the square can't be placed.
  previewOutput.currentResolution = { width: 1920, height: 1080 };
  try {
    const tree = await renderSettled(<CaptureScreen />);
    layOutCamera(tree);
    await feedFrames([150, 150, 145], 2000);
    expect(textOf(tree)).not.toContain(NOT_WATER_HINT);
  } finally {
    previewOutput.currentResolution = resolution;
    jest.useRealTimers();
  }
});

test('capture: a failed save outranks the framing hint', async () => {
  jest.useFakeTimers({ doNotFake: ['queueMicrotask', 'nextTick'] });
  const capture = jest.mocked(usePhotoOutput().capturePhotoToFile);
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    capture.mockRejectedValueOnce(new Error('no space'));
    const tree = await renderSettled(<CaptureScreen />);
    layOutCamera(tree);
    await feedFrames([150, 150, 145], 2000);
    expect(textOf(tree)).toContain(NOT_WATER_HINT);
    await ReactTestRenderer.act(async () => {
      await pressable(tree, 'Take photo').props.onPress();
    });
    expect(textOf(tree)).toContain('The photo didn’t save. Tap the shutter to take it again.');
    expect(textOf(tree)).not.toContain(NOT_WATER_HINT);
  } finally {
    error.mockRestore();
    capture.mockReset();
    jest.useRealTimers();
  }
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

/** A settings toggle row: the row is the labelled switch; the native Switch inside holds the value. */
function switchRow(tree: ReactTestRenderer.ReactTestRenderer, title: string) {
  return tree.root.findAll(
    n => n.props.accessibilityRole === 'switch' && n.props.accessibilityLabel === title && typeof n.type !== 'string',
  )[0];
}
function switchIn(tree: ReactTestRenderer.ReactTestRenderer, title: string) {
  const { Switch } = require('react-native');
  return switchRow(tree, title).findByType(Switch);
}

test('settings: backup is off until the user confirms the opt-in, and clearing confirms first', async () => {
  mockAuthState = {
    status: 'signedIn',
    account: { userId: 'backup-user', email: 'ana@example.com', cloudPaused: false },
  };
  const { Alert, ActionSheetIOS } = require('react-native');
  const backupSwitch = (tree: ReactTestRenderer.ReactTestRenderer) =>
    switchIn(tree, 'Back up survey records');
  const tree = render(<SettingsScreen />);
  await ReactTestRenderer.act(async () => {});

  expect(textOf(tree)).toContain('Off by default. Photos are never backed up');
  expect(backupSwitch(tree).props.value).toBe(false);
  expect(textOf(tree)).not.toContain('Delete cloud backups');

  // "Not now" changes nothing and calls no server.
  const alert = jest.spyOn(Alert, 'alert');
  alert.mockImplementationOnce((...args: unknown[]) => (args[2] as { onPress: () => void }[])[0].onPress());
  await ReactTestRenderer.act(async () => {
    await backupSwitch(tree).props.onValueChange(true);
  });
  expect((alert.mock.calls[0] as string[])[0]).toBe('Back up surveys?');
  expect((alert.mock.calls[0] as string[])[1]).toContain('Photos are never uploaded.');
  expect(mockBackupRpc).not.toHaveBeenCalled();
  expect(backupSwitch(tree).props.value).toBe(false);

  // "Turn on backup" fetches the epoch and turns it on.
  alert.mockImplementationOnce((...args: unknown[]) => (args[2] as { onPress: () => void }[])[1].onPress());
  await ReactTestRenderer.act(async () => {
    await backupSwitch(tree).props.onValueChange(true);
  });
  expect(mockBackupRpc).toHaveBeenCalledWith('backup_account');
  expect(backupSwitch(tree).props.value).toBe(true);
  expect(textOf(tree)).toContain('Not yet');
  expect(textOf(tree)).toContain('Delete cloud backups');

  // Clearing goes through a destructive action sheet, then turns backup off.
  const sheet = jest
    .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
    .mockImplementation((...args: unknown[]) => (args[1] as (i: number) => void)(0));
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Delete cloud backups').props.onPress();
  });
  expect((sheet.mock.calls[0][0] as { destructiveButtonIndex: number }).destructiveButtonIndex).toBe(0);
  expect(mockBackupRpc).toHaveBeenLastCalledWith('backup_clear');
  expect(backupSwitch(tree).props.value).toBe(false);

  // A failed turn-on says so and leaves backup off.
  mockBackupRpc.mockResolvedValueOnce({ data: null, error: { code: '', message: 'Network request failed' } } as never);
  alert.mockImplementationOnce((...args: unknown[]) => (args[2] as { onPress: () => void }[])[1].onPress());
  await ReactTestRenderer.act(async () => {
    await backupSwitch(tree).props.onValueChange(true);
  });
  expect(textOf(tree)).toContain('Couldn’t turn on backup.');
  expect(textOf(tree)).toContain('Nothing was changed.');
  expect(backupSwitch(tree).props.value).toBe(false);

  alert.mockRestore();
  sheet.mockRestore();
  mockAuthState = { status: 'signedOut' };
});

test('privacy: explains collection, photo exclusion, backup choice and limitations', () => {
  const onDone = jest.fn();
  const tree = render(<PrivacyScreen onDone={onDone} />);
  const t = textOf(tree);
  expect(t).toContain('your email is stored with our sign-in provider, Supabase');
  expect(t).toContain('Photos are never backed up.');
  expect(t).toContain('Backup is off until you turn it on. Assessments work the same either way.');
  expect(t).toContain('What Linaw can’t measure');
  expect(t).toContain('Linaw can’t wipe a lost phone.');
  ReactTestRenderer.act(() => pressable(tree, 'Got it').props.onPress());
  expect(onDone).toHaveBeenCalled();
});

test('settings: privacy is reachable with backup off', async () => {
  mockAuthState = { status: 'signedIn', account: { userId: 'privacy-user', email: 'ana@example.com', cloudPaused: false } };
  const onPrivacy = jest.fn();
  const tree = render(<SettingsScreen onPrivacy={onPrivacy} />);
  await ReactTestRenderer.act(async () => {});
  ReactTestRenderer.act(() => pressable(tree, 'Your data and privacy').props.onPress());
  expect(onPrivacy).toHaveBeenCalled();
  mockAuthState = { status: 'signedOut' };
});

test('settings: sign out and remove from this phone confirms with counts, removes, then signs out', async () => {
  mockAuthState = { status: 'signedIn', account: { userId: 'remove-user', email: 'ana@example.com', cloudPaused: false } };
  (authService.signOut as jest.Mock).mockClear();
  const { ActionSheetIOS } = require('react-native');
  const sheet = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions');
  // First the sign-out sheet (index 1: remove), then the confirmation (index 0: Remove from this phone).
  sheet
    .mockImplementationOnce((...args: unknown[]) => (args[1] as (i: number) => void)(1))
    .mockImplementationOnce((...args: unknown[]) => (args[1] as (i: number) => void)(0));
  const tree = render(<SettingsScreen />);
  await ReactTestRenderer.act(async () => {});
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Sign out').props.onPress();
  });
  const first = sheet.mock.calls[0][0] as { options: string[]; destructiveButtonIndex: number };
  expect(first.options).toEqual(['Sign out', 'Sign out and remove from this phone', 'Cancel']);
  expect(first.destructiveButtonIndex).toBe(1);
  const confirm = sheet.mock.calls[1][0] as { message: string };
  expect(confirm.message).toContain('42 surveys and their photos');
  expect(confirm.message).toContain('3 changes haven’t been backed up and will be lost.');
  expect(mockLocalData.removeLocalAccountData).toHaveBeenCalledWith('remove-user');
  expect(authService.signOut).toHaveBeenCalled();
  sheet.mockRestore();
  mockAuthState = { status: 'signedOut' };
});

test('settings: if removing local data fails, the user stays signed in and is told', async () => {
  mockAuthState = { status: 'signedIn', account: { userId: 'remove-fail', email: 'ana@example.com', cloudPaused: false } };
  (authService.signOut as jest.Mock).mockClear();
  mockLocalData.removeLocalAccountData.mockRejectedValueOnce(new Error('db'));
  const { ActionSheetIOS } = require('react-native');
  const sheet = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions');
  sheet
    .mockImplementationOnce((...args: unknown[]) => (args[1] as (i: number) => void)(1))
    .mockImplementationOnce((...args: unknown[]) => (args[1] as (i: number) => void)(0));
  const tree = render(<SettingsScreen />);
  await ReactTestRenderer.act(async () => {});
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Sign out').props.onPress();
  });
  expect(textOf(tree)).toContain('Couldn’t remove your data from this phone.');
  expect(authService.signOut).not.toHaveBeenCalled();
  sheet.mockRestore();
  mockAuthState = { status: 'signedOut' };
});

test('settings: delete account sends a request after confirming and shows it as requested, not done', async () => {
  mockAuthState = { status: 'signedIn', account: { userId: 'delete-user', email: 'ana@example.com', cloudPaused: false } };
  (authService.signOut as jest.Mock).mockClear();
  const { ActionSheetIOS } = require('react-native');
  const sheet = jest
    .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
    .mockImplementationOnce((...args: unknown[]) => (args[1] as (i: number) => void)(2))
    .mockImplementationOnce((...args: unknown[]) => (args[1] as (i: number) => void)(0));
  const tree = render(<SettingsScreen />);
  await ReactTestRenderer.act(async () => {});

  // Cancel sends nothing.
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Delete account').props.onPress();
  });
  const options = sheet.mock.calls[0][0] as { title: string; message: string; options: string[] };
  expect(options.title).toBe('Delete account?');
  expect(options.message).toContain('within 30 days');
  expect(options.message).toContain('Surveys on this phone stay here unless you remove them.');
  expect(options.options).toEqual(['Request deletion', 'Request deletion and remove from this phone', 'Cancel']);
  expect(mockDeletion.request).not.toHaveBeenCalled();

  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Delete account').props.onPress();
  });
  expect(mockDeletion.request).toHaveBeenCalledTimes(1);
  const t = textOf(tree);
  expect(t).toContain('Deletion requested');
  expect(t).toContain('We’ll email you when your account has been deleted.');
  expect(t).not.toContain('Account deleted');
  expect(mockLocalData.removeLocalAccountData).not.toHaveBeenCalledWith('delete-user');
  expect(authService.signOut).not.toHaveBeenCalled();
  sheet.mockRestore();
  mockAuthState = { status: 'signedOut' };
});

test('settings: a failed deletion request says nothing was sent and removes nothing', async () => {
  mockAuthState = { status: 'signedIn', account: { userId: 'delete-offline', email: 'ana@example.com', cloudPaused: false } };
  mockDeletion.request.mockResolvedValueOnce({ ok: false, error: 'network' } as never);
  const { ActionSheetIOS } = require('react-native');
  const sheet = jest
    .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
    .mockImplementationOnce((...args: unknown[]) => (args[1] as (i: number) => void)(1))
    .mockImplementationOnce((...args: unknown[]) => (args[1] as (i: number) => void)(0));
  const tree = render(<SettingsScreen />);
  await ReactTestRenderer.act(async () => {});
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Delete account').props.onPress();
  });
  expect(textOf(tree)).toContain('Couldn’t send your deletion request.');
  expect(textOf(tree)).toContain('Connect to the internet');
  expect(mockLocalData.removeLocalAccountData).not.toHaveBeenCalledWith('delete-offline');
  expect(textOf(tree)).toContain('Delete account');
  sheet.mockRestore();
  mockAuthState = { status: 'signedOut' };
});

test('settings: deletion is bound to the account the dialogs opened for', async () => {
  mockAuthState = { status: 'signedIn', account: { userId: 'switch-user', email: 'ana@example.com', cloudPaused: false } };
  (authService.signOut as jest.Mock).mockClear();
  mockDeletion.request.mockClear();
  const getGeneration = authService.getGeneration as jest.Mock;
  const { ActionSheetIOS } = require('react-native');
  const sheet = jest
    .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
    // "Request deletion and remove from this phone"…
    .mockImplementationOnce((...args: unknown[]) => (args[1] as (i: number) => void)(1))
    // …and while the second confirmation is open, another account signs in.
    .mockImplementationOnce((...args: unknown[]) => {
      mockAuthState = { status: 'signedIn', account: { userId: 'other-user', email: 'ben@example.com', cloudPaused: false } };
      getGeneration.mockReturnValue(2);
      (args[1] as (i: number) => void)(0);
    });
  const tree = render(<SettingsScreen />);
  await ReactTestRenderer.act(async () => {});
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Delete account').props.onPress();
  });
  // The request carries the confirmed owner and generation, so the service refuses a switch.
  expect(mockDeletion.request).toHaveBeenCalledWith('switch-user', 1);
  expect(mockLocalData.removeLocalAccountData).not.toHaveBeenCalledWith('switch-user');
  expect(mockLocalData.removeLocalAccountData).not.toHaveBeenCalledWith('other-user');
  expect(authService.signOut).not.toHaveBeenCalled();
  expect(textOf(tree)).toContain('Nothing was removed from this phone.');
  getGeneration.mockReturnValue(1);
  sheet.mockRestore();
  mockAuthState = { status: 'signedOut' };
});

test('settings: if backup settings can’t be removed, the user stays signed in and can try again', async () => {
  mockAuthState = { status: 'signedIn', account: { userId: 'forget-fail', email: 'ana@example.com', cloudPaused: false } };
  (authService.signOut as jest.Mock).mockClear();
  const { backupService } = require('../../services/backup');
  const forget = jest.spyOn(backupService, 'forget').mockResolvedValueOnce({ ok: false, error: 'storage' });
  const { ActionSheetIOS } = require('react-native');
  const sheet = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions');
  sheet
    .mockImplementationOnce((...args: unknown[]) => (args[1] as (i: number) => void)(1))
    .mockImplementationOnce((...args: unknown[]) => (args[1] as (i: number) => void)(0));
  const tree = render(<SettingsScreen />);
  await ReactTestRenderer.act(async () => {});
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Sign out').props.onPress();
  });
  expect(mockLocalData.removeLocalAccountData).toHaveBeenCalledWith('forget-fail');
  expect(textOf(tree)).toContain('Couldn’t finish removing your data from this phone.');
  expect(authService.signOut).not.toHaveBeenCalled();

  // Try again finishes the rest without asking again.
  await ReactTestRenderer.act(async () => {
    await pressable(tree, 'Try again').props.onPress();
  });
  expect(forget).toHaveBeenCalledTimes(2);
  expect(forget).toHaveBeenLastCalledWith('forget-fail');
  expect(authService.signOut).toHaveBeenCalledTimes(1);
  expect(sheet).toHaveBeenCalledTimes(2);
  forget.mockRestore();
  sheet.mockRestore();
  mockAuthState = { status: 'signedOut' };
});

test('settings: the haptics switch is on by default and remembers being turned off', async () => {
  const { secureStore } = require('../../services/auth/secureStore');
  const prefs = require('../../services/preferences/hapticsPreference');
  prefs.resetHapticsPreferenceForTests();
  const hapticsSwitch = (tree: ReactTestRenderer.ReactTestRenderer) =>
    switchIn(tree, 'Vibrate on taps and results');
  const tree = render(<SettingsScreen />);
  await ReactTestRenderer.act(async () => {});

  expect(hapticsSwitch(tree).props.value).toBe(true);
  expect(textOf(tree)).toContain('Everything they signal is also on screen.');

  await ReactTestRenderer.act(async () => {
    await hapticsSwitch(tree).props.onValueChange(false);
  });
  expect(hapticsSwitch(tree).props.value).toBe(false);
  expect(await secureStore.getItem(prefs.HAPTICS_PREFERENCE_KEY)).toBe('off');

  // The whole row flips it too, and says so to screen readers.
  expect(switchRow(tree, 'Vibrate on taps and results').props.accessibilityState).toMatchObject({ checked: false });
  await ReactTestRenderer.act(async () => {
    await switchRow(tree, 'Vibrate on taps and results').props.onPress();
  });
  expect(hapticsSwitch(tree).props.value).toBe(true);
  await ReactTestRenderer.act(async () => {
    await switchRow(tree, 'Vibrate on taps and results').props.onPress();
  });

  // Opening Settings again reads the stored choice.
  prefs.resetHapticsPreferenceForTests();
  const again = render(<SettingsScreen />);
  await ReactTestRenderer.act(async () => {});
  expect(hapticsSwitch(again).props.value).toBe(false);
  await prefs.saveHapticsPreference(true);
});

test('settings: Appearance offers Match phone, Light and Dark, and remembers the pick', async () => {
  const { secureStore } = require('../../services/auth/secureStore');
  const { APPEARANCE_PREFERENCE_KEY } = require('../../services/preferences/appearancePreference');
  const theme = require('../../theme');
  theme.resetAppearancePreferenceForTests();
  const radio = (tree: ReactTestRenderer.ReactTestRenderer, title: string) =>
    tree.root.findAll(
      n => n.props.accessibilityRole === 'radio' && n.props.accessibilityLabel === title && typeof n.type !== 'string',
    )[0];
  const tree = render(<SettingsScreen />);
  await ReactTestRenderer.act(async () => {});

  expect(textOf(tree)).toContain('Light reads best in bright sun');
  expect(radio(tree, 'Match phone').props.accessibilityState).toEqual({ checked: true });
  expect(radio(tree, 'Dark').props.accessibilityState).toEqual({ checked: false });

  await ReactTestRenderer.act(async () => {
    await radio(tree, 'Dark').props.onPress();
  });
  expect(theme.getAppearancePreference()).toBe('dark');
  expect(radio(tree, 'Dark').props.accessibilityState).toEqual({ checked: true });
  expect(radio(tree, 'Match phone').props.accessibilityState).toEqual({ checked: false });
  expect(await secureStore.getItem(APPEARANCE_PREFERENCE_KEY)).toBe('dark');

  await ReactTestRenderer.act(async () => {
    await radio(tree, 'Match phone').props.onPress();
  });
  expect(theme.getAppearancePreference()).toBe('system');
});
