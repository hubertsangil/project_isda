import { PermissionsAndroid, Platform } from 'react-native';

let mockCameraStatus = 'not-determined';
jest.mock('react-native-vision-camera', () => ({
  VisionCamera: {
    get cameraPermissionStatus() {
      return mockCameraStatus;
    },
    requestCameraPermission: jest.fn(async () => {
      mockCameraStatus = 'denied';
      return false;
    }),
  },
}));
const mockRequestAuthorization = jest.fn();
jest.mock('@react-native-community/geolocation', () => ({
  requestAuthorization: (ok: () => void, fail: (e: { code: number }) => void) => mockRequestAuthorization(ok, fail),
}));

import {
  __resetPermissionMemory,
  canAsk,
  checkCameraAccess,
  checkLocationAccess,
  requestCameraAccess,
  requestLocationAccess,
} from '../permissions';

const { GRANTED, DENIED, NEVER_ASK_AGAIN } = PermissionsAndroid.RESULTS;
const { CAMERA, ACCESS_FINE_LOCATION: FINE, ACCESS_COARSE_LOCATION: COARSE } = PermissionsAndroid.PERMISSIONS;
const setOS = (os: 'ios' | 'android') => Object.defineProperty(Platform, 'OS', { get: () => os, configurable: true });

afterEach(() => {
  __resetPermissionMemory();
  jest.restoreAllMocks();
});

describe('iOS', () => {
  beforeEach(() => setOS('ios'));

  test.each([
    ['not-determined', 'undetermined'],
    ['authorized', 'granted'],
    ['denied', 'blocked'],
    ['restricted', 'restricted'],
  ])('camera %s reads as %s', async (status, access) => {
    mockCameraStatus = status;
    expect(await checkCameraAccess()).toBe(access);
  });

  test('a refused camera prompt sends the user to Settings', async () => {
    mockCameraStatus = 'not-determined';
    const access = await requestCameraAccess();
    expect(access).toBe('blocked');
    expect(canAsk(access)).toBe(false);
  });

  test('location: unknown until asked; a refusal is final', async () => {
    expect(await checkLocationAccess()).toBe('unknown');
    mockRequestAuthorization.mockImplementationOnce((_ok, fail) => fail({ code: 1 }));
    expect(await requestLocationAccess()).toBe('blocked');
    mockRequestAuthorization.mockImplementationOnce(ok => ok());
    expect(await requestLocationAccess()).toBe('granted');
  });
});

describe('Android', () => {
  beforeEach(() => setOS('android'));

  test('camera: denied can ask again; never ask again needs Settings', async () => {
    jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
    expect(await checkCameraAccess()).toBe('undetermined');

    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValueOnce(DENIED);
    expect(await requestCameraAccess()).toBe('denied');
    expect(await checkCameraAccess()).toBe('denied');

    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValueOnce(NEVER_ASK_AGAIN);
    expect(await requestCameraAccess()).toBe('blocked');
    expect(await checkCameraAccess()).toBe('blocked');
    expect(PermissionsAndroid.request).toHaveBeenCalledWith(CAMERA);
  });

  test.each([
    [GRANTED, GRANTED, 'granted'],
    [DENIED, GRANTED, 'approximate'],
    [NEVER_ASK_AGAIN, NEVER_ASK_AGAIN, 'blocked'],
    [DENIED, DENIED, 'denied'],
  ])('location fine=%s coarse=%s is %s', async (fine, coarse, access) => {
    jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValueOnce({ [FINE]: fine, [COARSE]: coarse } as never);
    expect(await requestLocationAccess()).toBe(access);
  });

  test('approximate location is told apart from precise', async () => {
    jest.spyOn(PermissionsAndroid, 'check').mockImplementation(async p => p === COARSE);
    expect(await checkLocationAccess()).toBe('approximate');
  });

  test('never asks for the microphone', async () => {
    const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(GRANTED);
    const multiple = jest
      .spyOn(PermissionsAndroid, 'requestMultiple')
      .mockResolvedValue({ [FINE]: GRANTED, [COARSE]: GRANTED } as never);
    await requestCameraAccess();
    await requestLocationAccess();
    const asked = [...request.mock.calls.map(c => c[0]), ...multiple.mock.calls.flatMap(c => c[0])];
    expect(asked).not.toContain(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  });
});
