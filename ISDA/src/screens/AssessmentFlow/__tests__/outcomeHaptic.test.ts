import type { AssessmentFlowState } from '../../../services/assessment/assessmentFlow';
import { outcomeHaptic } from '../outcomeHaptic';

// Only the fields outcomeHaptic reads matter; the rest are stand-ins.
const stub = {} as never;
const acquisition: AssessmentFlowState = { phase: 'acquisition' };
const analyzing: AssessmentFlowState = {
  phase: 'analyzing',
  capture: stub,
  illumination: 'sunny',
};
const rejected: AssessmentFlowState = {
  phase: 'rejected',
  reason: 'glare' as never,
};
const confirming = (saveError: string | null): AssessmentFlowState => ({
  phase: 'parameter_confirmation',
  capture: stub,
  optical: stub,
  committedPhotoUri: null,
  saveError,
});
const scoring: AssessmentFlowState = {
  phase: 'scoring',
  capture: stub,
  optical: stub,
  committedPhotoUri: null,
};
const saved: AssessmentFlowState = {
  phase: 'saved',
  assessment: stub,
  result: stub,
};

describe('outcomeHaptic', () => {
  it('fires success when the survey is saved', () => {
    expect(outcomeHaptic(scoring, saved)).toBe('success');
  });

  it('fires warning when the photo is rejected', () => {
    expect(outcomeHaptic(analyzing, rejected)).toBe('warning');
    expect(outcomeHaptic(acquisition, rejected)).toBe('warning');
  });

  it('fires error when a save fails and the flow returns to the conditions step', () => {
    expect(
      outcomeHaptic(scoring, confirming('Could not save this assessment.')),
    ).toBe('error');
  });

  it('stays silent for validation and sign-in messages on the conditions step', () => {
    expect(
      outcomeHaptic(
        confirming(null),
        confirming('Temperature is out of range.'),
      ),
    ).toBeNull();
  });

  it('stays silent on ordinary steps and on re-renders of the same phase', () => {
    expect(outcomeHaptic(acquisition, analyzing)).toBeNull();
    expect(outcomeHaptic(analyzing, confirming(null))).toBeNull();
    expect(outcomeHaptic(confirming(null), scoring)).toBeNull();
    expect(outcomeHaptic(saved, saved)).toBeNull();
    expect(outcomeHaptic(rejected, rejected)).toBeNull();
    expect(outcomeHaptic(rejected, acquisition)).toBeNull();
  });
});
