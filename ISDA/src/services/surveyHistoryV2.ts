import type { DB } from '@op-engineering/op-sqlite';
import { getAssessmentRecommendationsV2, getAssessmentV2 } from './readAssessmentsV2';
import { deleteSurveyV2, type DeleteSurveyOptions } from './deleteSurveyV2';

export type { DeleteSurveyOptions };

const pageSize = 25;

const isRestored = (row: Record<string, unknown>) =>
  row.base_rev != null && row.photo_status === 'not_backed_up';

export interface SurveyHistoryCursor {
  capturedAt: string;
  id: string;
}

export type SyncState = 'never' | 'pending' | 'syncing' | 'synced' | 'failed';

export interface SurveyHistoryItem extends SurveyHistoryCursor {
  waterBodyType: string;
  photoStatus: string;
  photoUri: string | null;
  syncState: SyncState;
  /** Came back from a cloud restore, so it has no photo on this phone. */
  restored: boolean;
  /** Rank 1 as saved: species, local name and stored class. Null only for a row without results. */
  top: {speciesId?: string; name: string; suitability: string} | null;
  /** Every species was saved as unsuitable. */
  allUnsuitable: boolean;
}

export interface SurveyHistoryDetail extends Omit<SurveyHistoryItem, 'top' | 'allUnsuitable'> {
  latitude: number;
  longitude: number;
  gpsAccuracyM: number;
  glareRatio: number;
  /** Notes another device's newer edit replaced (DATA_POLICY §4.5). */
  supersededNotes: string | null;
  temperatureC: number;
  temperatureSource: string;
  salinityPpt: number;
  salinitySource: string;
  fuClass: number;
  hueAngle: number;
  illumination: string;
  notes: string | null;
  photoStatus: string;
  photoUri: string | null;
  hsiModelVersion: string;
  opticsModelVersion: string;
  results: {
    speciesId: string;
    /** Local name ("Tilapia"); commonName is the English one. */
    name: string;
    commonName: string;
    siTemperature: number;
    siSalinity: number;
    rank: number;
    score: number;
    suitability: string;
    profileVersion: number;
    tied: boolean;
  }[];
}

export interface SurveyHistorySource {
  list(cursor?: SurveyHistoryCursor): Promise<{items: SurveyHistoryItem[]; next?: SurveyHistoryCursor}>;
  detail(id: string): Promise<SurveyHistoryDetail | null>;
  updateNotes(id: string, notes: string): Promise<string | null>;
  /** Clears the "replaced by a newer edit" notes. Local only: no revision change. */
  dismissSupersededNotes(id: string): Promise<void>;
  deleteSurvey(id: string, options: DeleteSurveyOptions): Promise<void>;
}

/** A source that opens the database on first use, for screens mounted before it is ready. */
export function openSurveyHistorySource(
  connect: () => Promise<Pick<DB, 'execute' | 'transaction'>>,
  activeOwnerUid: string,
): SurveyHistorySource {
  if (!activeOwnerUid.trim()) throw new Error('An active account is required');
  const ready = async () => createSurveyHistorySource(await connect(), activeOwnerUid);
  return {
    list: async cursor => (await ready()).list(cursor),
    detail: async id => (await ready()).detail(id),
    updateNotes: async (id, notes) => (await ready()).updateNotes(id, notes),
    dismissSupersededNotes: async id => (await ready()).dismissSupersededNotes(id),
    deleteSurvey: async (id, options) => (await ready()).deleteSurvey(id, options),
  };
}

