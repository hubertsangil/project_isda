/**
 * One account's data on this phone (#97, DATA_POLICY §1.3, §6.3, §6.5).
 *
 * Every query is scoped to the owner ID, so one account's controls never touch
 * another account's surveys on a shared phone.
 */

import { getDatabase, listPhotoUris } from './database';
import { sweepOrphans } from './capture/photoStore';

export interface LocalDataSummary {
  /** Surveys this account has saved on this phone. */
  surveys: number;
  /** Saved changes and deletions the cloud has not acknowledged. */
  unsynced: number;
}

export async function summarizeLocalData(ownerUid: string): Promise<LocalDataSummary> {
  const db = await getDatabase();
  const surveys = await db.execute(
    "SELECT COUNT(*) AS total, SUM(CASE WHEN sync_state = 'synced' THEN 0 ELSE 1 END) AS unsynced FROM surveys WHERE owner_uid = ?",
    [ownerUid],
  );
  const intents = await db.execute('SELECT COUNT(*) AS count FROM deletion_intents WHERE owner_uid = ?', [ownerUid]);
  return {
    surveys: Number(surveys.rows[0]?.total ?? 0),
    unsynced: Number(surveys.rows[0]?.unsynced ?? 0) + Number(intents.rows[0]?.count ?? 0),
  };
}

/**
 * After cloud backups were cleared (§6.3): every survey becomes never-uploaded
 * and deletion intents are dropped, since nothing is left in the cloud to delete.
 * Local records are otherwise unchanged.
 */
export async function resetSyncAfterClear(ownerUid: string): Promise<void> {
  const db = await getDatabase();
  await db.transaction(async tx => {
    await tx.execute(
      "UPDATE surveys SET sync_state = 'never', acked_rev = 0, base_rev = NULL WHERE owner_uid = ?",
      [ownerUid],
    );
    await tx.execute('DELETE FROM deletion_intents WHERE owner_uid = ?', [ownerUid]);
  });
}

/**
 * "Remove from this phone" (§1.3): deletes the account's surveys, results,
 * deletion intents and per-account metadata in one transaction, then the photos
 * no survey refers to any more. A photo that fails to delete is no longer
 * referenced, so the launch clean-up removes it later.
 */
export async function removeLocalAccountData(ownerUid: string): Promise<void> {
  const db = await getDatabase();
  await db.transaction(async tx => {
    // survey_recommendations cascade from surveys (foreign_keys is on).
    await tx.execute('DELETE FROM surveys WHERE owner_uid = ?', [ownerUid]);
    await tx.execute('DELETE FROM deletion_intents WHERE owner_uid = ?', [ownerUid]);
    await tx.execute('DELETE FROM account_meta WHERE owner_uid = ?', [ownerUid]);
  });
  try {
    await sweepOrphans(await listPhotoUris());
  } catch {
    // Retried at the next launch.
  }
}
