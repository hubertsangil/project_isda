/**
 * The active account's surveys as map points (#95, F-06): where each was taken
 * and its saved result. Owner-scoped like History: another account's surveys
 * on this phone never appear.
 */

import type { DB } from '@op-engineering/op-sqlite';

export interface SurveyMapPoint {
  id: string;
  capturedAt: string;
  latitude: number;
  longitude: number;
  gpsAccuracyM: number;
  waterBodyType: string;
  /** A photo is on this phone (restored surveys and missing files have none). */
  hasPhoto: boolean;
  photoUri: string | null;
  /** Rank 1 as saved. Null only for a row without results. */
  top: { speciesId: string; name: string; suitability: string; score: number } | null;
  /**
   * Every species saved as suitable (any class but unsuitable), best first.
   * Drives the pin's fish bubbles, the species filter and the preview list.
   */
  suitable: SuitableSpecies[];
  /** Every species was saved as unsuitable: never shown as a recommendation. */
  allUnsuitable: boolean;
}

export interface SuitableSpecies {
  speciesId: string;
  name: string;
  suitability: string;
  score: number;
}

export async function listSurveyMapPoints(
  db: Pick<DB, 'execute'>,
  activeOwnerUid: string,
): Promise<SurveyMapPoint[]> {
  if (!activeOwnerUid.trim()) throw new Error('An active account is required');
  const { rows } = await db.execute(
    `SELECT s.survey_id, s.captured_at, s.latitude, s.longitude, s.gps_accuracy_m,
            s.water_body_type, s.photo_status, s.photo_uri,
            r.species_id, p.local_name, p.common_name, r.suitability_class, r.hsi_score,
            (SELECT COUNT(*) FROM survey_recommendations AS u
              WHERE u.survey_id = s.survey_id AND u.suitability_class != 'unsuitable') AS suitable_count
     FROM surveys AS s
     LEFT JOIN survey_recommendations AS r ON r.survey_id = s.survey_id AND r.rank = 1
     LEFT JOIN species_profiles AS p
       ON p.species_id = r.species_id AND p.profile_version = r.profile_version
     WHERE s.owner_uid = ?
     ORDER BY s.captured_at DESC, s.survey_id ASC`,
    [activeOwnerUid],
  );
  // One query for every suitable result of this account, grouped below, so the
  // map never asks per survey.
  const ranked = await db.execute(
    `SELECT r.survey_id, r.species_id, p.local_name, p.common_name, r.suitability_class, r.hsi_score
     FROM survey_recommendations AS r
     JOIN surveys AS s ON s.survey_id = r.survey_id
     LEFT JOIN species_profiles AS p
       ON p.species_id = r.species_id AND p.profile_version = r.profile_version
     WHERE s.owner_uid = ? AND r.suitability_class != 'unsuitable'
     ORDER BY r.survey_id ASC, r.rank ASC`,
    [activeOwnerUid],
  );
  const suitableBySurvey = new Map<string, SuitableSpecies[]>();
  for (const row of ranked.rows) {
    const id = String(row.survey_id);
    const list = suitableBySurvey.get(id) ?? [];
    list.push({
      speciesId: String(row.species_id),
      name: String(row.local_name || row.common_name || row.species_id),
      suitability: String(row.suitability_class),
      score: Number(row.hsi_score),
    });
    suitableBySurvey.set(id, list);
  }
  return rows
    .map(row => {
      const photoUri = typeof row.photo_uri === 'string' && row.photo_uri ? row.photo_uri : null;
      return {
        id: String(row.survey_id),
        capturedAt: String(row.captured_at),
        latitude: Number(row.latitude),
        longitude: Number(row.longitude),
        gpsAccuracyM: Number(row.gps_accuracy_m),
        waterBodyType: String(row.water_body_type),
        hasPhoto: row.photo_status === 'present' && photoUri !== null,
        photoUri,
        top:
          row.suitability_class == null
            ? null
            : {
                speciesId: String(row.species_id),
                name: String(row.local_name || row.common_name),
                suitability: String(row.suitability_class),
                score: Number(row.hsi_score),
              },
        suitable: suitableBySurvey.get(String(row.survey_id)) ?? [],
        allUnsuitable: row.suitability_class != null && Number(row.suitable_count) === 0,
      };
    })
    .filter(p => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
}

/** [west, south, east, north] around the points, padded so markers aren't on the edge. */
export function boundsOf(points: Pick<SurveyMapPoint, 'latitude' | 'longitude'>[]): [number, number, number, number] | null {
  if (points.length === 0) return null;
  let [w, s, e, n] = [180, 90, -180, -90];
  for (const p of points) {
    w = Math.min(w, p.longitude);
    e = Math.max(e, p.longitude);
    s = Math.min(s, p.latitude);
    n = Math.max(n, p.latitude);
  }
  // At least ~1 km across, so a single survey isn't shown at maximum zoom.
  const pad = (span: number) => Math.max(span * 0.2, 0.005);
  const px = pad(e - w);
  const py = pad(n - s);
  return [Math.max(-180, w - px), Math.max(-90, s - py), Math.min(180, e + px), Math.min(90, n + py)];
}
