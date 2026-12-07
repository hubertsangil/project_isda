import { analyzeHandoffPhoto } from '../opticalProvider';
import type { CapturedPhotoHandoff } from '../assessmentFlow';

jest.mock('../../decodePhotoRegion', () => ({ decodePhotoRegion: jest.fn() }));

const CAPTURE: CapturedPhotoHandoff = {
  surveyId: '11111111-1111-4111-8111-111111111111',
  shutterAt: Date.parse('2026-12-07T08:30:00.000Z'),
  pendingPath: '/captures/pending/photo.jpg',
  photo: { width: 3264, height: 2448, orientation: 'right', isMirrored: false },
  geometry: { preview: { width: 390, height: 600 }, reticle: { x: 95, y: 200, width: 200, height: 200 } },
  previewStream: { width: 1600, height: 1200 },
  fix: { latitude: 14.6, longitude: 121.05, accuracy: 8.5, timestamp: Date.parse('2026-12-07T08:30:01.000Z') },
};

const ACCEPTED = {
  ok: true as const,
  fuClass: 9,
  hueAngle: 92.75,
  glareRatio: 0.01,
  darkRatio: 0,
  illumination: 'overcast' as const,
  opticsModelVersion: 'optics-wacodi-1' as const,
};

describe('analyzeHandoffPhoto', () => {
  it('analyses the reticle region with the oriented sizes and the chosen sky', async () => {
    const analyse = jest.fn(async () => ({
      optics: ACCEPTED,
      region: { x: 0, y: 0, width: 1, height: 1 },
      opticsModelVersion: 'optics-wacodi-1',
      decodeMs: 1,
      analysisMs: 1,
    }));
    await expect(analyzeHandoffPhoto(CAPTURE, 'overcast', analyse)).resolves.toEqual(ACCEPTED);
    expect(analyse).toHaveBeenCalledWith({
      path: CAPTURE.pendingPath,
      preview: CAPTURE.geometry.preview,
      orientedPhoto: { width: 2448, height: 3264 },
      previewStream: { width: 1200, height: 1600 },
      reticle: CAPTURE.geometry.reticle,
      illumination: 'overcast',
    });
  });

  it.each([
    ['no preview stream', { previewStream: null }],
    ['no reticle', { geometry: { ...CAPTURE.geometry, reticle: null } }],
    ['a mirrored photo', { photo: { ...CAPTURE.photo, isMirrored: true } }],
  ])('rejects %s as decode_failed without decoding', async (_label, change) => {
    const analyse = jest.fn();
    await expect(analyzeHandoffPhoto({ ...CAPTURE, ...change }, 'sunny', analyse)).resolves.toMatchObject({
      ok: false,
      reason: 'decode_failed',
    });
    expect(analyse).not.toHaveBeenCalled();
  });

  it('turns a decoder or mapping error into decode_failed', async () => {
    const analyse = jest.fn(async () => {
      throw new Error('The preview stream and photo must use the same aspect ratio');
    });
    await expect(analyzeHandoffPhoto(CAPTURE, 'sunny', analyse)).resolves.toMatchObject({
      ok: false,
      reason: 'decode_failed',
    });
  });
});
