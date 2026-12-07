import type { Transaction } from '@op-engineering/op-sqlite';

type AssessmentReader = Pick<Transaction, 'execute'>;

export async function listAssessmentsV2(
  db: AssessmentReader,
  activeOwnerUid: string,
) {
  const result = await db.execute(
    `SELECT * FROM surveys
     WHERE owner_uid = ?
     ORDER BY captured_at DESC, survey_id`,
    [activeOwnerUid],
  );
  return result.rows;
}

export async function getAssessmentV2(
  db: AssessmentReader,
  activeOwnerUid: string,
  surveyId: string,
) {
  const result = await db.execute(
    'SELECT * FROM surveys WHERE owner_uid = ? AND survey_id = ?',
    [activeOwnerUid, surveyId],
  );
  return result.rows[0] ?? null;
}

export async function getAssessmentRecommendationsV2(
  db: AssessmentReader,
  activeOwnerUid: string,
  surveyId: string,
) {
  const result = await db.execute(
    `SELECT recommendation.*, profile.common_name, profile.local_name, profile.scientific_name,
            profile.temperature_breakpoints, profile.salinity_breakpoints, profile.citations
     FROM survey_recommendations AS recommendation
     JOIN surveys AS survey ON survey.survey_id = recommendation.survey_id
     JOIN species_profiles AS profile ON profile.species_id = recommendation.species_id
       AND profile.profile_version = recommendation.profile_version
     WHERE survey.owner_uid = ? AND survey.survey_id = ?
     ORDER BY recommendation.rank`,
    [activeOwnerUid, surveyId],
  );
  return result.rows;
}
