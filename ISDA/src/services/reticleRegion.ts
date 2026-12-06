interface Size {
  width: number;
  height: number;
}

interface Rect extends Size {
  x: number;
  y: number;
}

/** Map a preview-local reticle into an orientation-corrected photo when the preview uses cover. */
export function reticleRegionForCover(preview: Size, photo: Size, reticle: Rect): Rect {
  if (
    ![preview.width, preview.height, photo.width, photo.height, reticle.width, reticle.height]
      .every(value => Number.isFinite(value) && value > 0) ||
    !Number.isFinite(reticle.x) || !Number.isFinite(reticle.y) ||
    reticle.x < 0 || reticle.y < 0 ||
    reticle.x + reticle.width > preview.width ||
    reticle.y + reticle.height > preview.height
  ) {
    throw new Error('The reticle must be inside the camera preview');
  }
  const scale = Math.max(preview.width / photo.width, preview.height / photo.height);
  const horizontalCrop = (photo.width * scale - preview.width) / 2;
  const verticalCrop = (photo.height * scale - preview.height) / 2;
  const left = Math.max(0, Math.floor((reticle.x + horizontalCrop) / scale));
  const top = Math.max(0, Math.floor((reticle.y + verticalCrop) / scale));
  const right = Math.min(photo.width, Math.ceil((reticle.x + reticle.width + horizontalCrop) / scale));
  const bottom = Math.min(photo.height, Math.ceil((reticle.y + reticle.height + verticalCrop) / scale));
  return {x: left, y: top, width: right - left, height: bottom - top};
}
