/**
 * Survey history, notes and deletion on a real SQLite engine (jest/sqliteStub).
 */
import { closeDatabase, getDatabase, listPhotoUris } from '../database';
import { scoreAndSaveAssessmentV2 } from '../scoreAssessmentV2';
import { createSurveyHistorySource, openSurveyHistorySource } from '../surveyHistoryV2';

const sqlite = require('../../../jest/sqliteStub');

jest.mock('@op-engineering/op-sqlite', () => require('../../../jest/sqliteStub').opSqlite);

const A = 'owner-a';
const B = 'owner-b';
let recId = 0;

const surveyId = (n: number) => `${n.toString(16).padStart(8, '0')}-0000-4000-8000-000000000000`;
const photoOf = (n: number) => `/data/captures/photos/${surveyId(n)}.jpg`;

async function save(owner: string, n: number, photoUri = photoOf(n)) {
  await scoreAndSaveAssessmentV2(await getDatabase(), owner, {
    surveyId: surveyId(n),
    // One minute apart, newest last.
    capturedAt: new Date(Date.UTC(2026, 11, 7, 0, n)).toISOString(),
    latitude: 14.58,
    longitude: 121.05,
    gpsAccuracyM: 8,
    photoUri,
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
    notes: 'First notes',
  }, () => `rec-${++recId}`);
}

beforeEach(() => sqlite.reset());
afterEach(() => closeDatabase());

test('lists only the active account’s surveys, newest first, a page at a time', async () => {
  for (let n = 1; n <= 27; n += 1) await save(A, n);
  await save(B, 99);
  const history = openSurveyHistorySource(getDatabase, A);

  const first = await history.list();
  expect(first.items).toHaveLength(25);
  expect(first.items[0].id).toBe(surveyId(27));
  expect(first.next).toEqual({capturedAt: first.items[24].capturedAt, id: first.items[24].id});

  const second = await history.list(first.next);
  expect(second.items.map(item => item.id)).toEqual([surveyId(2), surveyId(1)]);
  expect(second.next).toBeUndefined();
  expect([...first.items, ...second.items].some(item => item.id === surveyId(99))).toBe(false);
});

test('shows saved detail to its owner only', async () => {
  await save(A, 1);
  const db = await getDatabase();
  const detail = await createSurveyHistorySource(db, A).detail(surveyId(1));
  expect(detail).toMatchObject({notes: 'First notes', temperatureSource: 'assumed', hsiModelVersion: 'hsi-ts-1'});
  expect(detail?.results.map(result => result.rank)).toEqual([1, 2, 3, 4, 5]);
  expect(await createSurveyHistorySource(db, B).detail(surveyId(1))).toBeNull();
});

test('edits trimmed notes without changing the saved results', async () => {
  await save(A, 1);
  const db = await getDatabase();
  const history = createSurveyHistorySource(db, A);
  const before = await history.detail(surveyId(1));

  expect(await history.updateNotes(surveyId(1), '  Water looked greener  ')).toBe('Water looked greener');
  const after = await history.detail(surveyId(1));
  expect(after?.notes).toBe('Water looked greener');
  expect(after?.results).toEqual(before?.results);
  expect(sqlite.scalar('SELECT local_rev FROM surveys WHERE survey_id = ?', surveyId(1))).toBe(2);

  await expect(history.updateNotes(surveyId(1), 'x'.repeat(501))).rejects.toThrow('500');
  await expect(createSurveyHistorySource(db, B).updateNotes(surveyId(1), 'Not mine')).rejects.toThrow();
  expect((await history.detail(surveyId(1)))?.notes).toBe('Water looked greener');
});

