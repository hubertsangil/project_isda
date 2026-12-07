import type { Transaction } from '@op-engineering/op-sqlite';
import { createSchemaV2 } from './createSchemaV2';
import { migrateV1ToV2 } from './migrateV1ToV2';
import { seedProfilesV2 } from './seedProfilesV2';

type SchemaTransaction = Pick<Transaction, 'execute'>;

async function createAndSeed(tx: SchemaTransaction): Promise<void> {
  await createSchemaV2(tx);
  await seedProfilesV2(tx);
}

/** Call within a transaction with foreign keys enabled. */
export async function initializeSchemaV2(tx: SchemaTransaction): Promise<void> {
  const meta = await tx.execute(
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'app_meta'",
  );
  if (meta.rows.length === 0) {
    await createAndSeed(tx);
    await tx.execute("INSERT INTO app_meta (key, value) VALUES ('schema_version', '2')");
    return;
  }

  const result = await tx.execute("SELECT value FROM app_meta WHERE key = 'schema_version'");
  const value = String(result.rows[0]?.value);
  const version = Number(value);
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(version)) {
    throw new Error('Invalid local database schema version');
  }
  if (version > 2) {
    throw new Error('This data was made by a newer version of Linaw');
  }
  if (version === 1) {
    await migrateV1ToV2(tx, createAndSeed);
    return;
  }
  // Pre-release v2 databases were created before this table existed.
  await tx.execute(`
    CREATE TABLE IF NOT EXISTS survey_photo_cleanup (
      owner_uid TEXT NOT NULL,
      photo_path TEXT NOT NULL,
      PRIMARY KEY (owner_uid, photo_path)
    );
  `);
}
