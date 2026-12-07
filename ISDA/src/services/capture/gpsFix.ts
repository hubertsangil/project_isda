/**
 * GPS fix rules for a survey (#90). Pure functions, so the timing rules are
 * testable without a device.
 *
 * A fix can be saved with a photo only when it is:
 * - real: finite coordinates in range, never the invented 0,0 fallback;
 * - precise: finite, non-negative accuracy of 20 m or better;
 * - fresh: taken within GPS_FIX_MAX_AGE_MS of now;
 * - matched: taken close to the shutter press (fixMatchesCapture).
 */

/** Accuracy needed before a survey can be saved (PRD). */
export const GPS_ACCURACY_REQUIRED_M = 20;
/** How long one search for a precise fix runs before Linaw stops and offers Keep trying. */
export const GPS_TIMEOUT_MS = 30_000;
/** A fix older than this no longer says where the phone is now. */
export const GPS_FIX_MAX_AGE_MS = 15_000;
/** A photo takes its location only from a fix up to this long after the shutter. */
export const GPS_CAPTURE_WINDOW_MS = 60_000;
/** Accuracy this coarse almost always means Approximate (not Precise) location is on. */
export const GPS_APPROXIMATE_M = 1_000;

export interface GpsFix {
  latitude: number;
  longitude: number;
  /** Horizontal accuracy in metres (68% radius). */
  accuracy: number;
  /** When the fix was taken, epoch milliseconds. */
  timestamp: number;
}

/** The shape @react-native-community/geolocation hands to its callbacks. */
export interface RawPosition {
  coords: { latitude: number; longitude: number; accuracy: number };
  timestamp: number;
}

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** A valid fix, or null. Nothing here invents or repairs a value. */
export function readFix(p: RawPosition | null | undefined): GpsFix | null {
  if (!p || !p.coords) return null;
  const { latitude, longitude, accuracy } = p.coords;
  const { timestamp } = p;
  if (!finite(latitude) || !finite(longitude) || !finite(accuracy) || !finite(timestamp)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  if (accuracy < 0 || timestamp <= 0) return null;
  // 0,0 is in the Gulf of Guinea: it only ever appears as a missing-value fallback.
  if (latitude === 0 && longitude === 0) return null;
  return { latitude, longitude, accuracy, timestamp };
}

export const isPrecise = (fix: GpsFix) => fix.accuracy <= GPS_ACCURACY_REQUIRED_M;

/** Allows the same small skew either way: device and GPS clocks can disagree slightly. */
export const isFresh = (fix: GpsFix, now: number) => Math.abs(now - fix.timestamp) <= GPS_FIX_MAX_AGE_MS;

/** Precise and fresh: good enough to save right now. */
export const isUsable = (fix: GpsFix, now: number) => isPrecise(fix) && isFresh(fix, now);

/**
 * Whether this fix may be stored with a photo taken at `shutterAt`.
 * The fix must be usable now and taken no earlier than GPS_FIX_MAX_AGE_MS
 * before the shutter and no later than GPS_CAPTURE_WINDOW_MS after it.
 */
export function fixMatchesCapture(fix: GpsFix, shutterAt: number, now: number): boolean {
  return (
    isUsable(fix, now) &&
    fix.timestamp >= shutterAt - GPS_FIX_MAX_AGE_MS &&
    fix.timestamp <= shutterAt + GPS_CAPTURE_WINDOW_MS
  );
}

/** True once no later fix can be matched to a photo taken at `shutterAt`. */
export const captureWindowClosed = (shutterAt: number, now: number) => now - shutterAt > GPS_CAPTURE_WINDOW_MS;

/* ------------------------------------------------------------ search state */

export type GpsStatus =
  /** Looking for a precise fix; the timeout is running. */
  | 'searching'
  /** The latest fix is precise and fresh. */
  | 'ready'
  /** No precise fix within GPS_TIMEOUT_MS. Location work has stopped until Keep trying. */
  | 'timedOut'
  /** The phone reported location as unavailable (for example Location is off). Stopped. */
  | 'unavailable'
  /** Location permission was refused. Stopped. */
  | 'denied';

export interface GpsState {
  status: GpsStatus;
  /** The latest valid fix, precise or not, so the UI can show the current ±m. */
  fix: GpsFix | null;
  /** When the current search (and its timeout) started. */
  searchStartedAt: number;
  /** The latest fix was so coarse that Precise location is probably off. */
  approximate: boolean;
}

/** Whether the native location watch should be running in this state. */
export const isSearching = (s: GpsState) => s.status === 'searching' || s.status === 'ready';

/** Start (or restart, for Keep trying) a search. The last fix is kept for display only. */
export const startSearch = (now: number, previous?: GpsState): GpsState => ({
  status: 'searching',
  fix: previous?.fix ?? null,
  searchStartedAt: now,
  approximate: previous?.approximate ?? false,
});

export function onFix(state: GpsState, fix: GpsFix, now: number): GpsState {
  if (!isSearching(state)) return state; // late delivery after a stop: ignore
  const approximate = fix.accuracy >= GPS_APPROXIMATE_M;
  if (isUsable(fix, now)) return { ...state, status: 'ready', fix, approximate };
  if (state.status === 'ready') {
    // Lost precision: a new search, with a new timeout, starts now.
    return { status: 'searching', fix, searchStartedAt: now, approximate };
  }
  return { ...state, fix, approximate };
}

/** Called about once a second: expires a stale ready fix and enforces the timeout. */
export function onTick(state: GpsState, now: number): GpsState {
  if (state.status === 'ready' && state.fix && !isUsable(state.fix, now)) {
    return { ...state, status: 'searching', searchStartedAt: now };
  }
  if (state.status === 'searching' && now - state.searchStartedAt >= GPS_TIMEOUT_MS) {
    return { ...state, status: 'timedOut' };
  }
  return state;
}

/** Geolocation error codes, as in the W3C spec the library follows. */
export const GEO_ERROR = { PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as const;

export function onError(state: GpsState, code: number): GpsState {
  if (!isSearching(state)) return state;
  if (code === GEO_ERROR.PERMISSION_DENIED) return { ...state, status: 'denied' };
  if (code === GEO_ERROR.POSITION_UNAVAILABLE) return { ...state, status: 'unavailable' };
  // A native per-request timeout isn't final: our own GPS_TIMEOUT_MS decides.
  return state;
}
