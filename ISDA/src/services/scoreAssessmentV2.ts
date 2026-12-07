import type { open } from '@op-engineering/op-sqlite';
import { computeHsi, parseCurve, validateReadings, type HsiResult } from './hsiEngine';
import { saveAssessmentV2, type CompletedAssessment, type RankedRecommendation } from './saveAssessmentV2';

export { HSI_MODEL_VERSION } from './hsiEngine';

type AssessmentConnection = Pick<ReturnType<typeof open>, 'execute' | 'transaction'>;

export interface SavedHsiResult extends Omit<HsiResult, 'recommendations'> {
  recommendations: readonly Readonly<RankedRecommendation>[];
}

/** Scores the readings against the current species profiles in the local database. */
export async function scoreAssessmentV2(
  connection: Pick<AssessmentConnection, 'execute'>,
  temperatureC: number,
  salinityPpt: number,
): Promise<HsiResult> {
  validateReadings(temperatureC, salinityPpt);
  const {rows} = await connection.execute(
    `SELECT species_id, profile_version, temperature_breakpoints, salinity_breakpoints
     FROM species_profiles WHERE is_current = 1 ORDER BY species_id`,
  );
  const profiles = rows.map(row => ({
    speciesId: row.species_id as string,
    profileVersion: row.profile_version as number,
    temperature: parseCurve(row.temperature_breakpoints),
    salinity: parseCurve(row.salinity_breakpoints),
  }));
  return computeHsi(profiles, temperatureC, salinityPpt);
}

/** Scores and saves one completed assessment in a single transaction. */
export async function scoreAndSaveAssessmentV2(
  connection: AssessmentConnection,
  activeOwnerUid: string,
  assessment: Omit<CompletedAssessment, 'hsiModelVersion'>,
  newRecommendationId: () => string,
): Promise<SavedHsiResult> {
  const result = await scoreAssessmentV2(connection, assessment.temperatureC, assessment.salinityPpt);
  const recommendations = Object.freeze(result.recommendations.map(score =>
    Object.freeze({...score, id: newRecommendationId()})));
  await saveAssessmentV2(connection, activeOwnerUid, {
    ...assessment,
    hsiModelVersion: result.hsiModelVersion,
  }, recommendations);
  return Object.freeze({...result, recommendations});
}
