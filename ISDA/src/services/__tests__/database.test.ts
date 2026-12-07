/**
 * Opens the app database on a real SQLite engine (Node's built-in node:sqlite)
 * through a small op-sqlite stand-in: fresh install, v1 upgrade, and a v2 save
 * and readback.
 */
import { closeDatabase, countSurveys, getDatabase, listPhotoUris } from '../database';
import { scoreAndSaveAssessmentV2 } from '../scoreAssessmentV2';
import { getAssessmentRecommendationsV2, getAssessmentV2 } from '../readAssessmentsV2';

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

const OWNER = 'owner-a';

beforeEach(() => {
  engine.current = new DatabaseSync(':memory:');
});

afterEach(async () => {
  await closeDatabase();
  engine.current?.close();
});

function scalar(sql: string): unknown {
  return Object.values(engine.current!.prepare(sql).all()[0] ?? {})[0];
}

test('a fresh install opens as schema v2 with the five bundled profiles', async () => {
  await getDatabase();
  expect(scalar("SELECT value FROM app_meta WHERE key = 'schema_version'")).toBe('2');
  expect(scalar('SELECT COUNT(*) FROM species_profiles WHERE is_current = 1')).toBe(5);
  expect(await countSurveys(OWNER)).toBe(0);
});

test('a v1 database is archived, upgraded and then saves and reads v2 assessments', async () => {
  const v1 = engine.current!;
  v1.exec(`
    CREATE TABLE species_profiles (species_id TEXT PRIMARY KEY, common_name TEXT NOT NULL);
    CREATE TABLE surveys (
      survey_id TEXT PRIMARY KEY, owner_uid TEXT NOT NULL, captured_at TEXT NOT NULL,
      photo_uri TEXT NOT NULL, sync_status TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE survey_recommendations (
      rec_id TEXT PRIMARY KEY,
      survey_id TEXT NOT NULL REFERENCES surveys(survey_id) ON DELETE CASCADE,
      species_id TEXT NOT NULL REFERENCES species_profiles(species_id) ON DELETE CASCADE
    );
    CREATE TABLE app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE INDEX idx_surveys_owner_uid ON surveys(owner_uid);
    INSERT INTO app_meta VALUES ('schema_version', '1');
    INSERT INTO species_profiles VALUES ('milkfish', 'Milkfish');
    INSERT INTO surveys VALUES ('old-survey', '${OWNER}', '2026-12-01T00:00:00.000Z',
      '/data/captures/photos/old-survey.jpg', 'pending', '2026-12-01T00:00:00.000Z');
    INSERT INTO survey_recommendations VALUES ('old-rec', 'old-survey', 'milkfish');
  `);

  const db = await getDatabase();
  expect(scalar("SELECT value FROM app_meta WHERE key = 'schema_version'")).toBe('2');
  expect(scalar('SELECT COUNT(*) FROM legacy_v1_surveys')).toBe(1);
  expect(scalar('SELECT COUNT(*) FROM legacy_v1_survey_recommendations')).toBe(1);
  // Archived v1 surveys aren't shown, but their photos are protected from clean-up.
  expect(await countSurveys(OWNER)).toBe(0);
  expect(await listPhotoUris()).toContain('/data/captures/photos/old-survey.jpg');

  let nextId = 0;
  const surveyId = '3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b';
  await scoreAndSaveAssessmentV2(db, OWNER, {
    surveyId,
    capturedAt: '2026-12-07T02:00:00.000Z',
    latitude: 14.58,
    longitude: 121.05,
    gpsAccuracyM: 8,
    photoUri: '/data/captures/photos/new-survey.jpg',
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

  expect(await countSurveys(OWNER)).toBe(1);
  expect(await countSurveys('owner-b')).toBe(0);
  expect(await getAssessmentV2(db, 'owner-b', surveyId)).toBeNull();
  const results = await getAssessmentRecommendationsV2(db, OWNER, surveyId);
  expect(results.map(result => result.rank)).toEqual([1, 2, 3, 4, 5]);
  expect(await listPhotoUris()).toEqual(expect.arrayContaining([
    '/data/captures/photos/old-survey.jpg',
    '/data/captures/photos/new-survey.jpg',
  ]));
});

test('a failed upgrade leaves the v1 database untouched', async () => {
  engine.current!.exec(`
    CREATE TABLE app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    INSERT INTO app_meta VALUES ('schema_version', '1');
    CREATE TABLE surveys (survey_id TEXT PRIMARY KEY);
  `);
  // species_profiles and survey_recommendations are missing, so archiving fails part-way.
  await expect(getDatabase()).rejects.toThrow();
  expect(scalar("SELECT value FROM app_meta WHERE key = 'schema_version'")).toBe('1');
  expect(scalar("SELECT COUNT(*) FROM sqlite_master WHERE name = 'surveys'")).toBe(1);
});
