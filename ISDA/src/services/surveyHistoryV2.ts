import type { DB } from '@op-engineering/op-sqlite';
import { getAssessmentRecommendationsV2, getAssessmentV2 } from './readAssessmentsV2';
import { deleteSurveyV2 } from './deleteSurveyV2';

const pageSize = 25;

export interface SurveyHistoryCursor {
  capturedAt: string;
  id: string;
}

export interface SurveyHistoryItem extends SurveyHistoryCursor {
  waterBodyType: string;
}

export interface SurveyHistoryDetail extends SurveyHistoryItem {
  latitude: number;
  longitude: number;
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
    name: string;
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
  deleteSurvey(id: string): Promise<void>;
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
    deleteSurvey: async id => (await ready()).deleteSurvey(id),
  };
}

export function createSurveyHistorySource(
  db: Pick<DB, 'execute' | 'transaction'>,
  activeOwnerUid: string,
): SurveyHistorySource {
  if (!activeOwnerUid.trim()) throw new Error('An active account is required');
  return {
    deleteSurvey: id => deleteSurveyV2(db, activeOwnerUid, id),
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
        ? 'AND (captured_at < ? OR (captured_at = ? AND survey_id > ?))'
        : '';
      const parameters = cursor ? [cursor.capturedAt, cursor.capturedAt, cursor.id] : [];
      const {rows} = await db.execute(
        `SELECT survey_id, captured_at, water_body_type FROM surveys
         WHERE owner_uid = ? ${nextPage}
         ORDER BY captured_at DESC, survey_id ASC LIMIT ?`,
        [activeOwnerUid, ...parameters, pageSize + 1],
      );
      const items = rows.slice(0, pageSize).map(row => ({
        id: String(row.survey_id),
        capturedAt: String(row.captured_at),
        waterBodyType: String(row.water_body_type),
      }));
      return {items, next: rows.length > pageSize ? items[items.length - 1] : undefined};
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
            name: String(result.common_name),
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
