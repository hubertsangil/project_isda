import { useCallback, useEffect, useRef, useState } from 'react';
import type { FramingVerdict } from '../../services/liveFraming';

/** A framing problem worth a hint: what the photo analysis would reject. */
export type FramingProblem = Exclude<FramingVerdict, 'water'>;

/** A problem must persist this long before the hint shows, so a pan across the bank doesn't flash it. */
export const FRAMING_SHOW_AFTER_MS = 1500;
/** Water must persist this long before the hint clears. */
export const FRAMING_CLEAR_AFTER_MS = 500;

export interface FramingState {
  problem: FramingProblem | null;
  /** The verdict seen continuously since `since`. */
  current: FramingVerdict;
  since: number;
}

export const INITIAL_FRAMING: FramingState = { problem: null, current: 'water', since: 0 };

/** Pure hysteresis step. A null verdict (couldn't judge) counts as water: no evidence of a problem. */
export function nextFraming(state: FramingState, verdict: FramingVerdict | null, now: number): FramingState {
  const seen = verdict ?? 'water';
  const next = seen === state.current ? state : { ...state, current: seen, since: now };
  const held = now - next.since;
  if (seen === 'water') {
    return next.problem !== null && held >= FRAMING_CLEAR_AFTER_MS ? { ...next, problem: null } : next;
  }
  return next.problem !== seen && held >= FRAMING_SHOW_AFTER_MS ? { ...next, problem: seen } : next;
}

/**
 * Turns the live verdicts into a steady hint. Inactive (reviewing, capturing,
 * or a fresh session after Retake) resets it, so an old hint never lingers.
 */
export function useFramingHint(active: boolean): {
  problem: FramingProblem | null;
  onVerdict: (verdict: FramingVerdict | null) => void;
} {
  const state = useRef<FramingState>(INITIAL_FRAMING);
  const activeRef = useRef(active);
  activeRef.current = active;
  const [problem, setProblem] = useState<FramingProblem | null>(null);

  useEffect(() => {
    if (active) return;
    state.current = INITIAL_FRAMING;
    setProblem(null);
  }, [active]);

  const onVerdict = useCallback((verdict: FramingVerdict | null) => {
    if (!activeRef.current) return;
    const now = Date.now();
    const next = nextFraming(
      state.current.since === 0 ? { ...state.current, since: now } : state.current,
      verdict,
      now,
    );
    state.current = next;
    setProblem(next.problem);
  }, []);

  return { problem, onVerdict };
}
