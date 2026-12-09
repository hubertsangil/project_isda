import type { AssessmentFlowState } from '../../services/assessment/assessmentFlow';
import type { HapticEvent } from '../../theme';

/**
 * The outcome haptic for a change of flow state (design system §10), or null.
 * Survey saved → success, photo rejected → warning, save failed → error.
 * It looks at the change, not the state, so a re-render never repeats it.
 * A validation or sign-in message on the conditions step is not a failed
 * save and stays silent.
 */
export function outcomeHaptic(
  prev: AssessmentFlowState,
  next: AssessmentFlowState,
): HapticEvent | null {
  if (prev.phase === next.phase) return null;
  if (next.phase === 'saved') return 'success';
  if (next.phase === 'rejected') return 'warning';
  if (
    prev.phase === 'scoring' &&
    next.phase === 'parameter_confirmation' &&
    next.saveError
  )
    return 'error';
  return null;
}
