/**
 * Camera and precise-location permissions for capture (#90).
 *
 * Linaw explains why it needs each permission before the system asks, and
 * tells apart "can still ask" from "only Settings can change this". Still-photo
 * capture never asks for the microphone.
 */
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, PermissionsAndroid, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { VisionCamera } from 'react-native-vision-camera';
import { GEO_ERROR } from './gpsFix';

export type Access =
  /** Allowed. */
  | 'granted'
  /** Never asked: explain, then ask. */
  | 'undetermined'
  /** Refused, but the system will still ask again (Android). */
  | 'denied'
  /** Refused for good: only Settings can change it. */
  | 'blocked'
  /** Locked by Screen Time, a work profile or similar (iOS): the user may not be able to change it. */
  | 'restricted'
  /** Location only: allowed, but Approximate rather than Precise. Settings can change it. */
  | 'approximate';

/** iOS can't report location access without asking, so it stays unknown until the camera screen asks. */
export type LocationAccess = Access | 'unknown';

/** Whether asking again can still show the system prompt. */
export const canAsk = (a: LocationAccess) => a === 'undetermined' || a === 'denied' || a === 'unknown';

export const openSettings = () => Linking.openSettings();

/*
 * Android forgets nothing across requests, but `check()` can't tell "never asked"
 * from "denied" or "don't ask again". Remember the last answer for this session.
 * After a relaunch a blocked permission reads as 'undetermined' again; asking
 * then returns NEVER_ASK_AGAIN at once, without a prompt, and we show Settings.
 */
const androidAnswer: Partial<Record<'camera' | 'location', Access>> = {};

const R = PermissionsAndroid.RESULTS;
const P = PermissionsAndroid.PERMISSIONS;

/* ---------------------------------------------------------------- camera */

function cameraFromVisionCamera(): Access {
  switch (VisionCamera.cameraPermissionStatus) {
    case 'authorized':
      return 'granted';
    case 'not-determined':
      return 'undetermined';
    case 'restricted':
      return 'restricted';
    default:
      return 'blocked'; // iOS never shows the prompt twice
  }
}

export async function checkCameraAccess(): Promise<Access> {
  if (Platform.OS !== 'android') return cameraFromVisionCamera();
  if (await PermissionsAndroid.check(P.CAMERA)) return 'granted';
  return androidAnswer.camera ?? 'undetermined';
}

export async function requestCameraAccess(): Promise<Access> {
  if (Platform.OS !== 'android') {
    await VisionCamera.requestCameraPermission();
    return cameraFromVisionCamera();
  }
  const result = await PermissionsAndroid.request(P.CAMERA);
  const access: Access = result === R.GRANTED ? 'granted' : result === R.NEVER_ASK_AGAIN ? 'blocked' : 'denied';
  androidAnswer.camera = access;
  return access;
}

/* -------------------------------------------------------------- location */

export async function checkLocationAccess(): Promise<LocationAccess> {
  if (Platform.OS !== 'android') return 'unknown';
  if (await PermissionsAndroid.check(P.ACCESS_FINE_LOCATION)) return 'granted';
  if (await PermissionsAndroid.check(P.ACCESS_COARSE_LOCATION)) return 'approximate';
  return androidAnswer.location ?? 'undetermined';
}

/**
 * Asks for precise location while the app is in use. Android 12+ shows a
 * Precise / Approximate choice, so fine and coarse are requested together.
 */
export async function requestLocationAccess(): Promise<Access> {
  if (Platform.OS !== 'android') {
    return new Promise<Access>(resolve =>
      Geolocation.requestAuthorization(
        () => resolve('granted'),
        error => resolve(error?.code === GEO_ERROR.PERMISSION_DENIED ? 'blocked' : 'denied'),
      ),
    );
  }
  const results = await PermissionsAndroid.requestMultiple([P.ACCESS_FINE_LOCATION, P.ACCESS_COARSE_LOCATION]);
  const fine = results[P.ACCESS_FINE_LOCATION];
  const coarse = results[P.ACCESS_COARSE_LOCATION];
  const access: Access =
    fine === R.GRANTED
      ? 'granted'
      : coarse === R.GRANTED
      ? 'approximate'
      : fine === R.NEVER_ASK_AGAIN || coarse === R.NEVER_ASK_AGAIN
      ? 'blocked'
      : 'denied';
  androidAnswer.location = access;
  return access;
}

/* ------------------------------------------------------------------ hook */

/**
 * Camera access, re-read when the app returns from Settings.
 * `access` is null until the first check finishes.
 */
export function useCameraAccess() {
  const [access, setAccess] = useState<Access | null>(null);

  const refresh = useCallback(() => {
    checkCameraAccess().then(setAccess, () => setAccess('undetermined'));
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const request = useCallback(async () => {
    const next = await requestCameraAccess();
    setAccess(next);
    return next;
  }, []);

  return { access, request };
}

/** Test hook: forget remembered Android answers. */
export const __resetPermissionMemory = () => {
  delete androidAnswer.camera;
  delete androidAnswer.location;
};
