/**
 * Survey history (#93): list, read, edit notes on and delete the active
 * account's saved surveys (DATA_POLICY §3.1, §4.2, §5.1).
 *
 * Every query filters on the active owner. A survey that is absent or belongs
 * to someone else reads as "not found" and is never changed.
 *
 * Saved assessments are immutable: notes and deletion are the only writes, and
 * neither touches a reading, score, class, rank or profile version.
 */

import type { DB, Transaction } from '@op-engineering/op-sqlite';
import { getAssessmentRecommendationsV2, getAssessmentV2 } from './readAssessmentsV2';

type Reader = Pick<Transaction, 'execute'>;
type Connection = Pick<DB, 'execute' | 'transaction'>;

export const NOTES_MAX_CHARS = 500;
export const HISTORY_PAGE_SIZE = 50;

export type SuitabilityCode = 'highly' | 'moderately' | 'marginally' | 'unsuitable';
export type SyncState = 'never' | 'pending' | 'syncing' | 'synced' | 'failed';
export type PhotoStatus = 'present' | 'missing' | 'not_backed_up';

export interface SurveySummary {
  surveyId: string;
  capturedAt: string;
  waterBodyType: 'pond' | 'river' | 'lake' | 'coastal';
  photoUri: string | null;
  photoStatus: PhotoStatus;
  syncState: SyncState;
  restored: boolean;
  /** Rank 1. Null only if the row has no recommendations, which save never allows. */
  top: { commonName: string; localName: string; suitabilityClass: SuitabilityCode } | null;
  /** Every species was unsuitable (DESIGN_SYSTEM §6 "All unsuitable"). */
  allUnsuitable: boolean;
}

export interface SurveyPage {
  items: SurveySummary[];
  hasMore: boolean;
}

export interface SurveyRecommendation {
  rank: number;
  tied: boolean;
  speciesId: string;
  profileVersion: number;
  commonName: string;
  localName: string;
  scientificName: string;
  siTemperature: number;
  siSalinity: number;
  hsiScore: number;
  suitabilityClass: SuitabilityCode;
}

export interface SurveyDetail {
  surveyId: string;
  capturedAt: string;
  latitude: number;
  longitude: number;
  gpsAccuracyM: number;
  photoUri: string | null;
  photoStatus: PhotoStatus;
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
  notesEditedAt: string | null;
  supersededNotes: string | null;
  syncState: SyncState;
  restored: boolean;
  recommendations: SurveyRecommendation[];
}

const str = (v: unknown) => (typeof v === 'string' ? v : String(v ?? ''));
const optStr = (v: unknown) => (typeof v === 'string' && v.length > 0 ? v : null);
const num = (v: unknown) => Number(v);

/** One page of the owner's surveys, newest first, with a stable tie-break. */
export async function listSurveyPage(
  db: Reader,
  ownerUid: string,
  { limit = HISTORY_PAGE_SIZE, offset = 0 }: { limit?: number; offset?: number } = {},
): Promise<SurveyPage> {
  const bounded = Math.max(1, Math.min(HISTORY_PAGE_SIZE, Math.floor(limit)));
  const { rows } = await db.execute(
    `SELECT s.survey_id, s.captured_at, s.water_body_type, s.photo_uri, s.photo_status,
            s.sync_state, s.base_rev,
            p.common_name, p.local_name, r.suitability_class,
            (SELECT COUNT(*) FROM survey_recommendations AS u
              WHERE u.survey_id = s.survey_id AND u.suitability_class != 'unsuitable') AS suitable_count
     FROM surveys AS s
     LEFT JOIN survey_recommendations AS r ON r.survey_id = s.survey_id AND r.rank = 1
     LEFT JOIN species_profiles AS p ON p.species_id = r.species_id AND p.profile_version = r.profile_version
     WHERE s.owner_uid = ?
     ORDER BY s.captured_at DESC, s.survey_id
     LIMIT ? OFFSET ?`,
    [ownerUid, bounded + 1, Math.max(0, Math.floor(offset))],
  );
  const items = rows.slice(0, bounded).map(row => ({
    surveyId: str(row.survey_id),
    capturedAt: str(row.captured_at),
    waterBodyType: str(row.water_body_type) as SurveySummary['waterBodyType'],
    photoUri: optStr(row.photo_uri),
    photoStatus: str(row.photo_status) as PhotoStatus,
    syncState: str(row.sync_state) as SyncState,
    restored: row.base_rev != null && row.photo_status === 'not_backed_up',
    top: row.suitability_class
      ? {
          commonName: str(row.common_name),
          localName: str(row.local_name),
          suitabilityClass: str(row.suitability_class) as SuitabilityCode,
        }
      : null,
    allUnsuitable: row.suitability_class != null && num(row.suitable_count) === 0,
  }));
  return { items, hasMore: rows.length > bounded };
}

