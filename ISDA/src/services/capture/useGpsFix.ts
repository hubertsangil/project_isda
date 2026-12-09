/**
 * Live GPS search for the capture screen (#90).
 *
 * Asks for location in context (the camera is on screen and the GPS chip says
 * why), watches with high accuracy, and stops all location work when the
 * search times out, fails, or the screen unmounts. There is no fallback
 * position: until a precise, fresh fix arrives, there is no location.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import {
  GEO_ERROR,
  isSearching,
  onError,
  onFix,
  onTick,
  readFix,
  startSearch,
  type GpsState,
  type RawPosition,
} from './gpsFix';
import { requestLocationAccess, type Access, type LocationAccess } from './permissions';

const TICK_MS = 1000;

export function useGpsFix(enabled: boolean) {
  const [access, setAccess] = useState<LocationAccess>('unknown');
  const [state, setState] = useState<GpsState>(() => startSearch(Date.now()));
  const [attempt, setAttempt] = useState(0);
  const stopRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let watchId: number | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;

    const stop = () => {
      if (watchId !== null) Geolocation.clearWatch(watchId);
      watchId = null;
      if (timer !== null) clearInterval(timer);
      timer = null;
    };
    stopRef.current = stop;

    setState(prev => startSearch(Date.now(), prev));

    requestLocationAccess()
      .catch((): Access => 'denied')
      .then(next => {
        if (cancelled) return;
        setAccess(next);
        if (next !== 'granted' && next !== 'approximate') {
          setState(s => ({ ...s, status: 'denied' }));
          return;
        }
        if (Platform.OS === 'android') {
          Geolocation.setRNConfiguration({
            locationProvider: 'playServices',
            skipPermissionRequests: true,
          });
        }
        watchId = Geolocation.watchPosition(
          (p: RawPosition) => {
            const fix = readFix(p);
            if (fix) setState(s => onFix(s, fix, Date.now()));
          },
          error => {
            if (
              Platform.OS === 'android' &&
              error.code === GEO_ERROR.POSITION_UNAVAILABLE &&
              error.message === 'Location not available (FusedLocationProvider).'
            ) {
              // Fused availability can change while the same request is active.
              return;
            }
            setState(s => onError(s, error?.code ?? 0));
          },
          // distanceFilter 0: a phone held still must keep getting fresh fixes.
          { enableHighAccuracy: true, distanceFilter: 0, interval: 1000, fastestInterval: 500, maximumAge: 0 },
        );
        timer = setInterval(() => setState(s => onTick(s, Date.now())), TICK_MS);
      });

    return () => {
      cancelled = true;
      stop();
    };
  }, [enabled, attempt]);

  // Timed out, unavailable or denied: stop the watch and the timer now.
  const searching = isSearching(state);
  useEffect(() => {
    if (!searching) stopRef.current();
  }, [searching]);

  // Back from Settings after a refusal: try again on its own.
  const status = state.status;
  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', appState => {
      if (appState === 'active' && (status === 'denied' || status === 'unavailable')) setAttempt(a => a + 1);
    });
    return () => sub.remove();
  }, [enabled, status]);

  /** Keep trying: restarts the search with a new timeout (and asks again if the system still allows it). */
  const retry = useCallback(() => setAttempt(a => a + 1), []);

  return { state, access, retry };
}
