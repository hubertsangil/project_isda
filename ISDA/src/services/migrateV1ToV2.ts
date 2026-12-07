import type { Transaction } from '@op-engineering/op-sqlite';

type MigrationTransaction = Pick<Transaction, 'execute'>;

const v1Tables = [
  'species_profiles',
  'surveys',
  'survey_recommendations',
  'app_meta',
] as const;

/** Run inside the startup transaction, before creating any v2 tables. */
export async function migrateV1ToV2(
  tx: MigrationTransaction,
  createAndSeedV2: (tx: MigrationTransaction) => Promise<void>,
): Promise<void> {
  for (const table of v1Tables) {
    await tx.execute(`ALTER TABLE ${table} RENAME TO legacy_v1_${table}`);
  }

  // The v2 schema must use distinct index names. SQLite retains legacy index names.
  await createAndSeedV2(tx);
  await tx.execute(
    'INSERT INTO app_meta (key, value) VALUES (?, ?)',
    ['schema_version', '2'],
  );
}
