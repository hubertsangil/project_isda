import { validateProfileCurve } from './profileCurve';

/**
 * Pure HSI engine for model `hsi-ts-1` (docs/SCIENCE_MODEL.md sections 3 and 4).
 *
 * HSI = (SI_temp × SI_sal)^(1/2). FU and turbidity are not scored: no published
 * source links them to suitability for the five species, and scoring them would
 * double-count the photo. A model change means a new HSI_MODEL_VERSION.
 */
export const HSI_MODEL_VERSION = 'hsi-ts-1';

export const TEMPERATURE_RANGE_C = {min: 0, max: 45} as const;
export const SALINITY_RANGE_PPT = {min: 0, max: 40} as const;
export const SPECIES_COUNT = 5;

export type Breakpoint = readonly [input: number, suitability: number];
export type SuitabilityClass = 'highly' | 'moderately' | 'marginally' | 'unsuitable';

export interface SpeciesCurves {
  speciesId: string;
  profileVersion: number;
  temperature: readonly Breakpoint[];
  salinity: readonly Breakpoint[];
}

export interface SpeciesScore {
  speciesId: string;
  profileVersion: number;
  siTemperature: number;
  siSalinity: number;
  hsiScore: number;
  suitabilityClass: SuitabilityClass;
  /** Unique 1–5; equal scores are ordered by species ID. */
  rank: number;
  /** True when another species has the same score, so the UI says "equally suitable". */
  tied: boolean;
}

export interface HsiResult {
  hsiModelVersion: string;
  temperatureC: number;
  salinityPpt: number;
  recommendations: readonly Readonly<SpeciesScore>[];
  /** Every species scored 0: show the "no suitable species" state (PRD F-04). */
  allUnsuitable: boolean;
}

/** Piecewise-linear interpolation, clamped to the end breakpoints. */
export function evaluateCurve(curve: readonly Breakpoint[], input: number): number {
  if (input <= curve[0][0]) return curve[0][1];
  for (let index = 1; index < curve.length; index += 1) {
    const [upperInput, upperSuitability] = curve[index];
    if (input > upperInput) continue;
    const [lowerInput, lowerSuitability] = curve[index - 1];
    const position = (input - lowerInput) / (upperInput - lowerInput);
    return lowerSuitability + position * (upperSuitability - lowerSuitability);
  }
  return curve[curve.length - 1][1];
}

/** Classes come from the unrounded score. */
export function classify(score: number): SuitabilityClass {
  if (score >= 0.75) return 'highly';
  if (score >= 0.5) return 'moderately';
  if (score >= 0.25) return 'marginally';
  return 'unsuitable';
}

export function validateReadings(temperatureC: number, salinityPpt: number): void {
  if (
    !Number.isFinite(temperatureC) ||
    temperatureC < TEMPERATURE_RANGE_C.min || temperatureC > TEMPERATURE_RANGE_C.max ||
    !Number.isFinite(salinityPpt) ||
    salinityPpt < SALINITY_RANGE_PPT.min || salinityPpt > SALINITY_RANGE_PPT.max
  ) {
    throw new Error('Enter temperature from 0–45 °C and salinity from 0–40 ppt');
  }
}

/** Parses a stored breakpoint list; a missing or malformed curve is rejected, never guessed. */
export function parseCurve(value: unknown): Breakpoint[] {
  if (typeof value !== 'string') return validateProfileCurve(null);
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error('A profile has an invalid suitability curve');
  }
  return validateProfileCurve(parsed);
}

function validateProfiles(profiles: readonly SpeciesCurves[]): void {
  if (profiles.length !== SPECIES_COUNT) {
    throw new Error('Scoring requires five current species profiles');
  }
  const ids = new Set<string>();
  for (const profile of profiles) {
    if (
      typeof profile.speciesId !== 'string' || !profile.speciesId.trim() ||
      !Number.isSafeInteger(profile.profileVersion) || profile.profileVersion < 1
    ) {
      throw new Error('A current species profile has an invalid identity');
    }
    ids.add(profile.speciesId);
    validateProfileCurve(profile.temperature);
    validateProfileCurve(profile.salinity);
  }
  if (ids.size !== SPECIES_COUNT) {
    throw new Error('Scoring requires five distinct species profiles');
  }
}

// Within a class, scores are compared at 1e-9 so floating-point noise cannot
// split a real tie or reorder equal scores; ordering then falls back to species
// ID. Classes come from the unrounded score and are compared first, so a near-tie
// across a class boundary never ranks the lower class first or counts as a tie.
const CLASS_ORDER: Record<SuitabilityClass, number> = {highly: 3, moderately: 2, marginally: 1, unsuitable: 0};
const tieKey = (score: number) => Math.round(score * 1e9);
const sameTie = (
  left: {hsiScore: number; suitabilityClass: SuitabilityClass},
  right: {hsiScore: number; suitabilityClass: SuitabilityClass},
) => left.suitabilityClass === right.suitabilityClass && tieKey(left.hsiScore) === tieKey(right.hsiScore);

/**
 * Scores the five species for one set of readings. Deterministic for equal
 * readings and profiles, does not mutate the profiles, and returns a frozen result.
 */
export function computeHsi(
  profiles: readonly SpeciesCurves[],
  temperatureC: number,
  salinityPpt: number,
): HsiResult {
  validateReadings(temperatureC, salinityPpt);
  validateProfiles(profiles);

  const scored = profiles.map(profile => {
    const siTemperature = evaluateCurve(profile.temperature, temperatureC);
    const siSalinity = evaluateCurve(profile.salinity, salinityPpt);
    // Any zero factor gives exactly 0.
    const hsiScore = siTemperature === 0 || siSalinity === 0 ? 0 : Math.sqrt(siTemperature * siSalinity);
    if (!Number.isFinite(hsiScore) || hsiScore < 0 || hsiScore > 1) {
      throw new Error('A species profile produced an invalid score');
    }
    return {
      speciesId: profile.speciesId,
      profileVersion: profile.profileVersion,
      siTemperature,
      siSalinity,
      hsiScore,
      suitabilityClass: classify(hsiScore),
    };
  });

  scored.sort((left, right) =>
    CLASS_ORDER[right.suitabilityClass] - CLASS_ORDER[left.suitabilityClass] ||
    tieKey(right.hsiScore) - tieKey(left.hsiScore) ||
    (left.speciesId < right.speciesId ? -1 : left.speciesId > right.speciesId ? 1 : 0));

  const recommendations = scored.map((score, index) => Object.freeze({
    ...score,
    rank: index + 1,
    tied: scored.some((other, otherIndex) =>
      otherIndex !== index && sameTie(other, score)),
  }));

  return Object.freeze({
    hsiModelVersion: HSI_MODEL_VERSION,
    temperatureC,
    salinityPpt,
    recommendations: Object.freeze(recommendations),
    allUnsuitable: recommendations.every(score => score.hsiScore === 0),
  });
}