test('deletes a survey and its results, keeping a deletion intent only after backup', async () => {
  const shared = photoOf(50);
  await save(A, 1, shared);
  await save(A, 2);
  await save(B, 3, shared);
  const db = await getDatabase();
  const history = createSurveyHistorySource(db, A);

  await expect(createSurveyHistorySource(db, B).deleteSurvey(surveyId(1), {backupEverEnabled: true})).rejects.toThrow();
  await history.deleteSurvey(surveyId(1), {backupEverEnabled: false});
  expect(await history.detail(surveyId(1))).toBeNull();
  expect(sqlite.scalar('SELECT COUNT(*) FROM survey_recommendations WHERE survey_id = ?', surveyId(1))).toBe(0);
  expect(sqlite.scalar('SELECT COUNT(*) FROM deletion_intents')).toBe(0);
  // Another account's survey still uses the photo, so the launch clean-up keeps it.
  expect(await listPhotoUris()).toContain(shared);

  sqlite.exec(`INSERT INTO account_meta VALUES ('${A}', 'backup_enabled', 'true')`);
  await history.deleteSurvey(surveyId(2), {backupEverEnabled: false});
  expect(sqlite.scalar('SELECT state FROM deletion_intents WHERE survey_id = ?', surveyId(2))).toBe('pending');
  // Nothing refers to this photo any more, so the launch clean-up removes it.
  expect(await listPhotoUris()).not.toContain(photoOf(2));
});

test('deleting after backup was turned on keeps an intent, with nothing in account_meta', async () => {
  // Backup settings live in BackupService's store, so the screen passes them in.
  await save(A, 1);
  const history = createSurveyHistorySource(await getDatabase(), A);
  await history.deleteSurvey(surveyId(1), {backupEverEnabled: true});
  expect(sqlite.scalar('SELECT COUNT(*) FROM account_meta')).toBe(0);
  expect(sqlite.scalar('SELECT state FROM deletion_intents WHERE owner_uid = ? AND survey_id = ?', A, surveyId(1))).toBe('pending');
});

test('a survey that was in the cloud keeps an intent even with backup off', async () => {
  await save(A, 1);
  sqlite.exec(`UPDATE surveys SET base_rev = 2, acked_rev = 1, sync_state = 'synced' WHERE survey_id = '${surveyId(1)}'`);
  await createSurveyHistorySource(await getDatabase(), A).deleteSurvey(surveyId(1), {backupEverEnabled: false});
  expect(sqlite.scalar('SELECT COUNT(*) FROM deletion_intents WHERE survey_id = ?', surveyId(1))).toBe(1);
});

test('rows carry the saved result and backup state; restored surveys are marked', async () => {
  await save(A, 1);
  await save(A, 2);
  sqlite.exec(`UPDATE surveys SET photo_status = 'not_backed_up', photo_uri = NULL, base_rev = 1, acked_rev = 1,
    sync_state = 'synced' WHERE survey_id = '${surveyId(1)}'`);
  const {items} = await createSurveyHistorySource(await getDatabase(), A).list();
  const [fresh, restored] = items;
  expect(fresh).toMatchObject({syncState: 'never', restored: false, photoStatus: 'present', allUnsuitable: false});
  expect(fresh.top).toEqual({speciesId: expect.any(String), name: expect.any(String), suitability: expect.any(String)});
  expect(restored).toMatchObject({syncState: 'synced', restored: true, photoUri: null});
});

test('superseded notes show in detail and can be dismissed by their owner only', async () => {
  await save(A, 1);
  sqlite.exec(`UPDATE surveys SET superseded_notes = 'Older notes' WHERE survey_id = '${surveyId(1)}'`);
  const db = await getDatabase();
  const history = createSurveyHistorySource(db, A);
  const before = sqlite.scalar('SELECT local_rev FROM surveys WHERE survey_id = ?', surveyId(1));
  expect((await history.detail(surveyId(1)))?.supersededNotes).toBe('Older notes');
  await createSurveyHistorySource(db, B).dismissSupersededNotes(surveyId(1));
  expect((await history.detail(surveyId(1)))?.supersededNotes).toBe('Older notes');
  await history.dismissSupersededNotes(surveyId(1));
  expect((await history.detail(surveyId(1)))?.supersededNotes).toBeNull();
  expect(sqlite.scalar('SELECT local_rev FROM surveys WHERE survey_id = ?', surveyId(1))).toBe(before);
});
