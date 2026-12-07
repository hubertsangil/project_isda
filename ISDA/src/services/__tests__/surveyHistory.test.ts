/**
 * Survey history (#93) on a real SQLite engine (node:sqlite), through the same
 * op-sqlite stand-in as database.test.ts.
 */
import { closeDatabase, getDatabase } from '../database';
import { scoreAndSaveAssessmentV2 } from '../scoreAssessmentV2';
import {
  HISTORY_PAGE_SIZE,
  NOTES_MAX_CHARS,
  NotesTooLongError,
  deleteSurvey,
  dismissSupersededNotes,
  getSurveyDetail,
  isPhotoReferenced,
  listDeletionIntents,
  listSurveyPage,
  normalizeNotes,
  updateSurveyNotes,
} from '../surveyHistory';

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

const A = 'owner-a';
const B = 'owner-b';
let seq = 0;

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

async function save(owner: string, n: number, capturedAt: string, extra: { temperatureC?: number } = {}) {
  const db = await getDatabase();
  const surveyId = uuid(n);
  await scoreAndSaveAssessmentV2(db, owner, {
    surveyId,
    capturedAt,
    latitude: 14.58,
    longitude: 121.05,
    gpsAccuracyM: 8,
    photoUri: `/data/captures/photos/${surveyId}.jpg`,
    fuClass: 9,
    hueAngle: 105,
    illumination: 'sunny',
    glareRatio: 0.1,
    temperatureC: extra.temperatureC ?? 28,
    temperatureSource: extra.temperatureC === undefined ? 'assumed' : 'measured',
    salinityPpt: 0,
    salinitySource: 'assumed',
    waterBodyType: 'pond',
    opticsModelVersion: 'optics-wacodi-1',
    notes: null,
  }, () => `rec-${++seq}`);
  return surveyId;
}

const rows = (sql: string, ...params: unknown[]) => engine.current!.prepare(sql).all(...params);

beforeEach(() => {
  engine.current = new DatabaseSync(':memory:');
});

afterEach(async () => {
  await closeDatabase();
  engine.current?.close();
});

test('the list shows only the active owner’s surveys, newest first, with a stable order', async () => {
  const older = await save(A, 1, '2026-12-01T00:00:00.000Z');
  const tieB = await save(A, 3, '2026-12-05T00:00:00.000Z');
  const tieA = await save(A, 2, '2026-12-05T00:00:00.000Z');
  await save(B, 4, '2026-12-06T00:00:00.000Z');
  const db = await getDatabase();

  const page = await listSurveyPage(db, A);
  expect(page.items.map(i => i.surveyId)).toEqual([tieA, tieB, older]);
  expect(page.hasMore).toBe(false);
  expect(page.items[0].top).toEqual(expect.objectContaining({ localName: expect.any(String) }));
  expect(page.items[0].syncState).toBe('never');
  expect((await listSurveyPage(db, 'nobody')).items).toEqual([]);
});

test('the list loads in bounded pages', async () => {
  for (let i = 1; i <= HISTORY_PAGE_SIZE + 2; i++) {
    await save(A, i, new Date(Date.UTC(2026, 10, 1, 0, i)).toISOString());
  }
  const db = await getDatabase();
  const first = await listSurveyPage(db, A, { limit: 1000 });
  expect(first.items).toHaveLength(HISTORY_PAGE_SIZE);
  expect(first.hasMore).toBe(true);
  const second = await listSurveyPage(db, A, { offset: first.items.length });
  expect(second.items).toHaveLength(2);
  expect(second.hasMore).toBe(false);
});

test('detail returns the stored readings, results and provenance only to the owner', async () => {
  const id = await save(A, 1, '2026-12-07T02:00:00.000Z');
  const db = await getDatabase();
  const detail = await getSurveyDetail(db, A, id);
  expect(detail).toEqual(expect.objectContaining({
    surveyId: id,
    temperatureC: 28,
    temperatureSource: 'assumed',
    hsiModelVersion: 'hsi-ts-1',
    opticsModelVersion: 'optics-wacodi-1',
    photoStatus: 'present',
  }));
  expect(detail!.recommendations.map(r => r.rank)).toEqual([1, 2, 3, 4, 5]);
  expect(detail!.recommendations.every(r => r.profileVersion > 0)).toBe(true);

  expect(await getSurveyDetail(db, B, id)).toBeNull();
  expect(await getSurveyDetail(db, A, uuid(999))).toBeNull();
});

