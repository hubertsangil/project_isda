import type { Transaction } from '@op-engineering/op-sqlite';
import { listReferencedPhotoUris } from './referencedPhotoUris';

function fixture(hasArchive: boolean, failArchive = false) {
  const execute: jest.MockedFunction<Transaction['execute']> = jest.fn(async (sql: string) => {
    const table = sql.split('FROM ')[1].split(' ')[0];
    const paths = {
      surveys: [{photo_uri: '/captures/photos/current.jpg'}, {photo_uri: '/captures/photos/shared.jpg'}],
      sqlite_master: hasArchive ? [{exists: 1}] : [],
      legacy_v1_surveys: [{photo_uri: '/captures/photos/archived.jpg'}, {photo_uri: '/captures/photos/shared.jpg'}],
    };
    if (table === 'legacy_v1_surveys' && failArchive) throw new Error('Could not read archive');
    return {rows: paths[table as keyof typeof paths], rowsAffected: 0};
  });
  const transaction = jest.fn(async (callback: (tx: Transaction) => Promise<void>) => {
    const finish = () => ({rows: [], rowsAffected: 0});
    await callback({execute, commit: finish, rollback: finish});
  });
  return {execute, transaction};
}

test('protects current and archived photos using one SQLite snapshot', async () => {
  const db = fixture(true);
  await expect(listReferencedPhotoUris(db)).resolves.toEqual([
    '/captures/photos/current.jpg', '/captures/photos/shared.jpg', '/captures/photos/archived.jpg',
  ]);
  expect(db.transaction).toHaveBeenCalledTimes(1);
});

test('supports databases with no legacy archive', async () => {
  const db = fixture(false);
  await expect(listReferencedPhotoUris(db)).resolves.toEqual([
    '/captures/photos/current.jpg', '/captures/photos/shared.jpg',
  ]);
  expect(db.execute).toHaveBeenCalledTimes(2);
});

test('fails rather than handing cleanup a partial reference set', async () => {
  await expect(listReferencedPhotoUris(fixture(true, true))).rejects.toThrow('Could not read archive');
});
