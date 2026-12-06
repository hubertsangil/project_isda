/**
 * Suitability classes — Linaw design system §2. One place for thresholds and labels.
 */
import { suitabilityColors } from './colors';

export type SuitabilityClass = 'highly' | 'moderately' | 'marginally' | 'unsuitable';

export const suitability: Record<SuitabilityClass, { label: string; color: string; min: number }> = {
  highly: { label: 'Highly suitable', color: suitabilityColors.highly, min: 0.75 },
  moderately: { label: 'Moderately suitable', color: suitabilityColors.moderately, min: 0.5 },
  marginally: { label: 'Marginally suitable', color: suitabilityColors.marginally, min: 0.25 },
  unsuitable: { label: 'Unsuitable', color: suitabilityColors.unsuitable, min: 0 },
};

export function classifyScore(score: number): SuitabilityClass {
  if (score >= 0.75) return 'highly';
  if (score >= 0.5) return 'moderately';
  if (score >= 0.25) return 'marginally';
  return 'unsuitable';
}

/** Scores are always shown with two decimals and tabular figures. */
export const formatScore = (score: number) => Math.max(0, Math.min(1, score)).toFixed(2);
