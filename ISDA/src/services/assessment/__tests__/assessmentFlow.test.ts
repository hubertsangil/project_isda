import {
  ASSUMED_SALINITY_PPT,
  ASSUMED_TEMPERATURE_C,
  AssessmentFlowController,
  INITIAL_CONDITIONS,
  validateManualConditions,
  type AssessmentProviders,
  type CapturedPhotoHandoff,
  type OpticalAnalysisResult,
} from '../assessmentFlow';
import type { SavedHsiResult } from '../../scoreAssessmentV2';

const SAMPLE_CAPTURE: CapturedPhotoHandoff = {
  surveyId: '11111111-1111-4111-8111-111111111111',
  shutterAt: Date.parse('2026-12-07T08:30:00.000Z'),
  pendingPath: '/tmp/pending/photo.jpg',
  photo: { width: 1000, height: 1000, orientation: 'up', isMirrored: false },
  geometry: { preview: { width: 390, height: 600 }, reticle: { x: 95, y: 200, width: 200, height: 200 } },
  previewStream: { width: 1000, height: 1000 },
  fix: { latitude: 14.6, longitude: 121.05, accuracy: 8.5, timestamp: Date.parse('2026-12-07T08:30:01.000Z') },
};

const CONFIRMED_INPUT = {
  waterBodyType: 'pond' as const,
  temperatureSource: 'assumed' as const,
  temperatureC: 28,
  salinitySource: 'assumed' as const,
  salinityPpt: 0,
  notes: '',
};

const ACCEPTED_OPTICAL: OpticalAnalysisResult = {
  ok: true,
  fuClass: 11,
  hueAngle: 65.4,
  glareRatio: 0.08,
  darkRatio: 0.02,
  illumination: 'sunny',
  opticsModelVersion: 'optics-wacodi-1',
};

const SAMPLE_SAVED_RESULT: SavedHsiResult = {
  hsiModelVersion: 'hsi-ts-1',
  temperatureC: 28,
  salinityPpt: 0,
  allUnsuitable: false,
  recommendations: [
    { id: 'r1', speciesId: 'carp_common', profileVersion: 1, siTemperature: 1, siSalinity: 1, hsiScore: 1, suitabilityClass: 'highly', rank: 1, tied: true },
    { id: 'r2', speciesId: 'catfish_african', profileVersion: 1, siTemperature: 1, siSalinity: 1, hsiScore: 1, suitabilityClass: 'highly', rank: 2, tied: true },
    { id: 'r3', speciesId: 'snakehead_striped', profileVersion: 1, siTemperature: 1, siSalinity: 1, hsiScore: 1, suitabilityClass: 'highly', rank: 3, tied: true },
    { id: 'r4', speciesId: 'tilapia_nile', profileVersion: 1, siTemperature: 1, siSalinity: 1, hsiScore: 1, suitabilityClass: 'highly', rank: 4, tied: true },
    { id: 'r5', speciesId: 'milkfish', profileVersion: 1, siTemperature: 1, siSalinity: 0.5, hsiScore: 0.7071, suitabilityClass: 'moderately', rank: 5, tied: false },
  ],
};

function makeProviders(overrides: Partial<AssessmentProviders> = {}): AssessmentProviders {
  return {
    analyzePhoto: jest.fn(async () => ACCEPTED_OPTICAL),
    commitPhoto: jest.fn(async () => ({ photoUri: 'file:///photos/11111111.jpg' })),
    discardPhoto: jest.fn(async () => {}),
    scoreAndSave: jest.fn(async () => SAMPLE_SAVED_RESULT),
    getActiveOwnerUid: jest.fn(() => 'owner-1'),
    ...overrides,
  };
}

describe('validateManualConditions (FLOW-01)', () => {
  it('rejects unconfirmed initial state', () => {
    const result = validateManualConditions(INITIAL_CONDITIONS);
    expect(result.ok).toBe(false);
  });

  it('accepts confirmed assumed defaults and trims notes', () => {
    const result = validateManualConditions({
      waterBodyType: 'pond',
      temperatureSource: 'assumed',
      temperatureC: ASSUMED_TEMPERATURE_C,
      salinitySource: 'assumed',
      salinityPpt: ASSUMED_SALINITY_PPT,
      notes: '  Clear morning water  ',
    });
    expect(result).toEqual({
      ok: true,
      value: {
        waterBodyType: 'pond',
        temperatureSource: 'assumed',
        temperatureC: 28,
        salinitySource: 'assumed',
        salinityPpt: 0,
        notes: 'Clear morning water',
      },
    });
  });

  it('rejects out-of-range temperature, salinity, and notes over 500 characters', () => {
    expect(
      validateManualConditions({
        waterBodyType: 'river',
        temperatureSource: 'measured',
        temperatureC: 46,
        salinitySource: 'measured',
        salinityPpt: -1,
        notes: 'a'.repeat(501),
      }).ok,
    ).toBe(false);
  });
});

