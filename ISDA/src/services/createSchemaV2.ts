import type { Transaction } from '@op-engineering/op-sqlite';

export async function createSchemaV2(tx: Pick<Transaction, 'execute'>): Promise<void> {
  await tx.execute(`
    CREATE TABLE species_profiles (
      species_id TEXT NOT NULL,
      profile_version INTEGER NOT NULL CHECK (profile_version > 0),
      common_name TEXT NOT NULL,
      local_name TEXT NOT NULL,
      scientific_name TEXT NOT NULL,
      temperature_breakpoints TEXT NOT NULL,
      salinity_breakpoints TEXT NOT NULL,
      citations TEXT NOT NULL,
      published_at TEXT NOT NULL,
      retired_at TEXT,
      is_current INTEGER NOT NULL CHECK (is_current IN (0, 1)),
      CHECK (is_current = 0 OR retired_at IS NULL),
      PRIMARY KEY (species_id, profile_version)
    );
  `);
  await tx.execute(`
    CREATE UNIQUE INDEX idx_v2_profiles_current
    ON species_profiles(species_id) WHERE is_current = 1;
  `);

  await tx.execute(`
    CREATE TABLE surveys (
      survey_id TEXT NOT NULL PRIMARY KEY,
      owner_uid TEXT NOT NULL,
      captured_at TEXT NOT NULL,
      latitude REAL NOT NULL CHECK (latitude BETWEEN -90 AND 90),
      longitude REAL NOT NULL CHECK (longitude BETWEEN -180 AND 180),
      gps_accuracy_m REAL NOT NULL CHECK (gps_accuracy_m >= 0),
      photo_uri TEXT,
      photo_status TEXT NOT NULL CHECK (photo_status IN ('present', 'missing', 'not_backed_up')),
      fu_class INTEGER NOT NULL CHECK (fu_class BETWEEN 1 AND 21),
      hue_angle REAL NOT NULL CHECK (hue_angle BETWEEN 0 AND 360),
      illumination TEXT NOT NULL CHECK (illumination IN ('sunny', 'overcast')),
      glare_ratio REAL NOT NULL CHECK (glare_ratio BETWEEN 0 AND 1),
      water_temp_c REAL NOT NULL CHECK (water_temp_c BETWEEN 0 AND 45),
      water_temp_source TEXT NOT NULL CHECK (water_temp_source IN ('measured', 'assumed')),
      salinity_ppt REAL NOT NULL CHECK (salinity_ppt BETWEEN 0 AND 40),
      salinity_source TEXT NOT NULL CHECK (salinity_source IN ('measured', 'assumed')),
      water_body_type TEXT NOT NULL CHECK (water_body_type IN ('pond', 'river', 'lake', 'coastal')),
      hsi_model_version TEXT NOT NULL,
      optics_model_version TEXT NOT NULL,
      notes TEXT,
      notes_edited_at TEXT,
      superseded_notes TEXT,
      local_rev INTEGER NOT NULL CHECK (local_rev >= 1),
      acked_rev INTEGER NOT NULL CHECK (acked_rev BETWEEN 0 AND local_rev),
      base_rev INTEGER CHECK (base_rev >= 1),
      sync_state TEXT NOT NULL CHECK (sync_state IN ('never', 'pending', 'syncing', 'synced', 'failed')),
      updated_at TEXT NOT NULL,
      CHECK (photo_status != 'present' OR (photo_uri IS NOT NULL AND length(photo_uri) > 0)),
      CHECK (water_temp_source != 'assumed' OR water_temp_c = 28),
      CHECK (salinity_source != 'assumed' OR salinity_ppt = 0)
    );
  `);
  await tx.execute(`
    CREATE INDEX idx_v2_surveys_owner_capture ON surveys(owner_uid, captured_at DESC);
  `);
  await tx.execute(`
    CREATE INDEX idx_v2_surveys_owner_sync ON surveys(owner_uid, sync_state);
  `);

  await tx.execute(`
    CREATE TABLE survey_recommendations (
      rec_id TEXT NOT NULL PRIMARY KEY,
      survey_id TEXT NOT NULL REFERENCES surveys(survey_id) ON DELETE CASCADE,
      species_id TEXT NOT NULL,
      profile_version INTEGER NOT NULL,
      si_temperature REAL NOT NULL CHECK (si_temperature BETWEEN 0 AND 1),
      si_salinity REAL NOT NULL CHECK (si_salinity BETWEEN 0 AND 1),
      hsi_score REAL NOT NULL CHECK (hsi_score BETWEEN 0 AND 1),
      suitability_class TEXT NOT NULL
        CHECK (suitability_class IN ('highly', 'moderately', 'marginally', 'unsuitable')),
      rank INTEGER NOT NULL CHECK (rank BETWEEN 1 AND 5),
      tied INTEGER NOT NULL CHECK (tied IN (0, 1)),
      FOREIGN KEY (species_id, profile_version) REFERENCES species_profiles(species_id, profile_version),
      UNIQUE (survey_id, species_id)
    );
  `);
  await tx.execute(`
    CREATE INDEX idx_v2_recommendations_profile
    ON survey_recommendations(species_id, profile_version);
  `);

  await tx.execute(`
    CREATE TABLE deletion_intents (
      owner_uid TEXT NOT NULL,
      survey_id TEXT NOT NULL,
      deleted_at TEXT NOT NULL,
      state TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
      last_error TEXT,
      PRIMARY KEY (owner_uid, survey_id)
    );
  `);
  await tx.execute(`
    CREATE TABLE survey_photo_cleanup (
      owner_uid TEXT NOT NULL,
      photo_path TEXT NOT NULL,
      PRIMARY KEY (owner_uid, photo_path)
    );
  `);
  await tx.execute(`
    CREATE TABLE account_meta (
      owner_uid TEXT NOT NULL,
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      PRIMARY KEY (owner_uid, key)
    );
  `);
  await tx.execute(`
    CREATE TABLE app_meta (
      key TEXT NOT NULL PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}
