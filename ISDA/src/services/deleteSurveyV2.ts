import type { DB } from '@op-engineering/op-sqlite';

export interface DeleteSurveyOptions {
  /**
   * Backup was ever turned on for this account on this phone. The backup setting
   * lives in BackupService's per-account store, not in SQLite, so the caller
   * passes it in (DATA_POLICY §5.1).
   */
  backupEverEnabled: boolean;
}

/**
 * Deletes one of the active account's surveys and its results in one transaction.
 * If the account has ever used cloud backup, or the survey was ever in the
 * cloud, a deletion intent is kept so the backup copy is deleted the next time
 * the app connects. account_meta is checked too, for when backup settings move
 * there.
 *
 * The photo file is not touched here: once no survey refers to it, the launch
 * clean-up (services/capture/cleanUp) removes it and its metadata, retrying at
 * every launch until it succeeds. Photos another survey still refers to,
 * including archived v1 surveys, are kept.
 */
export async function deleteSurveyV2(
  db: Pick<DB, 'transaction'>,
  ownerUid: string,
  surveyId: string,
  {backupEverEnabled}: DeleteSurveyOptions,
): Promise<void> {
  await db.transaction(async tx => {
    const {rows} = await tx.execute(
      `SELECT base_rev, EXISTS (
         SELECT 1 FROM account_meta WHERE owner_uid = ?
         AND (key = 'backup_epoch' OR (key IN ('backup_enabled', 'backup_ever_enabled') AND value = 'true'))
       ) AS has_backup_history
       FROM surveys WHERE owner_uid = ? AND survey_id = ?`,
      [ownerUid, ownerUid, surveyId],
    );
    const survey = rows[0];
    if (!survey) throw new Error('Survey is unavailable');

    if (backupEverEnabled || survey.base_rev !== null || Number(survey.has_backup_history) === 1) {
      await tx.execute(
        `INSERT INTO deletion_intents (owner_uid, survey_id, deleted_at, state)
         VALUES (?, ?, ?, 'pending') ON CONFLICT (owner_uid, survey_id) DO NOTHING`,
        [ownerUid, surveyId, new Date().toISOString()],
      );
    }

    await tx.execute('DELETE FROM surveys WHERE owner_uid = ? AND survey_id = ?', [ownerUid, surveyId]);
  });
}
