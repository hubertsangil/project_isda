import type { open } from '@op-engineering/op-sqlite';

export interface CompletedAssessment {
  surveyId: string;
  capturedAt: string;
  latitude: number;
  longitude: number;
  gpsAccuracyM: number;
  photoUri: string;
  fuClass: number;
  hueAngle: number;
  illumination: 'sunny' | 'overcast';
  glareRatio: number;
  temperatureC: number;
  temperatureSource: 'measured' | 'assumed';
  salinityPpt: number;
  salinitySource: 'measured' | 'assumed';
  waterBodyType: 'pond' | 'river' | 'lake' | 'coastal';
  hsiModelVersion: string;
  opticsModelVersion: string;
  notes: string | null;
}

export interface RankedRecommendation {
  id: string;
  speciesId: string;
  profileVersion: number;
  siTemperature: number;
  siSalinity: number;
  hsiScore: number;
  suitabilityClass: 'highly' | 'moderately' | 'marginally' | 'unsuitable';
  rank: number;
  tied: boolean;
}

export async function saveAssessmentV2(
  connection: Pick<ReturnType<typeof open>, 'transaction'>,
  activeOwnerUid: string,
  assessment: CompletedAssessment,
  recommendations: readonly RankedRecommendation[],
): Promise<void> {
  const capturedAt = new Date(assessment.capturedAt);
  if (
    !activeOwnerUid.trim() ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(assessment.surveyId) ||
    !Number.isFinite(capturedAt.getTime()) ||
    ![capturedAt.toISOString(), capturedAt.toISOString().replace('.000Z', 'Z')].includes(assessment.capturedAt) ||
    !assessment.photoUri.trim() ||
    !assessment.hsiModelVersion.trim() ||
    !assessment.opticsModelVersion.trim() ||
    !Number.isFinite(assessment.gpsAccuracyM) ||
    assessment.gpsAccuracyM < 0 || assessment.gpsAccuracyM > 20 ||
    !Number.isInteger(assessment.fuClass) ||
    !Number.isFinite(assessment.hueAngle) || assessment.hueAngle < 21 || assessment.hueAngle > 230 ||
    !Number.isFinite(assessment.glareRatio) || assessment.glareRatio < 0 || assessment.glareRatio > 0.4
  ) {
    throw new Error('Assessment requires an active owner, valid capture and model versions');
  }
  if (
    recommendations.length !== 5 ||
    new Set(recommendations.map(result => result.speciesId)).size !== 5 ||
    new Set(recommendations.map(result => result.rank)).size !== 5 ||
    recommendations.some(result => !Number.isInteger(result.rank) || result.rank < 1 || result.rank > 5)
  ) {
    throw new Error('Assessment requires five distinct ranked recommendations');
  }

  const notes = assessment.notes?.trim() ?? null;
  if (notes !== null && Array.from(notes).length > 500) {
    throw new Error('Survey notes must be at most 500 characters');
  }
  const now = new Date().toISOString();
  const surveyValues = [
    assessment.surveyId, activeOwnerUid, capturedAt.toISOString(), assessment.latitude,
    assessment.longitude, assessment.gpsAccuracyM, assessment.photoUri, assessment.fuClass,
    assessment.hueAngle, assessment.illumination, assessment.glareRatio, assessment.temperatureC,
    assessment.temperatureSource, assessment.salinityPpt, assessment.salinitySource,
    assessment.waterBodyType, assessment.hsiModelVersion, assessment.opticsModelVersion,
    notes, notes ? now : null, now,
  ];
  const resultValues = recommendations.map(result => [
    result.id, assessment.surveyId, result.speciesId, result.profileVersion,
    result.siTemperature, result.siSalinity, result.hsiScore, result.suitabilityClass,
    result.rank, Number(result.tied),
  ]);

  await connection.transaction(async tx => {
    await tx.execute(
      `INSERT INTO surveys (
        survey_id, owner_uid, captured_at, latitude, longitude, gps_accuracy_m,
        photo_uri, photo_status, fu_class, hue_angle, illumination, glare_ratio,
        water_temp_c, water_temp_source, salinity_ppt, salinity_source, water_body_type,
        hsi_model_version, optics_model_version, notes, notes_edited_at,
        local_rev, acked_rev, sync_state, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'present', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 'never', ?)`,
      surveyValues,
    );
    for (const values of resultValues) {
      await tx.execute(
        `INSERT INTO survey_recommendations (
          rec_id, survey_id, species_id, profile_version, si_temperature,
          si_salinity, hsi_score, suitability_class, rank, tied
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        values,
      );
    }
  });
}
