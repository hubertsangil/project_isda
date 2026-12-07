import { NativeModules, Platform } from 'react-native';
import { decodeAndroidPhotoRegion } from './decodeAndroidPhotoRegion';

const ORIGINAL_OS = Platform.OS;
const ORIGINAL_DECODER = NativeModules.AssessmentPhotoDecoder;

afterEach(() => {
  Object.defineProperty(Platform, 'OS', { value: ORIGINAL_OS, configurable: true });
  NativeModules.AssessmentPhotoDecoder = ORIGINAL_DECODER;
});

const REGION = {
  imageWidth: 100,
  imageHeight: 100,
  x: 10,
  y: 10,
  width: 2,
  height: 1,
};

// 2 RGBA pixels: [10, 20, 30, 255, 40, 50, 60, 255]
const TWO_PIXELS_B64 = Buffer.from([10, 20, 30, 255, 40, 50, 60, 255]).toString('base64');

describe('decodeAndroidPhotoRegion (Android + iOS)', () => {
  it.each(['android', 'ios'] as const)('decodes base64 RGBA pixels on %s', async os => {
    Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
    const decodeRegion = jest.fn(async () => ({
      width: 2,
      height: 1,
      rgbaBase64: TWO_PIXELS_B64,
    }));
    NativeModules.AssessmentPhotoDecoder = { decodeRegion };

    const result = await decodeAndroidPhotoRegion('/captures/pending/p.jpg', REGION);
    expect(decodeRegion).toHaveBeenCalledWith('/captures/pending/p.jpg', REGION);
    expect(result.width).toBe(2);
    expect(result.height).toBe(1);
    expect(Array.from(result.pixels)).toEqual([10, 20, 30, 255, 40, 50, 60, 255]);
  });

  it('rejects when native decoder module is unavailable', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    NativeModules.AssessmentPhotoDecoder = undefined;

    await expect(decodeAndroidPhotoRegion('/captures/pending/p.jpg', REGION)).rejects.toThrow(
      'Photo decoding is unavailable on this build',
    );
  });

  it('rejects when decoded dimensions do not match requested region', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    NativeModules.AssessmentPhotoDecoder = {
      decodeRegion: jest.fn(async () => ({ width: 1, height: 1, rgbaBase64: TWO_PIXELS_B64 })),
    };

    await expect(decodeAndroidPhotoRegion('/captures/pending/p.jpg', REGION)).rejects.toThrow(
      'Decoded photo region has unexpected dimensions',
    );
  });
});
