import {
  FRAMING_CLEAR_AFTER_MS,
  FRAMING_SHOW_AFTER_MS,
  INITIAL_FRAMING,
  nextFraming,
  type FramingState,
} from './useFramingHint';
import type { FramingVerdict } from '../../services/liveFraming';

/** Feeds verdicts at the given times, starting from a fresh state at t = 0. */
function run(steps: ReadonlyArray<[number, FramingVerdict | null]>): FramingState {
  return steps.reduce((state, [at, verdict]) => nextFraming(state, verdict, at), INITIAL_FRAMING);
}

test('a problem shows only once it has lasted long enough', () => {
  expect(run([[0, 'not_water'], [FRAMING_SHOW_AFTER_MS - 1, 'not_water']]).problem).toBeNull();
  expect(run([[0, 'not_water'], [FRAMING_SHOW_AFTER_MS, 'not_water']]).problem).toBe('not_water');
});

test('a brief pan across the bank never shows the hint', () => {
  expect(run([[0, 'not_water'], [900, 'water'], [1200, 'not_water'], [2000, 'not_water']]).problem).toBeNull();
});

test('the hint clears after water holds for a moment', () => {
  const shown = run([[0, 'not_water'], [FRAMING_SHOW_AFTER_MS, 'not_water'], [2000, 'water']]);
  expect(shown.problem).toBe('not_water');
  expect(nextFraming(shown, 'water', 2000 + FRAMING_CLEAR_AFTER_MS).problem).toBeNull();
});

test('a different problem replaces the hint only once it has lasted', () => {
  const shown = run([[0, 'not_water'], [FRAMING_SHOW_AFTER_MS, 'not_water'], [2000, 'glare']]);
  expect(shown.problem).toBe('not_water');
  expect(nextFraming(shown, 'glare', 2000 + FRAMING_SHOW_AFTER_MS).problem).toBe('glare');
});

test('no verdict counts as water', () => {
  const shown = run([[0, 'dark'], [FRAMING_SHOW_AFTER_MS, 'dark']]);
  expect(nextFraming(nextFraming(shown, null, 2000), null, 2000 + FRAMING_CLEAR_AFTER_MS).problem).toBeNull();
});
