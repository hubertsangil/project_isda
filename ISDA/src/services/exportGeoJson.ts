import type { DB } from '@op-engineering/op-sqlite';
import { getAssessmentRecommendationsV2, getAssessmentV2 } from './readAssessmentsV2';

type SurveyRow = NonNullable<Awaited<ReturnType<typeof getAssessmentV2>>>;
type RecommendationRows = Awaited<ReturnType<typeof getAssessmentRecommendationsV2>>;

function toFeature(surveyId: string, survey: SurveyRow, recommendations: RecommendationRows) {
  const {longitude, latitude} = survey;
  if (
    typeof longitude !== 'number' || !Number.isFinite(longitude) || Math.abs(longitude) > 180 ||
    typeof latitude !== 'number' || !Number.isFinite(latitude) || Math.abs(latitude) > 90
  ) {
    throw new Error('A selected survey has invalid coordinates');
  }
  return {
    type: 'Feature' as const,
    id: surveyId,
    geometry: {type: 'Point' as const, coordinates: [longitude, latitude] as [number, number]},
    properties: {
      survey_id: surveyId,
      captured_at: survey.captured_at,
      gps_accuracy_m: survey.gps_accuracy_m,
      fu_class: survey.fu_class,
      hue_angle: survey.hue_angle,
      illumination: survey.illumination,
      glare_ratio: survey.glare_ratio,
      water_temp_c: survey.water_temp_c,
      water_temp_source: survey.water_temp_source,
      salinity_ppt: survey.salinity_ppt,
      salinity_source: survey.salinity_source,
      water_body_type: survey.water_body_type,
      notes: survey.notes,
      hsi_model_version: survey.hsi_model_version,
      optics_model_version: survey.optics_model_version,
      recommendations: recommendations.map(row => ({
        species_id: row.species_id,
        common_name: row.common_name,
        profile_version: row.profile_version,
        si_temperature: row.si_temperature,
        si_salinity: row.si_salinity,
        hsi_score: row.hsi_score,
        suitability_class: row.suitability_class,
        rank: row.rank,
        tied: row.tied === 1 || row.tied === true,
      })),
    },
  };
}

export async function buildSurveyGeoJson(
  db: Pick<DB, 'transaction'>,
  activeOwnerUid: string,
  surveyIds: readonly string[],
) {
  const selectedIds = [...new Set(surveyIds)];
  if (!activeOwnerUid.trim()) throw new Error('An active account is required to export');
  if (selectedIds.length === 0) throw new Error('Select at least one survey to export');

  const features: ReturnType<typeof toFeature>[] = [];
  await db.transaction(async tx => {
    for (const surveyId of selectedIds) {
      const survey = await getAssessmentV2(tx, activeOwnerUid, surveyId);
      if (!survey) throw new Error('A selected survey is unavailable for export');
      const recommendations = await getAssessmentRecommendationsV2(tx, activeOwnerUid, surveyId);
      features.push(toFeature(surveyId, survey, recommendations));
    }
  });
  return {type: 'FeatureCollection' as const, features};
}