/** A saved survey with its stored results, or null if it isn't the owner's. */
export async function getSurveyDetail(
  db: Reader,
  ownerUid: string,
  surveyId: string,
): Promise<SurveyDetail | null> {
  const row = await getAssessmentV2(db, ownerUid, surveyId);
  if (!row) return null;
  const recs = await getAssessmentRecommendationsV2(db, ownerUid, surveyId);
  return {
    surveyId: str(row.survey_id),
    capturedAt: str(row.captured_at),
    latitude: num(row.latitude),
    longitude: num(row.longitude),
    gpsAccuracyM: num(row.gps_accuracy_m),
    photoUri: optStr(row.photo_uri),
    photoStatus: str(row.photo_status) as PhotoStatus,
    fuClass: num(row.fu_class),
    hueAngle: num(row.hue_angle),
    illumination: str(row.illumination) as SurveyDetail['illumination'],
    glareRatio: num(row.glare_ratio),
    temperatureC: num(row.water_temp_c),
    temperatureSource: str(row.water_temp_source) as SurveyDetail['temperatureSource'],
    salinityPpt: num(row.salinity_ppt),
    salinitySource: str(row.salinity_source) as SurveyDetail['salinitySource'],
    waterBodyType: str(row.water_body_type) as SurveyDetail['waterBodyType'],
    hsiModelVersion: str(row.hsi_model_version),
    opticsModelVersion: str(row.optics_model_version),
    notes: optStr(row.notes),
    notesEditedAt: optStr(row.notes_edited_at),
    supersededNotes: optStr(row.superseded_notes),
    syncState: str(row.sync_state) as SyncState,
    restored: row.base_rev != null && row.photo_status === 'not_backed_up',
    recommendations: recs.map(r => ({
      rank: num(r.rank),
      tied: num(r.tied) === 1,
      speciesId: str(r.species_id),
      profileVersion: num(r.profile_version),
      commonName: str(r.common_name),
      localName: str(r.local_name),
      scientificName: str(r.scientific_name),
      siTemperature: num(r.si_temperature),
      siSalinity: num(r.si_salinity),
      hsiScore: num(r.hsi_score),
      suitabilityClass: str(r.suitability_class) as SuitabilityCode,
    })),
  };
}

export class NotesTooLongError extends Error {
  constructor() {
    super(`Survey notes must be at most ${NOTES_MAX_CHARS} characters`);
    this.name = 'NotesTooLongError';
  }
}

/** Trimmed notes, or null when empty. Counts characters, not UTF-16 units. */
export function normalizeNotes(input: string | null | undefined): string | null {
  const trimmed = (input ?? '').trim();
  if (!trimmed) return null;
  if (Array.from(trimmed).length > NOTES_MAX_CHARS) throw new NotesTooLongError();
  return trimmed;
}

export type NotesUpdate = { status: 'updated' | 'unchanged'; notes: string | null } | { status: 'notFound' };

/**
 * Replaces the notes of one owned survey. Bumps local_rev and marks it
 * pending (§4.2); a survey never uploaded stays 'never'. Readings and results
 * are not touched. Throws on a write failure, leaving the row unchanged.
 */
