import { buildCaptureMetadata } from '../captureMetadata';

const base = {
  surveyId: 'survey-1',
  shutterAt: Date.UTC(2026, 11, 7, 2, 30, 15, 250),
  photo: { width: 4032, height: 3024, orientation: 'right' as const, isMirrored: false },
  geometry: { preview: { width: 390, height: 844 }, reticle: { x: 75, y: 302, width: 240, height: 240 } },
  fix: { latitude: 14.6, longitude: 121.0, accuracy: 9, timestamp: Date.UTC(2026, 11, 7, 2, 30, 12) },
};

test('keeps shutter time in UTC, orientation and preview geometry', () => {
  const m = buildCaptureMetadata(base);
  expect(m.capturedAt).toBe('2026-12-07T02:30:15.250Z');
  expect(m.photo).toEqual({ width: 4032, height: 3024, orientation: 'right', isMirrored: false });
  expect(m.preview).toEqual({
    width: 390,
    height: 844,
    resizeMode: 'cover',
    reticle: { x: 75, y: 302, width: 240, height: 240 },
  });
  expect(m.location).toEqual({ latitude: 14.6, longitude: 121.0, accuracyM: 9, fixAt: '2026-12-07T02:30:12.000Z' });
});

test('drops a reticle frame that was never laid out', () => {
  const m = buildCaptureMetadata({
    ...base,
    geometry: { ...base.geometry, reticle: { x: 0, y: 0, width: 0, height: 0 } },
  });
  expect(m.preview.reticle).toBeNull();
});

test('refuses missing sizes or times instead of guessing', () => {
  expect(() => buildCaptureMetadata({ ...base, photo: { ...base.photo, width: 0 } })).toThrow('photo size');
  expect(() => buildCaptureMetadata({ ...base, geometry: { preview: { width: 0, height: 0 }, reticle: null } })).toThrow(
    'preview size',
  );
  expect(() => buildCaptureMetadata({ ...base, shutterAt: NaN })).toThrow('shutter time');
});