test('a missing photo is reported, not hidden', async () => {
  const id = await save(A, 1, '2026-12-07T02:00:00.000Z');
  engine.current!.exec(`UPDATE surveys SET photo_status = 'not_backed_up', photo_uri = NULL, base_rev = 1 WHERE survey_id = '${id}'`);
  const db = await getDatabase();
  const detail = await getSurveyDetail(db, A, id);
  expect(detail).toEqual(expect.objectContaining({ photoUri: null, photoStatus: 'not_backed_up', restored: true }));
  const [row] = (await listSurveyPage(db, A)).items;
  expect(row.restored).toBe(true);
});

test('notes are trimmed, capped at 500 characters and counted by character', () => {
  expect(normalizeNotes('  hello  ')).toBe('hello');
  expect(normalizeNotes('   ')).toBeNull();
  expect(normalizeNotes(null)).toBeNull();
  // 500 emoji are 1000 UTF-16 units but 500 characters.
  expect(normalizeNotes('🐟'.repeat(NOTES_MAX_CHARS))).toHaveLength(NOTES_MAX_CHARS * 2);
  expect(() => normalizeNotes('a'.repeat(NOTES_MAX_CHARS + 1))).toThrow(NotesTooLongError);
});

test('editing notes bumps the revision and never touches the assessment', async () => {
  const id = await save(A, 1, '2026-12-07T02:00:00.000Z');
  const db = await getDatabase();
  const before = rows('SELECT * FROM survey_recommendations WHERE survey_id = ? ORDER BY rank', id);
  const [surveyBefore] = rows('SELECT * FROM surveys WHERE survey_id = ?', id);

  const at = new Date('2026-12-07T03:00:00.000Z');
  expect(await updateSurveyNotes(db, A, id, '  Murky after rain ', () => at)).toEqual({ status: 'updated', notes: 'Murky after rain' });
  const [after] = rows('SELECT * FROM surveys WHERE survey_id = ?', id);
  expect(after).toEqual({
    ...surveyBefore,
    notes: 'Murky after rain',
    notes_edited_at: at.toISOString(),
    local_rev: 2,
    sync_state: 'never',
    updated_at: at.toISOString(),
  });
  expect(rows('SELECT * FROM survey_recommendations WHERE survey_id = ? ORDER BY rank', id)).toEqual(before);

  // Same text again: nothing to write.
  expect(await updateSurveyNotes(db, A, id, 'Murky after rain')).toEqual({ status: 'unchanged', notes: 'Murky after rain' });
  expect(rows('SELECT local_rev FROM surveys WHERE survey_id = ?', id)[0].local_rev).toBe(2);
});

test('a note edit on an uploaded survey becomes pending', async () => {
  const id = await save(A, 1, '2026-12-07T02:00:00.000Z');
  engine.current!.exec(`UPDATE surveys SET acked_rev = 1, base_rev = 1, sync_state = 'synced' WHERE survey_id = '${id}'`);
  const db = await getDatabase();
  await updateSurveyNotes(db, A, id, 'checked');
  expect(rows('SELECT local_rev, acked_rev, sync_state FROM surveys WHERE survey_id = ?', id)[0])
    .toEqual({ local_rev: 2, acked_rev: 1, sync_state: 'pending' });
});

test('another owner cannot edit notes, and an overlong note changes nothing', async () => {
  const id = await save(A, 1, '2026-12-07T02:00:00.000Z');
  const db = await getDatabase();
  expect(await updateSurveyNotes(db, B, id, 'not mine')).toEqual({ status: 'notFound' });
  await expect(updateSurveyNotes(db, A, id, 'x'.repeat(501))).rejects.toThrow(NotesTooLongError);
  expect(rows('SELECT notes, local_rev FROM surveys WHERE survey_id = ?', id)[0]).toEqual({ notes: null, local_rev: 1 });
});

