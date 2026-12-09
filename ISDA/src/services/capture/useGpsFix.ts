/**
 * Live GPS search for the capture screen (#90).
 *
 * Asks for location in context (the camera is on screen and the GPS chip says
 * why), then watches with high accuracy for as long as the screen wants a fix.
 * The search never times out: stopping restarts the GPS cold, which is what kept
 * people stuck. Only a refusal stops it. A watch that has evidently stopped (silent
 * after saying it can't get a location, or silent for minutes) is restarted.
 * There is no fallback position: until a precise, fresh fix arrives, there is no
 * location.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import {
  GEO_ERROR,
  isSearching,
  isSlow,
  isStalled,
  onError,
  onFix,
  onTick,
  readFix,
  startSearch,
  type GpsState,
  type RawPosition,
} from './gpsFix';
import { canAsk, requestLocationAccess, type Access, type LocationAccess } from './permissions';

const TICK_MS = 1000;

// permissions.ts does the asking. On Android, the fused provider gives a coarse
// fix within seconds and sharpens it (live ±m); plain GPS gave nothing until a
// satellite lock. Phones without Play services fall back to plain GPS by themselves.
Geolocation.setRNConfiguration({
  skipPermissionRequests: true,
  authorizationLevel: 'whenInUse',
  locationProvider: 'playServices',
  enableBackgroundLocationUpdates: false,
});

/** The fused provider's "no fix right now" event (library 3.4.0, pinned by the postinstall patch). */
const isFusedAvailabilityGap = (error: { code?: number; message?: string } | undefined) =>
  Platform.OS === 'android' &&
  error?.code === GEO_ERROR.POSITION_UNAVAILABLE &&
  error?.message === 'Location not available (FusedLocationProvider).';

const WATCH_OPTIONS = {
  enableHighAccuracy: true,
  // distanceFilter 0: a phone held still must keep getting fresh fixes.
  distanceFilter: 0,
  interval: 1000,
  fastestInterval: 500,
  maximumAge: 0,
};

export function useGpsFix(enabled: boolean) {
  const [access, setAccess] = useState<LocationAccess>('unknown');
  const [state, setState] = useState<GpsState>(() => startSearch(Date.now()));
  const [attempt, setAttempt] = useState(0);
  /** No precise fix for a while: GpsState only changes on events, so the clock lives here. */
  const [slow, setSlow] = useState(false);
  const stopRef = useRef<() => void>(() => {});
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let watchId: number | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;

    const clear = () => {
      if (watchId !== null) Geolocation.clearWatch(watchId);
      watchId = null;
    };
    const watch = () => {
      clear();
      watchId = Geolocation.watchPosition(
        (p: RawPosition) => {
          const fix = readFix(p);
          if (fix) setState(s => onFix(s, fix, Date.now()));
        },
        error => {
          // Android's fused provider reports availability changes while the same request
          // stays active: a sign of life, not a failure (PR #119).
          const code = isFusedAvailabilityGap(error) ? GEO_ERROR.TIMEOUT : error?.code ?? 0;
          setState(s => onError(s, code, Date.now()));
        },
        WATCH_OPTIONS,
      );
    };
    const stop = () => {
      clear();
      if (timer !== null) clearInterval(timer);
      timer = null;
    };
    stopRef.current = stop;

    setState(prev => startSearch(Date.now(), prev));
    setSlow(false);

    requestLocationAccess()
      .catch((): Access => 'denied')
      .then(next => {
        if (cancelled) return;
        setAccess(next);
        if (next !== 'granted' && next !== 'approximate') {
          setState(s => ({ ...s, status: 'denied' }));
          return;
        }
        watch();
        timer = setInterval(() => {
          const now = Date.now();
          // A watch that has evidently stopped (say Location was off when it began) is
          // restarted; one still waiting quietly for a first fix is left alone.
          if (isStalled(stateRef.current, now)) {
            setState(s => ({ ...s, lastEventAt: now }));
            watch();
          }
          setState(s => onTick(s, now));
          setSlow(isSlow(stateRef.current, now));
        }, TICK_MS);
      });

    return () => {
      cancelled = true;
      stop();
    };
  }, [enabled, attempt]);

  // Refused: stop the watch and the timer now.
  const searching = isSearching(state);
  useEffect(() => {
    if (!searching) stopRef.current();
  }, [searching]);

  // Back from Settings (or with Location turned on): try again on its own. Not after
  // a plain Deny on Android: the dialog itself sends the app through the background,
  // so that would ask again at once. "Allow location" asks instead.
  const status = state.status;
  const settingsOnly = !canAsk(access) && access !== 'granted';
  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', appState => {
      if (appState !== 'active') return;
      // settingsOnly: blocked, restricted or approximate, which only Settings changes.
      if (settingsOnly || status === 'unavailable') setAttempt(a => a + 1);
    });
    return () => sub.remove();
  }, [enabled, status, settingsOnly]);

  /** Keep trying: restarts the search (and asks again if the system still allows it). */
  const retry = useCallback(() => setAttempt(a => a + 1), []);

  return { state, access, retry, slow: slow && state.status !== 'ready' && state.status !== 'denied' };
}
