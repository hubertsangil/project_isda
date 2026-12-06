import type { open } from '@op-engineering/op-sqlite';
import { saveAssessmentV2, type CompletedAssessment, type RankedRecommendation } from './saveAssessmentV2';

type Breakpoint = readonly [input: number, suitability: number];
type ScoredProfile = Omit<RankedRecommendation, 'id' | 'rank' | 'tied'>;
type AssessmentConnection = Pick<ReturnType<typeof open>, 'execute' | 'transaction'>;

export const HSI_MODEL_VERSION = 'hsi-ts-1';

function readCurve(value: unknown): Breakpoint[] {
  const curve: unknown = typeof value === 'string' ? JSON.parse(value) : null;
  if (!Array.isArray(curve) || curve.length < 2) {
    throw new Error('A profile is missing its suitability curve');
  }
  let previous = -Infinity;
  for (const point of curve) {
    if (
      !Array.isArray(point) || point.length !== 2 ||
      typeof point[0] !== 'number' || !Number.isFinite(point[0]) || point[0] <= previous ||
      typeof point[1] !== 'number' || !Number.isFinite(point[1]) || point[1] < 0 || point[1] > 1
    ) {
      throw new Error('A profile has an invalid suitability curve');
    }
    previous = point[0];
  }
  return curve as Breakpoint[];
}

function evaluateCurve(curve: readonly Breakpoint[], input: number): number {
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

function classify(score: number): RankedRecommendation['suitabilityClass'] {
  if (score >= 0.75) return 'highly';
  if (score >= 0.5) return 'moderately';
  if (score >= 0.25) return 'marginally';
  return 'unsuitable';
}

export async function scoreAssessmentV2(
  connection: Pick<AssessmentConnection, 'execute'>,
  temperatureC: number,
  salinityPpt: number,
): Promise<ScoredProfile[]> {
  if (
    !Number.isFinite(temperatureC) || temperatureC < 0 || temperatureC > 45 ||
    !Number.isFinite(salinityPpt) || salinityPpt < 0 || salinityPpt > 40
  ) {
    throw new Error('Enter temperature from 0–45 °C and salinity from 0–40 ppt');
  }
  const {rows} = await connection.execute(
    `SELECT species_id, profile_version, temperature_breakpoints, salinity_breakpoints
     FROM species_profiles WHERE is_current = 1 ORDER BY species_id`,
  );
  if (rows.length !== 5) {
    throw new Error('Scoring requires five current species profiles');
  }
  const scores = rows.map(row => {
    const speciesId = row.species_id;
    const profileVersion = row.profile_version;
    if (typeof speciesId !== 'string' || typeof profileVersion !== 'number' ||
      !Number.isSafeInteger(profileVersion) || profileVersion < 1) {
      throw new Error('A current species profile has an invalid identity');
    }
    const siTemperature = evaluateCurve(readCurve(row.temperature_breakpoints), temperatureC);
    const siSalinity = evaluateCurve(readCurve(row.salinity_breakpoints), salinityPpt);
    const hsiScore = Math.sqrt(siTemperature * siSalinity);
    return {speciesId, profileVersion, siTemperature, siSalinity, hsiScore, suitabilityClass: classify(hsiScore)};
  });
  // Stable sort preserves species ID order for equal scores.
  return scores.sort((left, right) => right.hsiScore - left.hsiScore);
}

export async function scoreAndSaveAssessmentV2(
  connection: AssessmentConnection,
  activeOwnerUid: string,
  assessment: Omit<CompletedAssessment, 'hsiModelVersion'>,
  newRecommendationId: () => string,
): Promise<RankedRecommendation[]> {
  const scores = await scoreAssessmentV2(connection, assessment.temperatureC, assessment.salinityPpt);
  const recommendations = scores.map((score, index) => ({
    ...score,
    id: newRecommendationId(),
    rank: index + 1,
    tied: scores[index - 1]?.hsiScore === score.hsiScore ||
      scores[index + 1]?.hsiScore === score.hsiScore,
  }));
  await saveAssessmentV2(connection, activeOwnerUid, {
    ...assessment,
    hsiModelVersion: HSI_MODEL_VERSION,
  }, recommendations);
  return recommendations;
}
