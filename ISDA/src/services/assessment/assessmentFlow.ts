/**
 * Assessment Flow State Machine & Providers (#92 / FLOW-01, FLOW-02, FLOW-03)
 *
 * Coordinates acquisition -> analyzing -> parameter_confirmation -> scoring -> saved
 * (plus rejected and cancelled states) behind provider interfaces so camera,
 * optical analysis (#91), and SQLite v2 persistence (#88/#89) stay decoupled.
 */

import { SALINITY_RANGE_PPT, TEMPERATURE_RANGE_C } from '../hsiEngine';
import type { CompletedAssessment } from '../saveAssessmentV2';
import type { SavedHsiResult } from '../scoreAssessmentV2';
import type { CaptureMetadata, PreviewGeometry, Size } from '../capture/captureMetadata';
import { GPS_ACCURACY_REQUIRED_M, type GpsFix } from '../capture/gpsFix';
import type { Illumination } from '../opticalAnalysis';

export type { Illumination };
export type WaterBodyType = CompletedAssessment['waterBodyType'];
export type ReadingSource = 'measured' | 'assumed';

export const ASSUMED_TEMPERATURE_C = 28;
export const ASSUMED_SALINITY_PPT = 0;
export const MAX_NOTES_LENGTH = 500;

export const WATER_BODY_OPTIONS: ReadonlyArray<{ value: WaterBodyType; label: string }> = [
  { value: 'pond', label: 'Pond' },
  { value: 'river', label: 'River' },
  { value: 'lake', label: 'Lake' },
  { value: 'coastal', label: 'Coastal' },
];

export interface CapturedPhotoHandoff {
  /** Single submission identity generated once per photo to prevent duplicate saves. */
  surveyId: string;
  /** Shutter press timestamp (epoch ms). */
  shutterAt: number;
  /** Pending file path inside captures/pending until committed. */
  pendingPath: string;
  photo: CaptureMetadata['photo'];
  geometry: PreviewGeometry;
  /** Camera preview stream resolution at the shutter press; #91 maps the reticle through it. */
  previewStream: Size | null;
  /** Precise GPS fix pinned to this capture. */
  fix: GpsFix;
}

export type OpticalRejectionReason =
  | 'region_too_small'
  | 'glare'
  | 'dark'
  | 'no_valid_water'
  | 'decode_failed'
  | 'location_imprecise';

export type OpticalAnalysisResult =
  | {
      ok: true;
      fuClass: number;
      hueAngle: number;
      glareRatio: number;
      darkRatio: number;
      illumination: Illumination;
      opticsModelVersion: string;
    }
  | {
      ok: false;
      reason: OpticalRejectionReason;
      glareRatio?: number;
      darkRatio?: number;
      illumination?: Illumination;
      opticsModelVersion?: string;
    };

export type AcceptedOpticalMetrics = Extract<OpticalAnalysisResult, { ok: true }>;

export interface ManualConditionsInput {
  waterBodyType: WaterBodyType | null;
  temperatureSource: ReadingSource | null;
  temperatureC: number;
  salinitySource: ReadingSource | null;
  salinityPpt: number;
  notes: string;
}

export interface ValidatedManualConditions {
  waterBodyType: WaterBodyType;
  temperatureSource: ReadingSource;
  temperatureC: number;
  salinitySource: ReadingSource;
  salinityPpt: number;
  notes: string | null;
}

export type ConditionsValidationResult =
  | { ok: true; value: ValidatedManualConditions }
  | { ok: false; errors: string[] };

export const INITIAL_CONDITIONS: ManualConditionsInput = {
  waterBodyType: null,
  temperatureSource: null,
  temperatureC: ASSUMED_TEMPERATURE_C,
  salinitySource: null,
  salinityPpt: ASSUMED_SALINITY_PPT,
  notes: '',
};

export function validateManualConditions(input: ManualConditionsInput): ConditionsValidationResult {
  const errors: string[] = [];

  if (input.waterBodyType === null) {
    errors.push('Choose a water body type.');
  }

  if (input.temperatureSource === null) {
    errors.push('Confirm whether temperature was measured or assumed.');
  } else if (
    !Number.isFinite(input.temperatureC) ||
    input.temperatureC < TEMPERATURE_RANGE_C.min ||
    input.temperatureC > TEMPERATURE_RANGE_C.max
  ) {
    errors.push(
      `Enter a temperature between ${TEMPERATURE_RANGE_C.min} and ${TEMPERATURE_RANGE_C.max} °C.`,
    );
  }

  if (input.salinitySource === null) {
    errors.push('Confirm whether salinity was measured or assumed.');
  } else if (
    !Number.isFinite(input.salinityPpt) ||
    input.salinityPpt < SALINITY_RANGE_PPT.min ||
    input.salinityPpt > SALINITY_RANGE_PPT.max
  ) {
    errors.push(
      `Enter salinity between ${SALINITY_RANGE_PPT.min} and ${SALINITY_RANGE_PPT.max} ppt.`,
    );
  }

  const trimmedNotes = input.notes.trim();
  if (Array.from(trimmedNotes).length > MAX_NOTES_LENGTH) {
    errors.push(`Keep notes to ${MAX_NOTES_LENGTH} characters or fewer.`);
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      waterBodyType: input.waterBodyType!,
      temperatureSource: input.temperatureSource!,
      temperatureC: input.temperatureC,
      salinitySource: input.salinitySource!,
      salinityPpt: input.salinityPpt,
      notes: trimmedNotes.length > 0 ? trimmedNotes : null,
    },
  };
}

