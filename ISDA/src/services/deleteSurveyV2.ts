import type { DB } from '@op-engineering/op-sqlite';

export async function deleteSurveyV2(
  db: Pick<DB, 'transaction'>,
  ownerUid: string,
  surveyId: string,
): Promise<void> {
  await db.transaction(async tx => {
    const {rows} = await tx.execute(
      `SELECT photo_uri, base_rev, EXISTS (
         SELECT 1 FROM account_meta WHERE owner_uid = ?
         AND (key = 'backup_epoch' OR (key IN ('backup_enabled', 'backup_ever_enabled') AND value = 'true'))
       ) AS has_backup_history
       FROM surveys WHERE owner_uid = ? AND survey_id = ?`,
      [ownerUid, ownerUid, surveyId],
    );
    const survey = rows[0];
    if (!survey) throw new Error('Survey is unavailable');

    if (survey.base_rev !== null || Number(survey.has_backup_history) === 1) {
      await tx.execute(
        `INSERT INTO deletion_intents (owner_uid, survey_id, deleted_at, state)
         VALUES (?, ?, ?, 'pending') ON CONFLICT (owner_uid, survey_id) DO NOTHING`,
        [ownerUid, surveyId, new Date().toISOString()],
      );
    }

    const path = typeof survey.photo_uri === 'string' ? survey.photo_uri.replace(/^file:\/\//, '') : '';
    if (path.startsWith('/')) {
      await tx.execute(
        `INSERT INTO survey_photo_cleanup (owner_uid, photo_path) VALUES (?, ?)
         ON CONFLICT (owner_uid, photo_path) DO NOTHING`,
        [ownerUid, path],
      );
    }

    await tx.execute('DELETE FROM surveys WHERE owner_uid = ? AND survey_id = ?', [ownerUid, surveyId]);
  });
}

export async function retrySurveyPhotoCleanupV2(
  db: Pick<DB, 'execute' | 'transaction'>,
  ownerUid: string,
  removeManagedPhoto: (path: string) => Promise<void>,
): Promise<void> {
  const {rows} = await db.execute(
    'SELECT photo_path FROM survey_photo_cleanup WHERE owner_uid = ? ORDER BY photo_path',
    [ownerUid],
  );
  for (const row of rows) {
    const path = String(row.photo_path);
    await db.transaction(async tx => {
      const paths = [path, `file://${path}`];
      const current = await tx.execute('SELECT 1 FROM surveys WHERE photo_uri IN (?, ?) LIMIT 1', paths);
      if (current.rows.length) return;
      const archive = await tx.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'legacy_v1_surveys'",
      );
      if (archive.rows.length) {
        const legacy = await tx.execute('SELECT 1 FROM legacy_v1_surveys WHERE photo_uri IN (?, ?) LIMIT 1', paths);
        if (legacy.rows.length) return;
      }
      try {
        // The photo store validates its managed path and treats an absent file as success.
        await removeManagedPhoto(path);
      } catch {
        return;
      }
      await tx.execute('DELETE FROM survey_photo_cleanup WHERE owner_uid = ? AND photo_path = ?', [ownerUid, path]);
    });
  }
}
