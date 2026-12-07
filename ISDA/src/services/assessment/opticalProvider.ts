/**
 * Default `analyzePhoto` provider for the assessment flow (#92): maps the
 * handed-off capture onto #91's reticle crop, decoder and optics-wacodi-1.
 * Anything that stops the photo from being read (no preview stream, no
 * reticle, a mirrored photo, a decoder or mapping error) is a clean
 * `decode_failed` rejection, never a fabricated reading.
 */

import { analyseCapturedPhoto, captureSizes } from '../analyseCapturedPhoto';
import type { CapturedPhotoHandoff, Illumination, OpticalAnalysisResult } from './assessmentFlow';

export async function analyzeHandoffPhoto(
  capture: CapturedPhotoHandoff,
  illumination: Illumination,
  analyse: typeof analyseCapturedPhoto = analyseCapturedPhoto,
): Promise<OpticalAnalysisResult> {
  const { photo, geometry, previewStream } = capture;
  if (!previewStream || !geometry.reticle || photo.isMirrored) {
    return { ok: false, reason: 'decode_failed', illumination };
  }
  try {
    const { optics } = await analyse({
      path: capture.pendingPath,
      preview: geometry.preview,
      ...captureSizes(photo, previewStream),
      reticle: geometry.reticle,
      illumination,
    });
    return optics;
  } catch (error) {
    if (__DEV__) {
      console.info('Optical photo failed', error instanceof Error ? error.message : 'Unknown error');
    }
    return { ok: false, reason: 'decode_failed', illumination };
  }
}
