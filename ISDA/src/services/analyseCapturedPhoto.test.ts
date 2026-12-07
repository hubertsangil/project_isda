import { analyseCapturedPhoto, captureSizes } from './analyseCapturedPhoto';
import { decodeAndroidPhotoRegion } from './decodeAndroidPhotoRegion';

jest.mock('./decodeAndroidPhotoRegion', () => ({ decodeAndroidPhotoRegion: jest.fn() }));
const decode = jest.mocked(decodeAndroidPhotoRegion);

const capture = {
  path: '/capture.jpg',
  preview: { width: 200, height: 200 },
  previewStream: { width: 400, height: 300 },
  orientedPhoto: { width: 400, height: 300 },
  reticle: { x: 50, y: 50, width: 100, height: 100 },
  illumination: 'sunny' as const,
};

test('decodes the mapped crop and reports analysis and decode timing separately', async () => {
  decode.mockResolvedValueOnce({ width: 150, height: 150, pixels: new Uint8Array(150 * 150 * 4) });
  const now = jest.fn().mockReturnValueOnce(10).mockReturnValueOnce(40).mockReturnValueOnce(55);
  const result = await analyseCapturedPhoto(capture, now);
  expect(decode).toHaveBeenCalledWith(capture.path, {
    imageWidth: 400, imageHeight: 300, x: 125, y: 75, width: 150, height: 150,
  });
  expect(result).toMatchObject({
    optics: { ok: false, reason: 'dark' },
    decodeMs: 30, analysisMs: 15,
  });
});

test('rejects mismatched preview and photo aspect ratios before decoding', async () => {
  decode.mockClear();
  await expect(analyseCapturedPhoto({ ...capture, previewStream: { width: 400, height: 225 } }))
    .rejects.toThrow('same aspect ratio');
  expect(decode).not.toHaveBeenCalled();
});


test.each([
  { width: 2448, height: 3264, orientation: 'up' },
  { width: 3264, height: 2448, orientation: 'right' },
] as const)('aligns the sensor preview with a portrait JPEG %j', photo => {
  expect(captureSizes(photo, { width: 1600, height: 1200 })).toEqual({
    orientedPhoto: { width: 2448, height: 3264 },
    previewStream: { width: 1200, height: 1600 },
  });
});