export function opticalRejectionCopy(reason: OpticalRejectionReason): { title: string; detail: string } {
  switch (reason) {
    case 'glare':
      return {
        title: 'Too much glare on the water',
        detail: 'Put the sun behind you, tilt the phone down, and retake the photo.',
      };
    case 'dark':
      return {
        title: 'Photo is too dark',
        detail: 'Move into clearer daylight and avoid heavy shadows, then retake the photo.',
      };
    case 'region_too_small':
      return {
        title: 'Water area is too small',
        detail: 'Fill the framing reticle with water only and retake the photo.',
      };
    case 'no_valid_water':
      return {
        title: 'Could not read water colour',
        detail: 'Keep banks, sky, and floating objects out of the framing circle, then retake.',
      };
    case 'decode_failed':
      return {
        title: 'Could not read the photo',
        detail: 'The captured image could not be analysed. Retake the photo to continue.',
      };
    case 'location_imprecise':
      return {
        title: 'Location was not precise enough',
        detail: `Wait until the location chip shows ±${GPS_ACCURACY_REQUIRED_M} m or better, then retake the photo.`,
      };
  }
}

export type AssessmentFlowState =
  | { phase: 'acquisition' }
  | { phase: 'analyzing'; capture: CapturedPhotoHandoff; illumination: Illumination }
  | { phase: 'rejected'; reason: OpticalRejectionReason; glareRatio?: number; darkRatio?: number }
  | {
      phase: 'parameter_confirmation';
      capture: CapturedPhotoHandoff;
      optical: AcceptedOpticalMetrics;
      committedPhotoUri: string | null;
      saveError: string | null;
    }
  | {
      phase: 'scoring';
      capture: CapturedPhotoHandoff;
      optical: AcceptedOpticalMetrics;
      committedPhotoUri: string | null;
    }
  | {
      phase: 'saved';
      assessment: CompletedAssessment;
      result: SavedHsiResult;
    }
  | { phase: 'cancelled' };

export interface AssessmentProviders {
  analyzePhoto: (
    capture: CapturedPhotoHandoff,
    illumination: Illumination,
  ) => Promise<OpticalAnalysisResult>;
  commitPhoto: (capture: CapturedPhotoHandoff) => Promise<{ photoUri: string }>;
  discardPhoto: (pendingPath: string) => Promise<void>;
  scoreAndSave: (
    ownerUid: string,
    assessment: Omit<CompletedAssessment, 'hsiModelVersion'>,
  ) => Promise<SavedHsiResult>;
  getActiveOwnerUid: () => string | null;
}

/**
 * Pure controller coordinating capture -> analysis -> confirmation -> atomic save.
 * Uses a monotonic `runId` so cancellation or retake drops any stale async result,
 * and holds one submission identity + busy guard to prevent duplicate saves.
 */
export class AssessmentFlowController {
  private state: AssessmentFlowState = { phase: 'acquisition' };
  private runId = 0;
  private listeners = new Set<(state: AssessmentFlowState) => void>();

  constructor(private readonly providers: AssessmentProviders) {}

  getState(): AssessmentFlowState {
    return this.state;
  }

