/**
 * SQLite Database Service for Project ISDA
 * Uses @op-engineering/op-sqlite for embedded SQLite
 * Implements schema from PRD Section 6.3
 */

import { open } from '@op-engineering/op-sqlite';
import type { SpeciesProfile, Survey, SurveyRecommendation } from '../types/database';

const DB_NAME = 'isda.db';
const SCHEMA_VERSION = 1;

let db: ReturnType<typeof open> | null = null;

export const initDatabase = async (): Promise<void> => {
  if (db) return;

  db = open({ name: DB_NAME });

  // Enable foreign keys
  await db.execute('PRAGMA foreign_keys = ON;');

  // Create tables
  await createTables();

  // Run migrations if needed
  await runMigrations();

  // Seed species profiles if empty
  await seedSpeciesProfiles();
};

const createTables = async (): Promise<void> => {
  if (!db) throw new Error('Database not initialized');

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

const runMigrations = async (): Promise<void> => {
  if (!db) throw new Error('Database not initialized');

  // Get current schema version
  const result = await db.execute(
    'SELECT value FROM app_meta WHERE key = "schema_version";'
  );

  const currentVersion = result.rows.length > 0 ? parseInt(String(result.rows[0].value), 10) : 0;

  if (currentVersion < SCHEMA_VERSION) {
    // Migration logic would go here for future versions
    // For now, just set the version
    await db.execute(
      'INSERT OR REPLACE INTO app_meta (key, value) VALUES ("schema_version", ?);',
      [SCHEMA_VERSION.toString()]
    );
  }
};

const seedSpeciesProfiles = async (): Promise<void> => {
  if (!db) throw new Error('Database not initialized');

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
    'INSERT OR REPLACE INTO app_meta (key, value) VALUES ("seed_version", "1");'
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

/** Every photo a saved survey points at, for every account on this phone (photo clean-up, #90). */
export const listPhotoUris = async (): Promise<string[]> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute('SELECT photo_uri FROM surveys WHERE photo_uri IS NOT NULL;');
  return result.rows.map(row => String(row.photo_uri));
};

export const getSurvey = async (surveyId: string): Promise<Survey | null> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute(
    'SELECT * FROM surveys WHERE survey_id = ?;',
    [surveyId]
  );
  return result.rows.length > 0 ? (result.rows[0] as unknown as Survey) : null;
};

export const updateSurvey = async (survey: Partial<Survey> & { survey_id: string }): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  const fields = Object.keys(survey).filter(k => k !== 'survey_id');
  const values = fields.map(f => survey[f as keyof Survey]);
  const setClause = fields.map(f => `${f} = ?`).join(', ');

  await db.execute(
    `UPDATE surveys SET ${setClause}, updated_at = ? WHERE survey_id = ?;`,
    [...values.map(v => (v === undefined ? null : v)), new Date().toISOString(), survey.survey_id]
  );
};

export const createRecommendations = async (recommendations: SurveyRecommendation[]): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  for (const rec of recommendations) {
    await db.execute(
      `INSERT INTO survey_recommendations (
        rec_id, survey_id, species_id, hsi_score, suitability_class, rank
      ) VALUES (?, ?, ?, ?, ?, ?);`,
      [rec.rec_id, rec.survey_id, rec.species_id, rec.hsi_score, rec.suitability_class, rec.rank]
    );
  }
};

export const getRecommendations = async (surveyId: string): Promise<SurveyRecommendation[]> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute(
    `SELECT sr.*, sp.common_name, sp.local_name, sp.scientific_name
     FROM survey_recommendations sr
     JOIN species_profiles sp ON sr.species_id = sp.species_id
     WHERE sr.survey_id = ?
     ORDER BY sr.rank;`,
    [surveyId]
  );
  return result.rows as unknown as (SurveyRecommendation & { common_name: string; local_name: string; scientific_name: string })[];
};

export const getPendingSurveys = async (ownerUid: string): Promise<Survey[]> => {
  if (!db) throw new Error('Database not initialized');
  const result = await db.execute(
    'SELECT * FROM surveys WHERE owner_uid = ? AND sync_status = "pending" ORDER BY captured_at;',
    [ownerUid]
  );
  return result.rows as unknown as Survey[];
};

export const markSurveySynced = async (surveyId: string): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  await db.execute(
    'UPDATE surveys SET sync_status = "synced", updated_at = ? WHERE survey_id = ?;',
    [new Date().toISOString(), surveyId]
  );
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
  if (db) {
    await db.close();
    db = null;
  }
};