/**
 * SQLite Database Service for Project ISDA
 * Uses @op-engineering/op-sqlite for embedded SQLite
 * Implements schema from PRD Section 6.3
 */

import { open, type Transaction } from '@op-engineering/op-sqlite';
import type { SpeciesProfile, Survey, SurveyRecommendation } from '../types/database';
import { listReferencedPhotoUris } from './referencedPhotoUris';

const DB_NAME = 'isda.db';
const SCHEMA_VERSION = 1;

type QueryExecutor = Pick<Transaction, 'execute'>;
let db: ReturnType<typeof open> | null = null;
let initialization: Promise<void> | null = null;

export const initDatabase = async (): Promise<void> => {
  if (db) return;
  initialization ??= initialize().finally(() => {
    initialization = null;
  });
  await initialization;
};

const initialize = async (): Promise<void> => {
  const connection = open({name: DB_NAME});
  try {
    await connection.execute('PRAGMA foreign_keys = ON;');
    await connection.transaction(async tx => {
      const currentVersion = await readSchemaVersion(tx);
      if (currentVersion > SCHEMA_VERSION) {
        throw new Error('This data was made by a newer version of Linaw');
      }
      await createTables(tx);
      await runMigrations(tx, currentVersion);
      await seedSpeciesProfiles(tx);
    });
    db = connection;
  } catch (error) {
    connection.close();
    throw error;
  }
};