export async function updateSurveyNotes(
  db: Connection,
  ownerUid: string,
  surveyId: string,
  input: string | null,
  now: () => Date = () => new Date(),
): Promise<NotesUpdate> {
  const notes = normalizeNotes(input);
  let outcome: NotesUpdate = { status: 'notFound' };
  await db.transaction(async tx => {
    const { rows } = await tx.execute(
      'SELECT notes, base_rev, acked_rev FROM surveys WHERE owner_uid = ? AND survey_id = ?',
      [ownerUid, surveyId],
    );
    const row = rows[0];
    if (!row) return;
    if ((optStr(row.notes) ?? null) === notes) {
      outcome = { status: 'unchanged', notes };
      return;
    }
    const at = now().toISOString();
    const everUploaded = row.base_rev != null || num(row.acked_rev) > 0;
    await tx.execute(
      `UPDATE surveys
       SET notes = ?, notes_edited_at = ?, local_rev = local_rev + 1,
           sync_state = ?, updated_at = ?
       WHERE owner_uid = ? AND survey_id = ?`,
      [notes, at, everUploaded ? 'pending' : 'never', at, ownerUid, surveyId],
    );
    outcome = { status: 'updated', notes };
  });
  return outcome;
}

/** Clears the "replaced by a newer edit" note (§4.5 Dismiss). Local only, no revision. */
export async function dismissSupersededNotes(db: Connection, ownerUid: string, surveyId: string): Promise<void> {
  await db.execute(
    'UPDATE surveys SET superseded_notes = NULL WHERE owner_uid = ? AND survey_id = ?',
    [ownerUid, surveyId],
  );
}

export type DeleteOutcome =
  | { status: 'deleted'; photoUri: string | null; intentRecorded: boolean }
  | { status: 'notFound' };

/**
 * Deletes one owned survey and its results in one transaction (§5.1). Records
 * a deletion intent when backup was ever on for the account or the survey was
 * ever in the cloud, so the cloud copy is removed even after a restart.
 * The photo file is removed separately (removeSurveyPhoto); if that fails the
 * launch sweep deletes it, because no survey refers to it any more.
 */
export async function deleteSurvey(
  db: Connection,
  ownerUid: string,
  surveyId: string,
  { backupEverEnabled }: { backupEverEnabled: boolean },
  now: () => Date = () => new Date(),
): Promise<DeleteOutcome> {
  let outcome: DeleteOutcome = { status: 'notFound' };
  await db.transaction(async tx => {
    const { rows } = await tx.execute(
      'SELECT photo_uri, base_rev, acked_rev FROM surveys WHERE owner_uid = ? AND survey_id = ?',
      [ownerUid, surveyId],
    );
    const row = rows[0];
    if (!row) return;
    await tx.execute('DELETE FROM survey_recommendations WHERE survey_id = ?', [surveyId]);
    await tx.execute('DELETE FROM surveys WHERE owner_uid = ? AND survey_id = ?', [ownerUid, surveyId]);
    const intentRecorded = backupEverEnabled || row.base_rev != null || num(row.acked_rev) > 0;
    if (intentRecorded) {
      await tx.execute(
        `INSERT INTO deletion_intents (owner_uid, survey_id, deleted_at, state, attempts, last_error)
         VALUES (?, ?, ?, 'pending', 0, NULL)
         ON CONFLICT (owner_uid, survey_id) DO UPDATE SET state = 'pending'`,
        [ownerUid, surveyId, now().toISOString()],
      );
    }
    outcome = { status: 'deleted', photoUri: optStr(row.photo_uri), intentRecorded };
  });
  return outcome;
}

/** Deletion intents still waiting for the server, for the given owner only. */
export async function listDeletionIntents(db: Reader, ownerUid: string) {
  const { rows } = await db.execute(
    'SELECT survey_id, deleted_at, state, attempts FROM deletion_intents WHERE owner_uid = ? ORDER BY deleted_at',
    [ownerUid],
  );
  return rows.map(r => ({
    surveyId: str(r.survey_id),
    deletedAt: str(r.deleted_at),
    state: str(r.state),
    attempts: num(r.attempts),
  }));
}

/** True when another current or archived survey still points at this photo. */
export async function isPhotoReferenced(db: Reader, photoUri: string): Promise<boolean> {
  const { rows } = await db.execute('SELECT 1 FROM surveys WHERE photo_uri = ? LIMIT 1', [photoUri]);
  if (rows.length) return true;
  const archive = await db.execute(
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'legacy_v1_surveys'",
  );
  if (!archive.rows.length) return false;
  const legacy = await db.execute('SELECT 1 FROM legacy_v1_surveys WHERE photo_uri = ? LIMIT 1', [photoUri]);
  return legacy.rows.length > 0;
}
