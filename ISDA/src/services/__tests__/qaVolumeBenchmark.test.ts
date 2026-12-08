/**
 * QA-03 (#99): Record-volume (200 surveys), cross-account isolation at scale,
 * and low-storage failure verification on a real SQLite engine.
 */
import RNFS from 'react-native-fs';
import { closeDatabase, getDatabase } from '../database';
import { scoreAndSaveAssessmentV2 } from '../scoreAssessmentV2';
import { createSurveyHistorySource } from '../surveyHistoryV2';
import { listSurveyMapPoints } from '../map/surveyMapPoints';
import { ExportError, writeSurveyExport } from '../export/exportSurveys';

const sqlite = require('../../../jest/sqliteStub');

jest.mock('@op-engineering/op-sqlite', () => require('../../../jest/sqliteStub').opSqlite);

const OWNER_A = 'qa-owner-a';
const OWNER_B = 'qa-owner-b';
let recSeq = 0;

const surveyId = (n: number) => `${n.toString(16).padStart(8, '0')}-0000-4000-8000-000000000000`;
const fsMock = RNFS as unknown as { __files: Map<string, { content: string }>; __reset: () => void };

function percentile(sorted: number[], p: number): number {
  const idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * p) - 1);
  return sorted[Math.max(0, idx)];
}

beforeEach(() => {
  sqlite.reset();
  fsMock.__reset();
});

afterEach(async () => {
  await closeDatabase();
  jest.restoreAllMocks();
});

test('QA-03: handles 200 owned surveys cleanly across save, history, map, GeoJSON export, and ENOSPC', async () => {
  const db = await getDatabase();
  const saveDurations: number[] = [];
  const ownerAIds: string[] = [];

  for (let i = 1; i <= 200; i += 1) {
    const id = surveyId(i);
    ownerAIds.push(id);
    const t0 = performance.now();
    await scoreAndSaveAssessmentV2(
      db,
      OWNER_A,
      {
        surveyId: id,
        capturedAt: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(),
        latitude: 14.0 + (i % 50) * 0.01,
        longitude: 120.9 + Math.floor(i / 50) * 0.01,
        gpsAccuracyM: 6.5,
        photoUri: `file:///captures/photos/${id}.jpg`,
        fuClass: 9 + (i % 6),
        hueAngle: 80 + (i % 40),
        illumination: i % 2 === 0 ? 'sunny' : 'overcast',
        glareRatio: 0.06,
        temperatureC: i % 3 === 0 ? 28 : 27 + (i % 5),
        temperatureSource: i % 3 === 0 ? 'assumed' : 'measured',
        salinityPpt: i % 10,
        salinitySource: 'measured',
        waterBodyType: 'pond',
        opticsModelVersion: 'optics-wacodi-1',
        notes: `Survey ${i}`,
      },
      () => `qa-rec-${++recSeq}`,
    );
    saveDurations.push(performance.now() - t0);
  }

  // Add 20 foreign surveys for Owner B to confirm strict owner isolation at volume
  for (let i = 201; i <= 220; i += 1) {
    const id = surveyId(i);
    await scoreAndSaveAssessmentV2(
      db,
      OWNER_B,
      {
        surveyId: id,
        capturedAt: new Date(Date.UTC(2026, 11, 2, 0, i - 200)).toISOString(),
        latitude: 14.5,
        longitude: 121.0,
        gpsAccuracyM: 5,
        photoUri: `file:///captures/photos/${id}.jpg`,
        fuClass: 10,
        hueAngle: 95,
        illumination: 'sunny',
        glareRatio: 0.05,
        temperatureC: 28,
        temperatureSource: 'assumed',
        salinityPpt: 0,
        salinitySource: 'assumed',
        waterBodyType: 'lake',
        opticsModelVersion: 'optics-wacodi-1',
        notes: 'Foreign owner survey',
      },
      () => `qa-rec-${++recSeq}`,
    );
  }

  saveDurations.sort((a, b) => a - b);
  const saveP50 = percentile(saveDurations, 0.5);
  const saveP95 = percentile(saveDurations, 0.95);

  const history = createSurveyHistorySource(db, OWNER_A);
  const tList = performance.now();
  const listed: Array<{ id: string }> = [];
  let cursor: Parameters<typeof history.list>[0] | undefined;
  do {
    const page = await history.list(cursor);
    listed.push(...page.items);
    cursor = page.next;
  } while (cursor);
  const listMs = performance.now() - tList;
  expect(listed).toHaveLength(200);
  expect(listed.every(s => ownerAIds.includes(s.id))).toBe(true);

  const tMap = performance.now();
  const points = await listSurveyMapPoints(db, OWNER_A);
  const mapMs = performance.now() - tMap;
  expect(points).toHaveLength(200);

  const tExport = performance.now();
  const exported = await writeSurveyExport(history, ownerAIds);
  const exportMs = performance.now() - tExport;
  expect(exported.count).toBe(200);
  const parsed = JSON.parse(fsMock.__files.get(exported.path)!.content);
  expect(parsed.type).toBe('FeatureCollection');
  expect(parsed.features).toHaveLength(200);
  expect(JSON.stringify(parsed)).not.toContain('photo_uri');
  expect(JSON.stringify(parsed)).not.toContain('Foreign owner survey');

  // Low-storage failure (ENOSPC) during export must preserve all 200 SQLite records
  jest.spyOn(RNFS, 'writeFile').mockRejectedValueOnce(new Error('ENOSPC: no space left on device'));
  await expect(writeSurveyExport(history, ownerAIds)).rejects.toThrow(ExportError);
  expect(await listSurveyMapPoints(db, OWNER_A)).toHaveLength(200);

  console.info('QA-03 200-survey benchmark (ms):', {
    saveP50: Number(saveP50.toFixed(2)),
    saveP95: Number(saveP95.toFixed(2)),
    list200Ms: Number(listMs.toFixed(2)),
    map200Ms: Number(mapMs.toFixed(2)),
    export200Ms: Number(exportMs.toFixed(2)),
  });
});