  subscribe(listener: (state: AssessmentFlowState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setState(next: AssessmentFlowState): void {
    this.state = next;
    this.listeners.forEach(listener => listener(next));
  }

  /** Accepts one handed-off photo; ignored unless the flow is waiting for a capture. */
  async submitCapture(capture: CapturedPhotoHandoff, illumination: Illumination): Promise<void> {
    if (this.state.phase !== 'acquisition') {
      return;
    }

    const activeRun = this.runId + 1;
    this.runId = activeRun;

    if (
      !Number.isFinite(capture.fix.accuracy) ||
      capture.fix.accuracy < 0 ||
      capture.fix.accuracy > GPS_ACCURACY_REQUIRED_M
    ) {
      this.setState({ phase: 'rejected', reason: 'location_imprecise' });
      await this.providers.discardPhoto(capture.pendingPath).catch(() => undefined);
      return;
    }

    this.setState({ phase: 'analyzing', capture, illumination });

    let analysis: OpticalAnalysisResult;
    try {
      analysis = await this.providers.analyzePhoto(capture, illumination);
    } catch {
      if (this.runId !== activeRun) return;
      await this.providers.discardPhoto(capture.pendingPath).catch(() => undefined);
      this.setState({ phase: 'rejected', reason: 'decode_failed' });
      return;
    }

    if (this.runId !== activeRun) {
      return;
    }

    if (!analysis.ok) {
      await this.providers.discardPhoto(capture.pendingPath).catch(() => undefined);
      this.setState({
        phase: 'rejected',
        reason: analysis.reason,
        glareRatio: analysis.glareRatio,
        darkRatio: analysis.darkRatio,
      });
      return;
    }

    this.setState({
      phase: 'parameter_confirmation',
      capture,
      optical: analysis,
      committedPhotoUri: null,
      saveError: null,
    });
  }

  async saveAssessment(input: ManualConditionsInput): Promise<boolean> {
    if (this.state.phase !== 'parameter_confirmation') {
      return false;
    }

    const validated = validateManualConditions(input);
    if (!validated.ok) {
      this.setState({ ...this.state, saveError: validated.errors[0] });
      return false;
    }

    const ownerUid = this.providers.getActiveOwnerUid();
    if (!ownerUid || !ownerUid.trim()) {
      this.setState({ ...this.state, saveError: 'Sign in before saving an assessment.' });
      return false;
    }

    const { capture, optical } = this.state;
    let photoUri = this.state.committedPhotoUri;
    const activeRun = this.runId + 1;
    this.runId = activeRun;

    this.setState({
      phase: 'scoring',
      capture,
      optical,
      committedPhotoUri: photoUri,
    });

    try {
      if (!photoUri) {
        const committed = await this.providers.commitPhoto(capture);
        if (this.runId !== activeRun) return false;
        photoUri = committed.photoUri;
      }

      const payload: Omit<CompletedAssessment, 'hsiModelVersion'> = {
        surveyId: capture.surveyId,
        capturedAt: new Date(capture.shutterAt).toISOString(),
        latitude: capture.fix.latitude,
        longitude: capture.fix.longitude,
        gpsAccuracyM: capture.fix.accuracy,
        photoUri,
        fuClass: optical.fuClass,
        hueAngle: optical.hueAngle,
        illumination: optical.illumination,
        glareRatio: optical.glareRatio,
        temperatureC: validated.value.temperatureC,
        temperatureSource: validated.value.temperatureSource,
        salinityPpt: validated.value.salinityPpt,
        salinitySource: validated.value.salinitySource,
        waterBodyType: validated.value.waterBodyType,
        opticsModelVersion: optical.opticsModelVersion,
        notes: validated.value.notes,
      };

      const saved = await this.providers.scoreAndSave(ownerUid, payload);
      if (this.runId !== activeRun) return false;

      this.setState({
        phase: 'saved',
        assessment: { ...payload, hsiModelVersion: saved.hsiModelVersion },
        result: saved,
      });
      return true;
    } catch (error) {
      console.warn('Failed to score and save assessment:', error);
      if (this.runId !== activeRun) return false;
      this.setState({
        phase: 'parameter_confirmation',
        capture,
        optical,
        committedPhotoUri: photoUri,
        saveError: 'Could not save this assessment. Nothing was lost — try again.',
      });
      return false;
    }
  }

  /** Drops the current photo and returns to the camera. Ignored while a save is in flight. */
  async retake(): Promise<void> {
    if (this.state.phase === 'scoring') {
      return;
    }
    const prev = this.state;
    this.runId += 1;
    this.setState({ phase: 'acquisition' });
    await this.discardUncommitted(prev);
  }

  /**
   * Leaves the flow. A save already in flight is left to finish (the photo is
   * being committed and the survey written), so nothing is discarded under it.
   */
  async cancel(): Promise<void> {
    const prev = this.state;
    this.runId += 1;
    this.setState({ phase: 'cancelled' });
    if (prev.phase !== 'scoring') {
      await this.discardUncommitted(prev);
    }
  }

  /**
   * The screen went away (back gesture, modal dismissed) without Cancel: drop
   * stale async work and any unsaved photo, without notifying listeners. A save
   * already in flight still finishes.
   */
  async abandon(): Promise<void> {
    const prev = this.state;
    this.runId += 1;
    this.state = { phase: 'acquisition' };
    if (prev.phase !== 'scoring') {
      await this.discardUncommitted(prev);
    }
  }

  /** Deletes the pending photo unless it was already moved into captures/photos. */
  private async discardUncommitted(prev: AssessmentFlowState): Promise<void> {
    if (prev.phase === 'analyzing' || (prev.phase === 'parameter_confirmation' && !prev.committedPhotoUri)) {
      await this.providers.discardPhoto(prev.capture.pendingPath).catch(() => undefined);
    }
  }

  startNew(): void {
    this.runId += 1;
    this.setState({ phase: 'acquisition' });
  }
}