const createTables = async (db: QueryExecutor): Promise<void> => {

  // Species profiles table (local cache of cloud master)
  await db.execute(`
    CREATE TABLE IF NOT EXISTS species_profiles (
      species_id TEXT PRIMARY KEY,
      common_name TEXT NOT NULL,
      local_name TEXT NOT NULL,
      scientific_name TEXT NOT NULL,
      temp_opt_min REAL NOT NULL,
      temp_opt_max REAL NOT NULL,
      temp_tol_min REAL NOT NULL,
      temp_tol_max REAL NOT NULL,
      salinity_opt_min REAL NOT NULL,
      salinity_opt_max REAL NOT NULL,
      salinity_tol_min REAL NOT NULL,
      salinity_tol_max REAL NOT NULL,
      fu_opt_min INTEGER NOT NULL,
      fu_opt_max INTEGER NOT NULL,
      fu_max INTEGER NOT NULL,
      turbidity_max INTEGER NOT NULL,
      profile_version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );
  `);

  // Surveys table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS surveys (
      survey_id TEXT PRIMARY KEY,
      owner_uid TEXT NOT NULL,
      captured_at TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      gps_accuracy_m REAL NOT NULL,
      photo_uri TEXT NOT NULL,
      fu_index INTEGER,
      hue_angle REAL,
      turbidity_index INTEGER,
      glare_ratio REAL,
      water_temp_c REAL,
      salinity_ppt REAL,
      water_body_type TEXT,
      notes TEXT,
      sync_status TEXT NOT NULL DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced')),
      updated_at TEXT NOT NULL
    );
  `);

  // Survey recommendations table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS survey_recommendations (
      rec_id TEXT PRIMARY KEY,
      survey_id TEXT NOT NULL,
      species_id TEXT NOT NULL,
      hsi_score REAL NOT NULL CHECK (hsi_score >= 0 AND hsi_score <= 1),
      suitability_class TEXT NOT NULL CHECK (suitability_class IN ('Excellent', 'Good', 'Fair', 'Poor')),
      rank INTEGER NOT NULL CHECK (rank >= 1 AND rank <= 5),
      FOREIGN KEY (survey_id) REFERENCES surveys(survey_id) ON DELETE CASCADE,
      FOREIGN KEY (species_id) REFERENCES species_profiles(species_id) ON DELETE CASCADE,
      UNIQUE(survey_id, species_id)
    );
  `);

  // App metadata table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Create indexes for performance
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_surveys_owner_uid ON surveys(owner_uid);`);
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_surveys_sync_status ON surveys(sync_status);`);
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_surveys_captured_at ON surveys(captured_at DESC);`);
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_recommendations_survey_id ON survey_recommendations(survey_id);`);
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_recommendations_species_id ON survey_recommendations(species_id);`);
};

const readSchemaVersion = async (db: QueryExecutor): Promise<number> => {
  const meta = await db.execute(
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'app_meta';",
  );
  if (meta.rows.length === 0) return 0;
  const result = await db.execute(
    `SELECT value FROM app_meta WHERE key = 'schema_version';`
  );
  if (result.rows.length === 0) return 0;

  const value = result.rows[0].value;
  const version = Number(value);
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(version)) {
    throw new Error('Invalid local database schema version');
  }
  return version;
};

const runMigrations = async (db: QueryExecutor, currentVersion: number): Promise<void> => {

  if (currentVersion < SCHEMA_VERSION) {
    // Migration logic would go here for future versions
    // For now, just set the version
    await db.execute(
      `INSERT OR REPLACE INTO app_meta (key, value) VALUES ('schema_version', ?);`,
      [SCHEMA_VERSION.toString()]
    );
  }
};

const seedSpeciesProfiles = async (db: QueryExecutor): Promise<void> => {

  // Check if already seeded
  const result = await db.execute('SELECT COUNT(*) as count FROM species_profiles;');
  if (Number(result.rows[0]?.count ?? 0) > 0) return;

  // Seed data for 5 target species from PRD
  const species: SpeciesProfile[] = [
    {
      species_id: 'tilapia_nile',
      common_name: 'Nile Tilapia',
      local_name: 'Tilapia',
      scientific_name: 'Oreochromis niloticus',
      temp_opt_min: 25,
      temp_opt_max: 30,
      temp_tol_min: 15,
      temp_tol_max: 35,
      salinity_opt_min: 0,
      salinity_opt_max: 5,
      salinity_tol_min: 0,
      salinity_tol_max: 15,
      fu_opt_min: 10,
      fu_opt_max: 15,
      fu_max: 18,
      turbidity_max: 50,
      profile_version: 1,
      updated_at: new Date().toISOString(),
    },
    {
      species_id: 'milkfish',
      common_name: 'Milkfish (Bangus)',
      local_name: 'Bangus',
      scientific_name: 'Chanos chanos',
      temp_opt_min: 26,
      temp_opt_max: 32,
      temp_tol_min: 20,
      temp_tol_max: 35,
      salinity_opt_min: 10,
      salinity_opt_max: 30,
      salinity_tol_min: 0,
      salinity_tol_max: 35,
      fu_opt_min: 8,
      fu_opt_max: 14,
      fu_max: 16,
      turbidity_max: 40,
      profile_version: 1,
      updated_at: new Date().toISOString(),
    },
    {
      species_id: 'catfish_african',
      common_name: 'African Catfish (Hito)',
      local_name: 'Hito',
      scientific_name: 'Clarias gariepinus',
      temp_opt_min: 25,
      temp_opt_max: 30,
      temp_tol_min: 18,
      temp_tol_max: 35,
      salinity_opt_min: 0,
      salinity_opt_max: 10,
      salinity_tol_min: 0,
      salinity_tol_max: 15,
      fu_opt_min: 12,
      fu_opt_max: 18,
      fu_max: 21,
      turbidity_max: 80,
      profile_version: 1,
      updated_at: new Date().toISOString(),
    },
    {
      species_id: 'snakehead_striped',
      common_name: 'Striped Snakehead (Dalag)',
      local_name: 'Dalag',
      scientific_name: 'Channa striata',
      temp_opt_min: 24,
      temp_opt_max: 30,
      temp_tol_min: 15,
      temp_tol_max: 35,
      salinity_opt_min: 0,
      salinity_opt_max: 5,
      salinity_tol_min: 0,
      salinity_tol_max: 10,
      fu_opt_min: 11,
      fu_opt_max: 17,
      fu_max: 20,
      turbidity_max: 60,
      profile_version: 1,
      updated_at: new Date().toISOString(),
    },
    {
      species_id: 'carp_common',
      common_name: 'Common Carp',
      local_name: 'Carpa',
      scientific_name: 'Cyprinus carpio',
      temp_opt_min: 20,
      temp_opt_max: 28,
      temp_tol_min: 10,
      temp_tol_max: 32,
      salinity_opt_min: 0,
      salinity_opt_max: 5,
      salinity_tol_min: 0,
      salinity_tol_max: 10,
      fu_opt_min: 9,
      fu_opt_max: 15,
      fu_max: 18,
      turbidity_max: 70,
      profile_version: 1,
      updated_at: new Date().toISOString(),
    },
  ];

  // Insert species profiles
  for (const s of species) {
    await db.execute(
      `INSERT INTO species_profiles (
        species_id, common_name, local_name, scientific_name,
        temp_opt_min, temp_opt_max, temp_tol_min, temp_tol_max,
        salinity_opt_min, salinity_opt_max, salinity_tol_min, salinity_tol_max,
        fu_opt_min, fu_opt_max, fu_max, turbidity_max,
        profile_version, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        s.species_id, s.common_name, s.local_name, s.scientific_name,
        s.temp_opt_min, s.temp_opt_max, s.temp_tol_min, s.temp_tol_max,
        s.salinity_opt_min, s.salinity_opt_max, s.salinity_tol_min, s.salinity_tol_max,
        s.fu_opt_min, s.fu_opt_max, s.fu_max, s.turbidity_max,
        s.profile_version, s.updated_at,
      ]
    );
  }

  // Set seed version
  await db.execute(
    `INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seed_version', '1');`
  );
};

