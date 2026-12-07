/**
 * What Linaw keeps about a capture besides the pixels (#90): shutter time,
 * camera orientation and the preview geometry, so optical analysis (#91) can
 * map the on-screen reticle to the right region of the saved photo.
 */
import type { GpsFix } from './gpsFix';

export type Orientation = 'up' | 'right' | 'down' | 'left';

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Size {
  x: number;
  y: number;
}

export interface PreviewGeometry {
  /** Size of the camera preview view, in layout points. */
  preview: Size;
  /** The reticle's frame inside the preview, in the same points. Null if it wasn't laid out. */
  reticle: Rect | null;
}

export interface CaptureMetadata {
  version: 1;
  surveyId: string;
  /** Shutter press, UTC ISO 8601. */
  capturedAt: string;
  photo: Size & {
    /** Orientation the photo was taken in; applied through EXIF, not to the pixels. */
    orientation: Orientation;
    isMirrored: boolean;
  };
  preview: Size & {
    /** The preview fills its view and crops the overflow. */
    resizeMode: 'cover';
    reticle: Rect | null;
  };
  location: {
    latitude: number;
    longitude: number;
    accuracyM: number;
    /** When the fix was taken, UTC ISO 8601. */
    fixAt: string;
  };
}

const positive = (n: number) => Number.isFinite(n) && n > 0;
const validSize = (s: Size) => positive(s.width) && positive(s.height);
const validRect = (r: Rect) => validSize(r) && Number.isFinite(r.x) && Number.isFinite(r.y);

export function buildCaptureMetadata(input: {
  surveyId: string;
  shutterAt: number;
  photo: CaptureMetadata['photo'];
  geometry: PreviewGeometry;
  fix: GpsFix;
}): CaptureMetadata {
  const { surveyId, shutterAt, photo, geometry, fix } = input;
  if (!surveyId) throw new Error('Capture metadata needs a survey id');
  if (!Number.isFinite(shutterAt) || shutterAt <= 0) throw new Error('Capture metadata needs the shutter time');
  if (!validSize(photo)) throw new Error('Capture metadata needs the photo size');
  if (!validSize(geometry.preview)) throw new Error('Capture metadata needs the preview size');
  return {
    version: 1,
    surveyId,
    capturedAt: new Date(shutterAt).toISOString(),
    photo: {
      width: photo.width,
      height: photo.height,
      orientation: photo.orientation,
      isMirrored: photo.isMirrored,
    },
    preview: {
      width: geometry.preview.width,
      height: geometry.preview.height,
      resizeMode: 'cover',
      reticle: geometry.reticle && validRect(geometry.reticle) ? { ...geometry.reticle } : null,
    },
    location: {
      latitude: fix.latitude,
      longitude: fix.longitude,
      accuracyM: fix.accuracy,
      fixAt: new Date(fix.timestamp).toISOString(),
    },
  };
}