test('a failed write rolls back and leaves the notes as they were', async () => {
  const id = await save(A, 1, '2026-12-07T02:00:00.000Z');
  const db = await getDatabase();
  const failing = {
    execute: db.execute,
    transaction: (work: Parameters<typeof db.transaction>[0]) =>
      db.transaction(async tx => {
        await work({
          ...tx,
          execute: async (sql: string, params?: unknown[]) => {
            if (/^\s*UPDATE/i.test(sql)) throw new Error('disk full');
            return tx.execute(sql, params as never);
          },
        } as typeof tx);
      }),
  };
  await expect(updateSurveyNotes(failing as never, A, id, 'lost?')).rejects.toThrow('disk full');
  expect(rows('SELECT notes, local_rev FROM surveys WHERE survey_id = ?', id)[0]).toEqual({ notes: null, local_rev: 1 });
});

test('dismissing superseded notes clears only that field', async () => {
  const id = await save(A, 1, '2026-12-07T02:00:00.000Z');
  engine.current!.exec(`UPDATE surveys SET superseded_notes = 'old' WHERE survey_id = '${id}'`);
  const db = await getDatabase();
  await dismissSupersededNotes(db, B, id);
  expect((await getSurveyDetail(db, A, id))!.supersededNotes).toBe('old');
  await dismissSupersededNotes(db, A, id);
  expect((await getSurveyDetail(db, A, id))!.supersededNotes).toBeNull();
});

test('deleting removes the survey and its results; a never-backed-up survey leaves no intent', async () => {
  const id = await save(A, 1, '2026-12-07T02:00:00.000Z');
  const keep = await save(A, 2, '2026-12-07T03:00:00.000Z');
  const db = await getDatabase();
  expect(await deleteSurvey(db, A, id, { backupEverEnabled: false })).toEqual({
    status: 'deleted',
    photoUri: `/data/captures/photos/${id}.jpg`,
    intentRecorded: false,
  });
  expect(await getSurveyDetail(db, A, id)).toBeNull();
  expect(rows('SELECT COUNT(*) AS n FROM survey_recommendations WHERE survey_id = ?', id)[0].n).toBe(0);
  expect(await listDeletionIntents(db, A)).toEqual([]);
  expect((await listSurveyPage(db, A)).items.map(i => i.surveyId)).toEqual([keep]);
  expect(await isPhotoReferenced(db, `/data/captures/photos/${id}.jpg`)).toBe(false);
  expect(await isPhotoReferenced(db, `/data/captures/photos/${keep}.jpg`)).toBe(true);
});

test('deleting with backup on, or a survey already in the cloud, keeps a durable intent', async () => {
  const local = await save(A, 1, '2026-12-07T02:00:00.000Z');
  const cloud = await save(A, 2, '2026-12-07T03:00:00.000Z');
  engine.current!.exec(`UPDATE surveys SET base_rev = 3, acked_rev = 1, sync_state = 'synced' WHERE survey_id = '${cloud}'`);
  const db = await getDatabase();
  const at = new Date('2026-12-07T04:00:00.000Z');

  expect(await deleteSurvey(db, A, local, { backupEverEnabled: true }, () => at)).toEqual(expect.objectContaining({ intentRecorded: true }));
  expect(await deleteSurvey(db, A, cloud, { backupEverEnabled: false }, () => at)).toEqual(expect.objectContaining({ intentRecorded: true }));

  // Survives a restart: reopen the database.
  await closeDatabase();
  const reopened = await getDatabase();
  expect(await listDeletionIntents(reopened, A)).toEqual([
    { surveyId: local, deletedAt: at.toISOString(), state: 'pending', attempts: 0 },
    { surveyId: cloud, deletedAt: at.toISOString(), state: 'pending', attempts: 0 },
  ]);
  expect(await listDeletionIntents(reopened, B)).toEqual([]);
});

test('another owner cannot delete a survey, and an unknown ID changes nothing', async () => {
  const id = await save(A, 1, '2026-12-07T02:00:00.000Z');
  const db = await getDatabase();
  expect(await deleteSurvey(db, B, id, { backupEverEnabled: true })).toEqual({ status: 'notFound' });
  expect(await deleteSurvey(db, A, uuid(999), { backupEverEnabled: true })).toEqual({ status: 'notFound' });
  expect(await getSurveyDetail(db, A, id)).not.toBeNull();
  expect(rows('SELECT COUNT(*) AS n FROM deletion_intents')[0].n).toBe(0);
});
