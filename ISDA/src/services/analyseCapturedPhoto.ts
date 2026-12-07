import type { Orientation, Rect, Size } from './capture/captureMetadata';
import { decodeAndroidPhotoRegion } from './decodeAndroidPhotoRegion';
import { analyseRgba, OPTICS_MODEL_VERSION, type Illumination } from './opticalAnalysis';
import { reticleRegionForCover } from './reticleRegion';

export function captureSizes(photo: Size & { orientation: Orientation }, previewStream: Size) {
  const transpose = ({ width, height }: Size) => ({ width: height, height: width });
  const swapPhoto = photo.orientation === 'right' || photo.orientation === 'left';
  const orientedPhoto = swapPhoto ? transpose(photo) : { width: photo.width, height: photo.height };
  const sameAxes = (orientedPhoto.width > orientedPhoto.height) === (previewStream.width > previewStream.height);
  return { orientedPhoto, previewStream: sameAxes ? previewStream : transpose(previewStream) };
}

interface CapturedPhoto {
  path: string;
  preview: Size;
  previewStream: Size;
  orientedPhoto: Size;
  reticle: Rect;
  illumination: Illumination;
}

export async function analyseCapturedPhoto(
  { path, preview, previewStream, orientedPhoto, reticle, illumination }: CapturedPhoto,
  now: () => number = () => performance.now(),
) {
  const region = reticleRegionForCover(preview, previewStream, orientedPhoto, reticle);
  const started = now();
  const { width, height, pixels } = await decodeAndroidPhotoRegion(path, {
    imageWidth: orientedPhoto.width,
    imageHeight: orientedPhoto.height,
    ...region,
  });
  const decoded = now();
  const optics = analyseRgba(pixels, width, height, orientedPhoto.width, illumination);
  return {
    optics,
    region,
    opticsModelVersion: OPTICS_MODEL_VERSION,
    decodeMs: decoded - started,
    analysisMs: now() - decoded,
  };
}
