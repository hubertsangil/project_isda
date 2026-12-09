import React from 'react';
import { Platform } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import Geolocation from '@react-native-community/geolocation';
import { GEO_ERROR } from '../gpsFix';
import { useGpsFix } from '../useGpsFix';

jest.mock('@react-native-community/geolocation', () => ({
  setRNConfiguration: jest.fn(),
  watchPosition: jest.fn(() => 1),
  clearWatch: jest.fn(),
}));

jest.mock('../permissions', () => ({
  canAsk: (a: string) => a === 'undetermined' || a === 'denied' || a === 'unknown',
  requestLocationAccess: jest.fn(async () => 'granted'),
}));

test('Android keeps watching through temporary fused location unavailability', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  let tree: ReactTestRenderer.ReactTestRenderer | undefined;
  let status: ReturnType<typeof useGpsFix>['state']['status'] | undefined;

  function Probe() {
    status = useGpsFix(true).state.status;
    return null;
  }

  try {
    await act(async () => {
      tree = ReactTestRenderer.create(<Probe />);
    });
    const [[onPosition, onProviderError]] = jest.mocked(Geolocation.watchPosition).mock.calls;
    act(() => {
      onProviderError?.({
        ...GEO_ERROR,
        code: GEO_ERROR.POSITION_UNAVAILABLE,
        message: 'Location not available (FusedLocationProvider).',
      });
    });
    expect(status).toBe('searching');
    expect(Geolocation.clearWatch).not.toHaveBeenCalled();
    expect(Geolocation.setRNConfiguration).toHaveBeenCalledWith(
      expect.objectContaining({ locationProvider: 'playServices', skipPermissionRequests: true }),
    );

    act(() => {
      onPosition({
        coords: { latitude: 14.6, longitude: 121, accuracy: 8, altitude: null, altitudeAccuracy: null, heading: null, speed: null },
        timestamp: Date.now(),
      });
    });
    expect(status).toBe('ready');
  } finally {
    act(() => tree?.unmount());
    jest.restoreAllMocks();
  }
});
