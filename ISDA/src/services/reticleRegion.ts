import type { Rect, Size } from './capture/captureMetadata';

const layoutTolerance = 0.001;

/** Map a cover preview into the orientation-corrected photo. Both streams must have the same aspect ratio. */
export function reticleRegionForCover(preview: Size, previewStream: Size, photo: Size, reticle: Rect): Rect {
  'worklet';
  if (
    ![preview.width, preview.height, previewStream.width, previewStream.height,
      photo.width, photo.height, reticle.width, reticle.height]
      .every(value => Number.isFinite(value) && value > 0) ||
    !Number.isFinite(reticle.x) || !Number.isFinite(reticle.y) ||
    reticle.x < -layoutTolerance || reticle.y < -layoutTolerance ||
    reticle.x + reticle.width > preview.width + layoutTolerance ||
    reticle.y + reticle.height > preview.height + layoutTolerance
  ) {
    throw new Error('The reticle must be inside the camera preview');
  }
  if (previewStream.width * photo.height !== previewStream.height * photo.width) {
    throw new Error('The preview stream and photo must use the same aspect ratio');
  }
  const scale = Math.max(preview.width / photo.width, preview.height / photo.height);
  const photoX = (x: number) => (x - preview.width / 2) / scale + photo.width / 2;
  const photoY = (y: number) => (y - preview.height / 2) / scale + photo.height / 2;
  const left = Math.max(0, Math.floor(photoX(Math.max(0, reticle.x))));
  const top = Math.max(0, Math.floor(photoY(Math.max(0, reticle.y))));
  const right = Math.min(photo.width, Math.ceil(photoX(Math.min(preview.width, reticle.x + reticle.width))));
  const bottom = Math.min(photo.height, Math.ceil(photoY(Math.min(preview.height, reticle.y + reticle.height))));
  if (right <= left || bottom <= top) throw new Error('The reticle has no usable photo region');
  return {x: left, y: top, width: right - left, height: bottom - top};
}
