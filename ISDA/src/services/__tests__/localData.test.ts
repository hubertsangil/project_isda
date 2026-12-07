/**
 * One account's local data (#97) on a real SQLite engine: summary counts,
 * the reset after cloud backups are cleared, and "remove from this phone",
 * each scoped to its owner.
 */
import { closeDatabase, countSurveys, getDatabase } from '../database';
import { scoreAndSaveAssessmentV2 } from '../scoreAssessmentV2';
import { removeLocalAccountData, resetSyncAfterClear, summarizeLocalData } from '../localData';
import { sweepOrphans } from '../capture/photoStore';

jest.mock('../capture/photoStore', () => ({ sweepOrphans: jest.fn(async () => ({ deleted: [], failed: [] })) }));

type Row = Record<string, unknown>;
interface Sqlite {
  exec(sql: string): void;
  prepare(sql: string): { all(...params: unknown[]): Row[]; run(...params: unknown[]): unknown };
  close(): void;
}

const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (path: string) => Sqlite };
const engine: { current: Sqlite | null } = { current: null };

jest.mock('@op-engineering/op-sqlite', () => {
  const returnsRows = (sql: string) => /^\s*(SELECT|PRAGMA|WITH)\b/i.test(sql) || /\bRETURNING\b/i.test(sql);
  const execute = async (sql: string, params: unknown[] = []) => {
    const statement = engine.current!.prepare(sql);
    if (returnsRows(sql)) return { rows: statement.all(...params).map(row => ({ ...row })) };
    statement.run(...params);
    return { rows: [] };
  };
  return {
    open: () => ({
      execute,
      transaction: async (work: (tx: { execute: typeof execute }) => Promise<void>) => {
        engine.current!.exec('BEGIN');
        try {
          await work({ execute });
          engine.current!.exec('COMMIT');
        } catch (error) {
          engine.current!.exec('ROLLBACK');
          throw error;
        }
      },
      close: () => undefined,
    }),
  };
});

const ANA = 'owner-ana';
const BEN = 'owner-ben';

beforeEach(() => {
  engine.current = new DatabaseSync(':memory:');
});

afterEach(async () => {
  await closeDatabase();
  engine.current?.close();
});

function scalar(sql: string, ...params: unknown[]): unknown {
  return Object.values(engine.current!.prepare(sql).all(...params)[0] ?? {})[0];
}

let nextId = 0;
async function save(owner: string, surveyId: string): Promise<void> {
  await scoreAndSaveAssessmentV2(await getDatabase(), owner, {
    surveyId,
    capturedAt: '2026-12-07T02:00:00.000Z',
    latitude: 14.58,
    longitude: 121.05,
    gpsAccuracyM: 8,
    photoUri: `/data/captures/photos/${surveyId}.jpg`,
    fuClass: 9,
    hueAngle: 105,
    illumination: 'sunny',
    glareRatio: 0.1,
    temperatureC: 28,
    temperatureSource: 'assumed',
    salinityPpt: 0,
    salinitySource: 'assumed',
    waterBodyType: 'pond',
    opticsModelVersion: 'optics-wacodi-1',
    notes: null,
  }, () => `rec-${++nextId}`);
}

const A1 = '3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a41';
const A2 = '3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a42';
const B1 = '3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a43';

async function seed(): Promise<void> {
  await save(ANA, A1);
  await save(ANA, A2);
  await save(BEN, B1);
  const db = await getDatabase();
  await db.execute("UPDATE surveys SET sync_state = 'synced', acked_rev = local_rev WHERE survey_id = ?", [A1]);
  await db.execute(
    "INSERT INTO deletion_intents (owner_uid, survey_id, deleted_at, state) VALUES (?, 'gone', '2026-12-07T03:00:00.000Z', 'pending')",
    [ANA],
  );
  await db.execute("INSERT INTO account_meta (owner_uid, key, value) VALUES (?, 'backup_epoch', '2'), (?, 'backup_epoch', '5')", [ANA, BEN]);
}

test('the summary counts surveys and unacknowledged changes for one owner only', async () => {
  await seed();
  expect(await summarizeLocalData(ANA)).toEqual({ surveys: 2, unsynced: 2 });
  expect(await summarizeLocalData(BEN)).toEqual({ surveys: 1, unsynced: 1 });
  expect(await summarizeLocalData('nobody')).toEqual({ surveys: 0, unsynced: 0 });
});

test('after a clear, the owner’s surveys are never-uploaded and intents are dropped; others untouched', async () => {
  await seed();
  await resetSyncAfterClear(ANA);
  expect(scalar("SELECT COUNT(*) FROM surveys WHERE owner_uid = ? AND sync_state = 'never' AND acked_rev = 0", ANA)).toBe(2);
  expect(scalar('SELECT COUNT(*) FROM deletion_intents WHERE owner_uid = ?', ANA)).toBe(0);
  expect(await countSurveys(ANA)).toBe(2);
  expect(await summarizeLocalData(BEN)).toEqual({ surveys: 1, unsynced: 1 });
});

test('remove from this phone deletes the owner’s surveys, results, intents and metadata, then sweeps photos', async () => {
  await seed();
  await removeLocalAccountData(ANA);
  expect(await countSurveys(ANA)).toBe(0);
  expect(scalar('SELECT COUNT(*) FROM survey_recommendations WHERE survey_id IN (?, ?)', A1, A2)).toBe(0);
  expect(scalar('SELECT COUNT(*) FROM deletion_intents WHERE owner_uid = ?', ANA)).toBe(0);
  expect(scalar('SELECT COUNT(*) FROM account_meta WHERE owner_uid = ?', ANA)).toBe(0);
  // Ben's data is still there, and his photo is still referenced, so the sweep keeps it.
  expect(await countSurveys(BEN)).toBe(1);
  expect(scalar('SELECT COUNT(*) FROM survey_recommendations WHERE survey_id = ?', B1)).toBe(5);
  expect(scalar('SELECT COUNT(*) FROM account_meta WHERE owner_uid = ?', BEN)).toBe(1);
  expect(sweepOrphans).toHaveBeenCalledWith(['/data/captures/photos/' + B1 + '.jpg']);
});

test('a failed photo sweep doesn’t fail the removal', async () => {
  await seed();
  (sweepOrphans as jest.Mock).mockRejectedValueOnce(new Error('disk'));
  await expect(removeLocalAccountData(ANA)).resolves.toBeUndefined();
  expect(await countSurveys(ANA)).toBe(0);
});