describe('AssessmentFlowController (FLOW-02 / FLOW-03)', () => {
  it('transitions acquisition -> analyzing -> parameter_confirmation -> scoring -> saved', async () => {
    const providers = makeProviders();
    const controller = new AssessmentFlowController(providers);

    await controller.submitCapture(SAMPLE_CAPTURE, 'sunny');
    expect(controller.getState().phase).toBe('parameter_confirmation');

    const ok = await controller.saveAssessment({
      waterBodyType: 'pond',
      temperatureSource: 'assumed',
      temperatureC: 28,
      salinitySource: 'assumed',
      salinityPpt: 0,
      notes: '',
    });

    expect(ok).toBe(true);
    expect(controller.getState().phase).toBe('saved');
    expect(providers.scoreAndSave).toHaveBeenCalledTimes(1);
    expect(providers.scoreAndSave).toHaveBeenCalledWith(
      'owner-1',
      expect.objectContaining({
        surveyId: SAMPLE_CAPTURE.surveyId,
        temperatureSource: 'assumed',
        salinitySource: 'assumed',
        fuClass: 11,
      }),
    );
  });

  it('rejects glare photos, discards pending file, and prevents saving', async () => {
    const providers = makeProviders({
      analyzePhoto: jest.fn<Promise<OpticalAnalysisResult>, []>(async () => ({
        ok: false,
        reason: 'glare',
        glareRatio: 0.52,
        darkRatio: 0.01,
        illumination: 'sunny',
        opticsModelVersion: 'optics-wacodi-1',
      })),
    });
    const controller = new AssessmentFlowController(providers);

    await controller.submitCapture(SAMPLE_CAPTURE, 'sunny');
    expect(controller.getState()).toMatchObject({ phase: 'rejected', reason: 'glare' });
    expect(providers.discardPhoto).toHaveBeenCalledWith(SAMPLE_CAPTURE.pendingPath);

    const saved = await controller.saveAssessment({
      waterBodyType: 'pond',
      temperatureSource: 'assumed',
      temperatureC: 28,
      salinitySource: 'assumed',
      salinityPpt: 0,
      notes: '',
    });
    expect(saved).toBe(false);
    expect(providers.scoreAndSave).not.toHaveBeenCalled();
  });

  it('drops stale asynchronous analysis results after cancel', async () => {
    let resolveAnalysis!: (res: OpticalAnalysisResult) => void;
    const providers = makeProviders({
      analyzePhoto: jest.fn(
        () =>
          new Promise<OpticalAnalysisResult>(resolve => {
            resolveAnalysis = resolve;
          }),
      ),
    });
    const controller = new AssessmentFlowController(providers);

    const inFlight = controller.submitCapture(SAMPLE_CAPTURE, 'sunny');
    expect(controller.getState().phase).toBe('analyzing');

    await controller.cancel();
    expect(controller.getState().phase).toBe('cancelled');

    resolveAnalysis(ACCEPTED_OPTICAL);
    await inFlight;
    expect(controller.getState().phase).toBe('cancelled');
  });

  it('prevents duplicate submissions on repeated taps while scoring is in flight', async () => {
    let resolveSave!: (res: SavedHsiResult) => void;
    const providers = makeProviders({
      scoreAndSave: jest.fn(
        () =>
          new Promise<SavedHsiResult>(resolve => {
            resolveSave = resolve;
          }),
      ),
    });
    const controller = new AssessmentFlowController(providers);
    await controller.submitCapture(SAMPLE_CAPTURE, 'sunny');

    const input = {
      waterBodyType: 'pond' as const,
      temperatureSource: 'assumed' as const,
      temperatureC: 28,
      salinitySource: 'assumed' as const,
      salinityPpt: 0,
      notes: '',
    };

    const first = controller.saveAssessment(input);
    const second = controller.saveAssessment(input);

    expect(await second).toBe(false);
    resolveSave(SAMPLE_SAVED_RESULT);
    expect(await first).toBe(true);
    expect(providers.scoreAndSave).toHaveBeenCalledTimes(1);
    expect(providers.commitPhoto).toHaveBeenCalledTimes(1);
  });

  it('reuses the committed photo and surveyId on retry after a failed save', async () => {
    const scoreAndSave = jest
      .fn<Promise<SavedHsiResult>, [string, any]>()
      .mockRejectedValueOnce(new Error('SQLITE_BUSY'))
      .mockResolvedValueOnce(SAMPLE_SAVED_RESULT);
    const providers = makeProviders({ scoreAndSave });
    const controller = new AssessmentFlowController(providers);
    await controller.submitCapture(SAMPLE_CAPTURE, 'sunny');

    const input = {
      waterBodyType: 'pond' as const,
      temperatureSource: 'measured' as const,
      temperatureC: 29,
      salinitySource: 'measured' as const,
      salinityPpt: 4,
      notes: 'Retry test',
    };

    expect(await controller.saveAssessment(input)).toBe(false);
    expect(controller.getState().phase).toBe('parameter_confirmation');

    expect(await controller.saveAssessment(input)).toBe(true);
    expect(providers.commitPhoto).toHaveBeenCalledTimes(1);
    expect(scoreAndSave).toHaveBeenCalledTimes(2);
    expect(scoreAndSave.mock.calls[0][1].surveyId).toBe(scoreAndSave.mock.calls[1][1].surveyId);
  });

  it('passes the chosen illumination to the analyzer', async () => {
    const providers = makeProviders();
    const controller = new AssessmentFlowController(providers);
    await controller.submitCapture(SAMPLE_CAPTURE, 'overcast');
    expect(providers.analyzePhoto).toHaveBeenCalledWith(SAMPLE_CAPTURE, 'overcast');
  });

  it('ignores a second handoff while the first is being analysed', async () => {
    const providers = makeProviders();
    const controller = new AssessmentFlowController(providers);
    const first = controller.submitCapture(SAMPLE_CAPTURE, 'sunny');
    await controller.submitCapture(SAMPLE_CAPTURE, 'sunny');
    await first;
    expect(providers.analyzePhoto).toHaveBeenCalledTimes(1);
    expect(controller.getState().phase).toBe('parameter_confirmation');
  });

  it('rejects an imprecise location with location copy, not a photo error', async () => {
    const providers = makeProviders();
    const controller = new AssessmentFlowController(providers);
    await controller.submitCapture({ ...SAMPLE_CAPTURE, fix: { ...SAMPLE_CAPTURE.fix, accuracy: 35 } }, 'sunny');
    expect(controller.getState()).toMatchObject({ phase: 'rejected', reason: 'location_imprecise' });
    expect(providers.analyzePhoto).not.toHaveBeenCalled();
    expect(providers.discardPhoto).toHaveBeenCalledWith(SAMPLE_CAPTURE.pendingPath);
  });

  it('ignores Retake while a save is in flight and does not discard the photo under it', async () => {
    let resolveSave!: (res: SavedHsiResult) => void;
    const providers = makeProviders({
      scoreAndSave: jest.fn(() => new Promise<SavedHsiResult>(resolve => { resolveSave = resolve; })),
    });
    const controller = new AssessmentFlowController(providers);
    await controller.submitCapture(SAMPLE_CAPTURE, 'sunny');
    const saving = controller.saveAssessment(CONFIRMED_INPUT);

    await controller.retake();
    expect(controller.getState().phase).toBe('scoring');
    expect(providers.discardPhoto).not.toHaveBeenCalled();

    resolveSave(SAMPLE_SAVED_RESULT);
    expect(await saving).toBe(true);
    expect(controller.getState().phase).toBe('saved');
  });

  it('keeps a committed photo when retaking after a failed save', async () => {
    const providers = makeProviders({ scoreAndSave: jest.fn(async () => { throw new Error('SQLITE_BUSY'); }) });
    const controller = new AssessmentFlowController(providers);
    await controller.submitCapture(SAMPLE_CAPTURE, 'sunny');
    expect(await controller.saveAssessment(CONFIRMED_INPUT)).toBe(false);

    await controller.retake();
    expect(controller.getState().phase).toBe('acquisition');
    expect(providers.discardPhoto).not.toHaveBeenCalled();
  });

  it('discards the handed-off photo when the screen is abandoned', async () => {
    const providers = makeProviders();
    const controller = new AssessmentFlowController(providers);
    const listener = jest.fn();
    await controller.submitCapture(SAMPLE_CAPTURE, 'sunny');
    controller.subscribe(listener);

    await controller.abandon();
    expect(providers.discardPhoto).toHaveBeenCalledWith(SAMPLE_CAPTURE.pendingPath);
    expect(listener).not.toHaveBeenCalled();
    expect(await controller.saveAssessment(CONFIRMED_INPUT)).toBe(false);
    expect(providers.scoreAndSave).not.toHaveBeenCalled();
  });
});