// Repository functions

export const getSpeciesProfiles = async (): Promise<SpeciesProfile[]> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute('SELECT * FROM species_profiles ORDER BY common_name;');
  return result.rows as unknown as SpeciesProfile[];
};

export const getSpeciesProfile = async (speciesId: string): Promise<SpeciesProfile | null> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute(
    'SELECT * FROM species_profiles WHERE species_id = ?;',
    [speciesId]
  );
  return result.rows.length > 0 ? (result.rows[0] as unknown as SpeciesProfile) : null;
};

export const createSurvey = async (survey: Survey): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  await insertSurvey(db, survey);
};

const insertSurvey = async (db: QueryExecutor, survey: Survey): Promise<void> => {
  await db.execute(
    `INSERT INTO surveys (
      survey_id, owner_uid, captured_at, latitude, longitude,
      gps_accuracy_m, photo_uri, fu_index, hue_angle, turbidity_index,
      glare_ratio, water_temp_c, salinity_ppt, water_body_type,
      notes, sync_status, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      survey.survey_id, survey.owner_uid, survey.captured_at,
      survey.latitude, survey.longitude, survey.gps_accuracy_m,
      survey.photo_uri, survey.fu_index, survey.hue_angle,
      survey.turbidity_index, survey.glare_ratio, survey.water_temp_c,
      survey.salinity_ppt, survey.water_body_type, survey.notes,
      survey.sync_status, survey.updated_at,
    ]
  );
};

export const getSurveys = async (ownerUid: string): Promise<Survey[]> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute(
    'SELECT * FROM surveys WHERE owner_uid = ? ORDER BY captured_at DESC;',
    [ownerUid]
  );
  return result.rows as unknown as Survey[];
};

export const getSurvey = async (surveyId: string, ownerUid: string): Promise<Survey | null> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute(
    'SELECT * FROM surveys WHERE survey_id = ? AND owner_uid = ?;',
    [surveyId, ownerUid]
  );
  return result.rows.length > 0 ? (result.rows[0] as unknown as Survey) : null;
};

export const updateSurveyNotes = async (
  surveyId: string,
  ownerUid: string,
  notes: string,
): Promise<boolean> => {
  if (!db) throw new Error('Database not initialized');
  const trimmed = normalizeNotes(notes);

  const result = await db.execute(
    `UPDATE surveys
     SET notes = ?, sync_status = 'pending', updated_at = ?
     WHERE survey_id = ? AND owner_uid = ?
     RETURNING survey_id;`,
    [trimmed, new Date().toISOString(), surveyId, ownerUid],
  );
  return result.rows.length > 0;
};

export const createRecommendations = async (recommendations: SurveyRecommendation[]): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  await insertRecommendations(db, recommendations);
};

const insertRecommendations = async (
  db: QueryExecutor,
  recommendations: readonly SurveyRecommendation[],
): Promise<void> => {
  for (const rec of recommendations) {
    await db.execute(
      `INSERT INTO survey_recommendations (
        rec_id, survey_id, species_id, hsi_score, suitability_class, rank
      ) VALUES (?, ?, ?, ?, ?, ?);`,
      [rec.rec_id, rec.survey_id, rec.species_id, rec.hsi_score, rec.suitability_class, rec.rank]
    );
  }
};

const normalizeNotes = (notes: string): string => {
  const trimmed = notes.trim();
  if (Array.from(trimmed).length > 500) {
    throw new Error('Survey notes must be at most 500 characters');
  }
  return trimmed;
};

export const saveAssessment = async (
  ownerUid: string,
  survey: Survey,
  recommendations: readonly SurveyRecommendation[],
): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  if (!ownerUid.trim() || survey.owner_uid !== ownerUid) {
    throw new Error('Assessment owner must match the active account');
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(survey.survey_id)) {
    throw new Error('Assessment requires a version 4 survey UUID');
  }
  const capturedAt = new Date(survey.captured_at);
  if (
    !Number.isFinite(capturedAt.getTime()) ||
    (capturedAt.toISOString() !== survey.captured_at &&
      capturedAt.toISOString().replace('.000Z', 'Z') !== survey.captured_at)
  ) {
    throw new Error('Assessment requires a valid UTC capture timestamp');
  }
  const inRange = (value: number | null, min: number, max: number) =>
    value !== null && Number.isFinite(value) && value >= min && value <= max;
  if (
    !survey.photo_uri.trim() ||
    !inRange(survey.latitude, -90, 90) ||
    !inRange(survey.longitude, -180, 180) ||
    !inRange(survey.gps_accuracy_m, 0, 20) ||
    !Number.isInteger(survey.fu_index) ||
    !inRange(survey.fu_index, 1, 21) ||
    !inRange(survey.hue_angle, 21, 230) ||
    !inRange(survey.glare_ratio, 0, 0.4) ||
    !inRange(survey.water_temp_c, 0, 45) ||
    !inRange(survey.salinity_ppt, 0, 40) ||
    !['pond', 'river', 'lake', 'coastal'].some(type => type === survey.water_body_type)
  ) {
    throw new Error('Assessment requires a valid photo reference, location and readings');
  }
  if (
    recommendations.length !== 5 ||
    new Set(recommendations.map(result => result.species_id)).size !== 5 ||
    new Set(recommendations.map(result => result.rank)).size !== 5 ||
    recommendations.some(result =>
      result.survey_id !== survey.survey_id ||
      !Number.isInteger(result.rank) || result.rank < 1 || result.rank > 5 ||
      !Number.isFinite(result.hsi_score) || result.hsi_score < 0 || result.hsi_score > 1
    )
  ) {
    throw new Error('Assessment requires five distinct ranked recommendations');
  }

  const pendingSurvey: Survey = {
    ...survey,
    captured_at: capturedAt.toISOString(),
    notes: survey.notes === null ? null : normalizeNotes(survey.notes),
    sync_status: 'pending',
    updated_at: new Date().toISOString(),
  };
  const results = recommendations.map(result => ({...result}));
  await db.transaction(async tx => {
    await insertSurvey(tx, pendingSurvey);
    await insertRecommendations(tx, results);
  });
};

export const getRecommendations = async (
  surveyId: string,
  ownerUid: string,
): Promise<SurveyRecommendation[]> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute(
    `SELECT sr.*, sp.common_name, sp.local_name, sp.scientific_name
     FROM survey_recommendations sr
     JOIN surveys s ON sr.survey_id = s.survey_id
     JOIN species_profiles sp ON sr.species_id = sp.species_id
     WHERE sr.survey_id = ? AND s.owner_uid = ?
     ORDER BY sr.rank;`,
    [surveyId, ownerUid]
  );
  return result.rows as unknown as (SurveyRecommendation & { common_name: string; local_name: string; scientific_name: string })[];
};

export const getPendingSurveys = async (ownerUid: string): Promise<Survey[]> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute(
    `SELECT * FROM surveys WHERE owner_uid = ? AND sync_status = 'pending' ORDER BY captured_at;`,
    [ownerUid]
  );
  return result.rows as unknown as Survey[];
};

export const markSurveySynced = async (
  surveyId: string,
  ownerUid: string,
  uploadedAtVersion: string,
): Promise<boolean> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute(
    `UPDATE surveys SET sync_status = 'synced'
     WHERE survey_id = ? AND owner_uid = ? AND updated_at = ?
       AND sync_status = 'pending'
     RETURNING survey_id;`,
    [surveyId, ownerUid, uploadedAtVersion],
  );
  return result.rows.length > 0;
};

export const getAppMeta = async (key: string): Promise<string | null> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute('SELECT value FROM app_meta WHERE key = ?;', [key]);
  return result.rows.length > 0 && result.rows[0].value != null ? String(result.rows[0].value) : null;
};

export const setAppMeta = async (key: string, value: string): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  await db.execute(
    'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?);',
    [key, value]
  );
};

export const closeDatabase = async (): Promise<void> => {
  await initialization;
  if (db) {
    db.close();
    db = null;
  }
};

export const listPhotoUris = async (): Promise<string[]> => {
  if (!db) throw new Error('Database not initialized');
  return listReferencedPhotoUris(db);
};
