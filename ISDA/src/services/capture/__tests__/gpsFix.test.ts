import {
  GPS_CAPTURE_WINDOW_MS,
  GPS_FIX_MAX_AGE_MS,
  GPS_TIMEOUT_MS,
  captureWindowClosed,
  fixMatchesCapture,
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

  test('times out after 30 seconds without a precise fix', () => {
    let s = startSearch(T0);
    s = onTick(s, T0 + GPS_TIMEOUT_MS - 1);
    expect(s.status).toBe('searching');
    s = onTick(s, T0 + GPS_TIMEOUT_MS);
    expect(s.status).toBe('timedOut');
    // After it stops, a late fix doesn't revive it: only Keep trying does.
    expect(onFix(s, fix(5, T0 + GPS_TIMEOUT_MS), T0 + GPS_TIMEOUT_MS).status).toBe('timedOut');
    const retried = startSearch(T0 + 40_000, s);
    expect(retried.status).toBe('searching');
    expect(retried.searchStartedAt).toBe(T0 + 40_000);
  });

  test('a ready fix that goes stale starts a new search with a new timeout', () => {
    let s = onFix(startSearch(T0), fix(8, T0), T0);
    const later = T0 + GPS_FIX_MAX_AGE_MS + 1;
    s = onTick(s, later);
    expect(s.status).toBe('searching');
    expect(s.searchStartedAt).toBe(later);
    expect(onTick(s, later + GPS_TIMEOUT_MS - 1).status).toBe('searching');
  });

  test('errors: denied and unavailable stop, a native timeout does not', () => {
    const s = startSearch(T0);
    expect(onError(s, 1).status).toBe('denied');
    expect(onError(s, 2).status).toBe('unavailable');
    expect(onError(s, 3).status).toBe('searching');
  });
});
