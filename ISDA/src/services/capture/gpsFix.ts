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
/** After this long without a precise fix, Linaw says so (and keeps searching). */
export const GPS_SLOW_MS = 30_000;
/**
 * Silence after the watch said it can't get a location ("unavailable") for this
 * long: evidence it gave up (say Location was off when it began), so it is restarted.
 */
export const GPS_STALL_MS = 10_000;
/**
 * Silence with no such evidence is normal while waiting for a first fix (a raw GPS
 * cold start can take minutes), so only this much longer silence restarts the watch.
 */
export const GPS_SILENT_MS = 120_000;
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
  /** Looking for a precise fix. */
  | 'searching'
  /** The latest fix is precise and fresh. */
  | 'ready'
  /** The phone says it can't get a location right now (Location off, or no signal). Still watching. */
  | 'unavailable'
  /** Location permission was refused. The watch stops until access changes. */
  | 'denied';

export interface GpsState {
  status: GpsStatus;
  /** The latest valid fix, precise or not, so the UI can show the current ±m. */
  fix: GpsFix | null;
  /** When the current search started: what the chip counts its seconds from. */
  searchStartedAt: number;
  /** The latest fix was so coarse that Precise location is probably off. */
  approximate: boolean;
  /** When the native watch last said anything (a fix or an error), to spot a dead watch. */
  lastEventAt: number;
}

/**
 * Whether the native location watch should be running in this state. The search
 * never times out: stopping would restart the GPS cold, so only a refusal stops it.
 */
export const isSearching = (s: GpsState) => s.status !== 'denied';

/** No precise fix for GPS_SLOW_MS: time to suggest moving into the open. */
export const isSlow = (s: GpsState, now: number) =>
  s.status !== 'ready' && s.status !== 'denied' && now - s.searchStartedAt >= GPS_SLOW_MS;

/** The watch has most likely stopped while still looking: restart it. */
export function isStalled(s: GpsState, now: number): boolean {
  if (s.status === 'ready' || s.status === 'denied') return false;
  const silentFor = now - s.lastEventAt;
  return silentFor >= (s.status === 'unavailable' ? GPS_STALL_MS : GPS_SILENT_MS);
}

/** Start (or restart) a search. The last fix is kept for display only. */
export const startSearch = (now: number, previous?: GpsState): GpsState => ({
  status: 'searching',
  fix: previous?.fix ?? null,
  searchStartedAt: now,
  approximate: previous?.approximate ?? false,
  lastEventAt: now,
});

export function onFix(state: GpsState, fix: GpsFix, now: number): GpsState {
  if (state.status === 'denied') return state; // late delivery after a refusal: ignore
  const approximate = fix.accuracy >= GPS_APPROXIMATE_M;
  if (isUsable(fix, now)) return { ...state, status: 'ready', fix, approximate, lastEventAt: now };
  if (state.status === 'ready') {
    // Lost precision: a new search starts now.
    return { status: 'searching', fix, searchStartedAt: now, approximate, lastEventAt: now };
  }
  return { ...state, status: 'searching', fix, approximate, lastEventAt: now };
}

/** Called about once a second: expires a stale ready fix. */
export function onTick(state: GpsState, now: number): GpsState {
  if (state.status === 'ready' && state.fix && !isUsable(state.fix, now)) {
    return { ...state, status: 'searching', searchStartedAt: now };
  }
  return state;
}

/** Geolocation error codes, as in the W3C spec the library follows. */
export const GEO_ERROR = { PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as const;

export function onError(state: GpsState, code: number, now: number): GpsState {
  if (state.status === 'denied') return state;
  if (code === GEO_ERROR.PERMISSION_DENIED) return { ...state, status: 'denied', lastEventAt: now };
  // Not final: iOS reports a passing "location unknown" this way, and Android's
  // fused provider a moment without a fix. The next fix clears it.
  if (code === GEO_ERROR.POSITION_UNAVAILABLE) {
    return { ...state, status: state.status === 'ready' ? 'ready' : 'unavailable', lastEventAt: now };
  }
  return { ...state, lastEventAt: now };
}
