/**
 * The local SQLite database (schema v2).
 *
 * Opens isda.db once per launch. Creating the v2 schema, or migrating a v1
 * database (its tables are kept as legacy_v1_*), runs in one transaction, so
 * an interrupted start leaves the previous schema untouched.
 */

import { open, type DB } from '@op-engineering/op-sqlite';
import { initializeSchemaV2 } from './initializeSchemaV2';
import { listReferencedPhotoUris } from './referencedPhotoUris';

const DB_NAME = 'isda.db';

let db: DB | null = null;
let opening: Promise<DB> | null = null;

/** The open v2 database. Concurrent callers share one open. */
export function getDatabase(): Promise<DB> {
  if (db) return Promise.resolve(db);
  opening ??= openDatabase().finally(() => {
    opening = null;
  });
  return opening;
}

async function openDatabase(): Promise<DB> {
  const connection = open({ name: DB_NAME });
  try {
    await connection.execute('PRAGMA foreign_keys = ON;');
    await connection.transaction(tx => initializeSchemaV2(tx));
    db = connection;
    return connection;
  } catch (error) {
    connection.close();
    throw error;
  }
}

export async function initDatabase(): Promise<void> {
  await getDatabase();
}

/** How many surveys the account has saved on this phone. */
export async function countSurveys(ownerUid: string): Promise<number> {
  const connection = await getDatabase();
  const { rows } = await connection.execute(
    'SELECT COUNT(*) AS count FROM surveys WHERE owner_uid = ?',
    [ownerUid],
  );
  return Number(rows[0]?.count ?? 0);
}

/** Every photo a current or archived survey still refers to, across accounts. */
export async function listPhotoUris(): Promise<string[]> {
  return listReferencedPhotoUris(await getDatabase());
}

export async function closeDatabase(): Promise<void> {
  await opening?.catch(() => undefined);
  if (db) {
    db.close();
    db = null;
  }
}
