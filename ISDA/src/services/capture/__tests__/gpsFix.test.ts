import {
  GPS_CAPTURE_WINDOW_MS,
  GPS_FIX_MAX_AGE_MS,
  GPS_SLOW_MS,
  GPS_SILENT_MS,
  GPS_STALL_MS,
  captureWindowClosed,
  fixMatchesCapture,
  isSearching,
  isSlow,
  isStalled,
  isUsable,
  onError,
  onFix,
  onTick,
  readFix,
  startSearch,
  type GpsFix,
} from '../gpsFix';

const T0 = Date.UTC(2026, 11, 7, 2, 0, 0);
const pos = (latitude: number, longitude: number, accuracy: number, timestamp = T0) => ({
  coords: { latitude, longitude, accuracy },
  timestamp,
});
const fix = (accuracy: number, timestamp = T0): GpsFix => ({ latitude: 14.6, longitude: 121.0, accuracy, timestamp });

describe('readFix', () => {
  test('accepts a real fix', () => {
    expect(readFix(pos(14.6, 121.0, 8))).toEqual(fix(8));
  });

  test.each([
    ['NaN latitude', pos(NaN, 121, 8)],
    ['infinite accuracy', pos(14.6, 121, Infinity)],
    ['negative accuracy', pos(14.6, 121, -1)],
    ['latitude out of range', pos(91, 121, 8)],
    ['longitude out of range', pos(14.6, 181, 8)],
    ['the 0,0 fallback', pos(0, 0, 5)],
    ['no timestamp', pos(14.6, 121, 8, 0)],
  ])('rejects %s', (_name, p) => {
    expect(readFix(p)).toBeNull();
  });

  test('rejects a missing position', () => {
    expect(readFix(null)).toBeNull();
    expect(readFix({ timestamp: T0 } as never)).toBeNull();
  });
});

describe('usable and matched fixes', () => {
  test('needs ±20 m or better', () => {
    expect(isUsable(fix(20), T0)).toBe(true);
    expect(isUsable(fix(20.5), T0)).toBe(false);
  });

  test('expires a stale fix', () => {
    expect(isUsable(fix(5), T0 + GPS_FIX_MAX_AGE_MS)).toBe(true);
    expect(isUsable(fix(5), T0 + GPS_FIX_MAX_AGE_MS + 1)).toBe(false);
  });

  test('pins only fixes taken close to the shutter', () => {
    const shutter = T0;
    // A fix from just before the shutter still counts.
    expect(fixMatchesCapture(fix(5, shutter - 5_000), shutter, shutter)).toBe(true);
    // One from well before (an old cached fix) doesn't.
    expect(fixMatchesCapture(fix(5, shutter - GPS_FIX_MAX_AGE_MS - 1), shutter, shutter)).toBe(false);
    // A later fix counts inside the window, as long as it is fresh.
    const late = shutter + GPS_CAPTURE_WINDOW_MS;
    expect(fixMatchesCapture(fix(5, late), shutter, late)).toBe(true);
    expect(fixMatchesCapture(fix(5, late + 1), shutter, late + 1)).toBe(false);
    expect(captureWindowClosed(shutter, late + 1)).toBe(true);
  });
});

describe('search state', () => {
  test('a precise, fresh fix makes it ready', () => {
    const s = onFix(startSearch(T0), fix(12, T0 + 1000), T0 + 1000);
    expect(s.status).toBe('ready');
    expect(s.fix?.accuracy).toBe(12);
  });

  test('a coarse fix keeps searching but is shown', () => {
    const s = onFix(startSearch(T0), fix(45, T0 + 1000), T0 + 1000);
    expect(s.status).toBe('searching');
    expect(s.fix?.accuracy).toBe(45);
    expect(s.approximate).toBe(false);
    expect(onFix(s, fix(1500, T0 + 2000), T0 + 2000).approximate).toBe(true);
  });

  test('never times out: after 30 seconds it is only slow, and a late fix still lands', () => {
    let s = startSearch(T0);
    s = onTick(s, T0 + GPS_SLOW_MS + 60_000);
    expect(s.status).toBe('searching');
    expect(isSearching(s)).toBe(true);
    expect(isSlow(s, T0 + GPS_SLOW_MS - 1)).toBe(false);
    expect(isSlow(s, T0 + GPS_SLOW_MS)).toBe(true);
    const late = T0 + GPS_SLOW_MS + 61_000;
    s = onFix(s, fix(5, late), late);
    expect(s.status).toBe('ready');
    expect(isSlow(s, late)).toBe(false);
  });

  test('a ready fix that goes stale starts a new search, counted from then', () => {
    let s = onFix(startSearch(T0), fix(8, T0), T0);
    const later = T0 + GPS_FIX_MAX_AGE_MS + 1;
    s = onTick(s, later);
    expect(s.status).toBe('searching');
    expect(s.searchStartedAt).toBe(later);
    expect(isSlow(s, later + GPS_SLOW_MS - 1)).toBe(false);
  });

  test('errors: only a refusal stops the search', () => {
    const s = startSearch(T0);
    const denied = onError(s, 1, T0 + 1);
    expect(denied.status).toBe('denied');
    expect(isSearching(denied)).toBe(false);
    expect(onFix(denied, fix(5, T0 + 2), T0 + 2).status).toBe('denied');

    const unavailable = onError(s, 2, T0 + 1);
    expect(unavailable.status).toBe('unavailable');
    expect(isSearching(unavailable)).toBe(true);
    // iOS "location unknown" or a fused-provider gap: the next fix clears it.
    expect(onFix(unavailable, fix(45, T0 + 2), T0 + 2).status).toBe('searching');
    expect(onFix(unavailable, fix(8, T0 + 2), T0 + 2).status).toBe('ready');
    // A gap while ready keeps the precise fix.
    expect(onError(onFix(s, fix(8, T0), T0), 2, T0 + 1).status).toBe('ready');

    expect(onError(s, 3, T0 + 1).status).toBe('searching');
  });

  test('a first fix gets time: plain silence only restarts the watch after two minutes', () => {
    const s = startSearch(T0);
    // A raw-GPS cold start is often silent for well over 10 s.
    expect(isStalled(s, T0 + 60_000)).toBe(false);
    expect(isStalled(s, T0 + GPS_SILENT_MS - 1)).toBe(false);
    expect(isStalled(s, T0 + GPS_SILENT_MS)).toBe(true);
    // A coarse fix is a sign of life and resets the clock.
    const heard = onFix(s, fix(45, T0 + 9_000), T0 + 9_000);
    expect(heard.lastEventAt).toBe(T0 + 9_000);
    expect(isStalled(heard, T0 + GPS_SILENT_MS)).toBe(false);
  });

  test('silence after "unavailable" is evidence the watch gave up: restart after 10 s', () => {
    const s = onError(startSearch(T0), 2, T0 + 5_000);
    expect(s.lastEventAt).toBe(T0 + 5_000);
    expect(isStalled(s, T0 + 5_000 + GPS_STALL_MS - 1)).toBe(false);
    expect(isStalled(s, T0 + 5_000 + GPS_STALL_MS)).toBe(true);
    // Ready and refused searches are never restarted.
    expect(isStalled(onFix(s, fix(8, T0 + 9_000), T0 + 9_000), T0 + GPS_SILENT_MS * 2)).toBe(false);
    expect(isStalled(onError(s, 1, T0 + 6_000), T0 + GPS_SILENT_MS * 2)).toBe(false);
  });
});
