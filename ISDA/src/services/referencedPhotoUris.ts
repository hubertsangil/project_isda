import type { DB } from '@op-engineering/op-sqlite';

/** Read the full device-wide reference set before an orphan sweep. */
export async function listReferencedPhotoUris(db: Pick<DB, 'transaction'>): Promise<string[]> {
  const paths = new Set<string>();
  await db.transaction(async tx => {
    const current = await tx.execute('SELECT photo_uri FROM surveys WHERE photo_uri IS NOT NULL');
    const archive = await tx.execute(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'legacy_v1_surveys'",
    );
    const legacy = archive.rows.length
      ? await tx.execute('SELECT photo_uri FROM legacy_v1_surveys WHERE photo_uri IS NOT NULL')
      : null;

    for (const row of [...current.rows, ...(legacy?.rows ?? [])]) {
      if (typeof row.photo_uri === 'string' && row.photo_uri) paths.add(row.photo_uri);
    }
  });
  return [...paths];
}