export function createSurveyHistorySource(
  db: Pick<DB, 'execute' | 'transaction'>,
  activeOwnerUid: string,
): SurveyHistorySource {
  if (!activeOwnerUid.trim()) throw new Error('An active account is required');
  return {
    deleteSurvey: (id, options) => deleteSurveyV2(db, activeOwnerUid, id, options),
    async dismissSupersededNotes(id) {
      await db.execute(
        'UPDATE surveys SET superseded_notes = NULL WHERE owner_uid = ? AND survey_id = ?',
        [activeOwnerUid, id],
      );
    },
    async updateNotes(id, text) {
      const notes = text.trim() || null;
      if (notes !== null && Array.from(notes).length > 500) {
        throw new Error('Survey notes must be at most 500 characters');
      }
      await db.transaction(async tx => {
        const {rows} = await tx.execute(
          'SELECT notes FROM surveys WHERE owner_uid = ? AND survey_id = ?',
          [activeOwnerUid, id],
        );
        if (!rows[0]) throw new Error('Survey is unavailable');
        if (rows[0].notes === notes) return;
        const now = new Date().toISOString();
        await tx.execute(
          `UPDATE surveys
           SET notes = ?, notes_edited_at = ?, updated_at = ?, local_rev = local_rev + 1,
               sync_state = CASE WHEN sync_state = 'never' THEN 'never' ELSE 'pending' END
           WHERE owner_uid = ? AND survey_id = ?`,
          [notes, now, now, activeOwnerUid, id],
        );
      });
      return notes;
    },
    async list(cursor) {
      const nextPage = cursor
        ? 'AND (s.captured_at < ? OR (s.captured_at = ? AND s.survey_id > ?))'
        : '';
      const parameters = cursor ? [cursor.capturedAt, cursor.capturedAt, cursor.id] : [];
      const {rows} = await db.execute(
        `SELECT s.survey_id, s.captured_at, s.water_body_type, s.photo_status, s.photo_uri,
                s.sync_state, s.base_rev, p.local_name, p.common_name, r.species_id, r.suitability_class,
                (SELECT COUNT(*) FROM survey_recommendations AS u
                  WHERE u.survey_id = s.survey_id AND u.suitability_class != 'unsuitable') AS suitable_count
         FROM surveys AS s
         LEFT JOIN survey_recommendations AS r ON r.survey_id = s.survey_id AND r.rank = 1
         LEFT JOIN species_profiles AS p
           ON p.species_id = r.species_id AND p.profile_version = r.profile_version
         WHERE s.owner_uid = ? ${nextPage}
         ORDER BY s.captured_at DESC, s.survey_id ASC LIMIT ?`,
        [activeOwnerUid, ...parameters, pageSize + 1],
      );
      const items = rows.slice(0, pageSize).map(row => ({
        id: String(row.survey_id),
        capturedAt: String(row.captured_at),
        waterBodyType: String(row.water_body_type),
        photoStatus: String(row.photo_status),
        photoUri: typeof row.photo_uri === 'string' && row.photo_uri ? row.photo_uri : null,
        syncState: String(row.sync_state) as SyncState,
        restored: isRestored(row),
        top: row.suitability_class == null ? null : {
          speciesId: String(row.species_id),
          name: String(row.local_name || row.common_name),
          suitability: String(row.suitability_class),
        },
        allUnsuitable: row.suitability_class != null && Number(row.suitable_count) === 0,
      }));
      const last = items[items.length - 1];
      return {items, next: rows.length > pageSize ? {capturedAt: last.capturedAt, id: last.id} : undefined};
    },
    async detail(id) {
      let detail: SurveyHistoryDetail | null = null;
      await db.transaction(async tx => {
        const row = await getAssessmentV2(tx, activeOwnerUid, id);
        if (!row) return;
        const recommendations = await getAssessmentRecommendationsV2(tx, activeOwnerUid, id);
        detail = {
          id,
          capturedAt: String(row.captured_at),
          waterBodyType: String(row.water_body_type),
          latitude: Number(row.latitude),
          longitude: Number(row.longitude),
          gpsAccuracyM: Number(row.gps_accuracy_m),
          glareRatio: Number(row.glare_ratio),
          supersededNotes: typeof row.superseded_notes === 'string' && row.superseded_notes ? row.superseded_notes : null,
          syncState: String(row.sync_state) as SyncState,
          restored: isRestored(row),
          temperatureC: Number(row.water_temp_c),
          temperatureSource: String(row.water_temp_source),
          salinityPpt: Number(row.salinity_ppt),
          salinitySource: String(row.salinity_source),
          fuClass: Number(row.fu_class),
          hueAngle: Number(row.hue_angle),
          illumination: String(row.illumination),
          notes: typeof row.notes === 'string' ? row.notes : null,
          photoStatus: String(row.photo_status),
          photoUri: typeof row.photo_uri === 'string' ? row.photo_uri : null,
          hsiModelVersion: String(row.hsi_model_version),
          opticsModelVersion: String(row.optics_model_version),
          results: recommendations.map(result => ({
            speciesId: String(result.species_id),
            name: String(result.local_name || result.common_name),
            commonName: String(result.common_name),
            siTemperature: Number(result.si_temperature),
            siSalinity: Number(result.si_salinity),
            rank: Number(result.rank),
            score: Number(result.hsi_score),
            suitability: String(result.suitability_class),
            profileVersion: Number(result.profile_version),
            tied: result.tied === 1 || result.tied === true,
          })),
        };
      });
      return detail;
    },
  };
}
