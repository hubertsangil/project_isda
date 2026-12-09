/**
 * #95 on a real SQLite engine (jest/sqliteStub): owned surveys become map points
 * and GeoJSON features at the saved coordinates, and nothing crosses accounts.
 */
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { closeDatabase, getDatabase } from '../database';
import { scoreAndSaveAssessmentV2 } from '../scoreAssessmentV2';
import { createSurveyHistorySource } from '../surveyHistoryV2';
import { boundsOf, listSurveyMapPoints } from '../map/surveyMapPoints';
import { EXPORT_DIR, ExportError, shareSurveyExport, writeSurveyExport } from '../export/exportSurveys';

const sqlite = require('../../../jest/sqliteStub');

jest.mock('@op-engineering/op-sqlite', () => require('../../../jest/sqliteStub').opSqlite);

const A = 'owner-a';
const B = 'owner-b';
let recId = 0;

const surveyId = (n: number) => `${n.toString(16).padStart(8, '0')}-0000-4000-8000-000000000000`;
const fs = RNFS as unknown as { __files: Map<string, { content: string }>; __reset: () => void };

/** Three verified fixtures: Taal Lake, Laguna de Bay, Manila Bay coast. */
const FIXTURES = [
  { n: 1, latitude: 14.0021, longitude: 120.9937, waterBodyType: 'lake' as const, temperatureC: 28, salinityPpt: 0 },
  { n: 2, latitude: 14.3833, longitude: 121.25, waterBodyType: 'lake' as const, temperatureC: 30, salinityPpt: 2 },
  // Hot and salty: every species unsuitable.
  { n: 3, latitude: 14.5355, longitude: 120.9822, waterBodyType: 'coastal' as const, temperatureC: 44, salinityPpt: 40 },
];

async function save(owner: string, f: (typeof FIXTURES)[number], notes: string | null = null) {
  await scoreAndSaveAssessmentV2(await getDatabase(), owner, {
    surveyId: surveyId(f.n),
    capturedAt: new Date(Date.UTC(2026, 11, 7, 1, f.n)).toISOString(),
    latitude: f.latitude,
    longitude: f.longitude,
    gpsAccuracyM: 9,
    photoUri: `/data/captures/photos/${surveyId(f.n)}.jpg`,
    fuClass: 9,
    hueAngle: 105,
    illumination: 'sunny',
    glareRatio: 0.1,
    temperatureC: f.temperatureC,
    temperatureSource: f.temperatureC === 28 ? 'assumed' : 'measured',
    salinityPpt: f.salinityPpt,
    salinitySource: f.salinityPpt === 0 ? 'assumed' : 'measured',
    waterBodyType: f.waterBodyType,
    opticsModelVersion: 'optics-wacodi-1',
    notes,
  }, () => `rec-${++recId}`);
}

beforeEach(() => {
  sqlite.reset();
  fs.__reset();
});
afterEach(() => closeDatabase());

test('three owned surveys become three points at their saved coordinates; another account sees none', async () => {
  for (const f of FIXTURES) await save(A, f);
  await save(B, { ...FIXTURES[0], n: 9 });
  const db = await getDatabase();

  const points = await listSurveyMapPoints(db, A);
  expect(points).toHaveLength(3);
  for (const f of FIXTURES) {
    const p = points.find(x => x.id === surveyId(f.n))!;
    expect([p.latitude, p.longitude]).toEqual([f.latitude, f.longitude]);
    expect(p.hasPhoto).toBe(true);
  }
  const hot = points.find(x => x.id === surveyId(3))!;
  expect(hot.allUnsuitable).toBe(true);
  expect(points.find(x => x.id === surveyId(1))!.allUnsuitable).toBe(false);

  expect((await listSurveyMapPoints(db, B)).map(p => p.id)).toEqual([surveyId(9)]);
  await expect(listSurveyMapPoints(db, ' ')).rejects.toThrow('active account');
});

test('each point lists its suitable species best first, and none when nothing suits', async () => {
  for (const f of FIXTURES) await save(A, f);
  const db = await getDatabase();
  const points = await listSurveyMapPoints(db, A);
  const taal = points.find(x => x.id === surveyId(1))!;
  expect(taal.suitable.length).toBeGreaterThan(0);
  expect(taal.suitable[0].speciesId).toBe(taal.top!.speciesId);
  expect(taal.suitable.every(sp => sp.suitability !== 'unsuitable')).toBe(true);
  const scores = taal.suitable.map(sp => sp.score);
  expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  expect(points.find(x => x.id === surveyId(3))!.suitable).toEqual([]);
});

test('a deleted survey leaves the map', async () => {
  for (const f of FIXTURES) await save(A, f);
  const db = await getDatabase();
  await createSurveyHistorySource(db, A).deleteSurvey(surveyId(2), { backupEverEnabled: false });
  expect((await listSurveyMapPoints(db, A)).map(p => p.id).sort()).toEqual([surveyId(1), surveyId(3)]);
});

test('bounds pad around the points so markers sit inside the view', () => {
  const b = boundsOf(FIXTURES)!;
  expect(b[0]).toBeLessThan(120.9822);
  expect(b[2]).toBeGreaterThan(121.25);
  expect(b[1]).toBeLessThan(14.0021);
  expect(b[3]).toBeGreaterThan(14.5355);
  expect(boundsOf([])).toBeNull();
});

test('exports three selected surveys as an RFC 7946 FeatureCollection in longitude, latitude order', async () => {
  for (const f of FIXTURES) await save(A, f, f.n === 1 ? 'Tubig “malinaw” — ñ, 日本語, emoji 🐟, quote " and \\ backslash' : null);
  const source = createSurveyHistorySource(await getDatabase(), A);

  const file = await writeSurveyExport(source, FIXTURES.map(f => surveyId(f.n)), new Date(2026, 11, 7, 9, 41));
  expect(file.name).toMatch(/^linaw-surveys-2026-12-07-0941-[0-9a-f]{8}\.geojson$/);
  expect(file).toMatchObject({ path: `${EXPORT_DIR}/${file.name}`, count: 3 });

  const raw = fs.__files.get(file.path)!.content;
  const json = JSON.parse(raw);
  expect(json.type).toBe('FeatureCollection');
  expect(json.crs).toBeUndefined();
  expect(json.features).toHaveLength(3);
  for (const f of FIXTURES) {
    const feature = json.features.find((x: { id: string }) => x.id === surveyId(f.n));
    expect(feature.geometry).toEqual({ type: 'Point', coordinates: [f.longitude, f.latitude] });
    expect(feature.properties.results).toHaveLength(5);
    expect(feature.properties.hsi_model_version).toBe('hsi-ts-1');
    expect(feature.properties.optics_model_version).toBe('optics-wacodi-1');
  }
  const first = json.features.find((x: { id: string }) => x.id === surveyId(1)).properties;
  expect(first.notes).toBe('Tubig “malinaw” — ñ, 日本語, emoji 🐟, quote " and \\ backslash');
  expect(first).toMatchObject({ water_temp_source: 'assumed', salinity_source: 'assumed', illumination: 'sunny', forel_ule_class: 9 });

  const hot = json.features.find((x: { id: string }) => x.id === surveyId(3)).properties;
  expect(hot).toMatchObject({ all_unsuitable: true, top_species: null, top_class: null, top_score: null });

  // No photo paths, account IDs or sync state.
  expect(raw).not.toContain('/data/captures');
  expect(raw).not.toContain(A);
  expect(raw).not.toMatch(/photo|owner|sync_state|token/i);
});

test('rejects an empty selection and another account’s surveys, writing nothing', async () => {
  for (const f of FIXTURES) await save(A, f);
  const asB = createSurveyHistorySource(await getDatabase(), B);
  const asA = createSurveyHistorySource(await getDatabase(), A);

  await expect(writeSurveyExport(asA, [])).rejects.toMatchObject({ reason: 'empty' });
  await expect(writeSurveyExport(asB, [surveyId(1)])).rejects.toMatchObject({ reason: 'unavailable' });
  await expect(writeSurveyExport(asA, [surveyId(1), 'not-a-survey'])).rejects.toBeInstanceOf(ExportError);
  expect(fs.__files.size).toBe(0);
});

test('a full disk reports clearly and leaves the surveys alone', async () => {
  for (const f of FIXTURES) await save(A, f);
  const source = createSurveyHistorySource(await getDatabase(), A);
  (RNFS.writeFile as jest.Mock).mockRejectedValueOnce(new Error('ENOSPC: no space left on device'));

  await expect(writeSurveyExport(source, [surveyId(1)])).rejects.toMatchObject({ reason: 'diskFull' });
  expect(fs.__files.size).toBe(0);
  expect((await listSurveyMapPoints(await getDatabase(), A))).toHaveLength(3);
});

test('a cancelled share keeps the file and every survey', async () => {
  for (const f of FIXTURES) await save(A, f);
  const source = createSurveyHistorySource(await getDatabase(), A);
  const file = await writeSurveyExport(source, [surveyId(1), surveyId(2)]);
  (Share.open as jest.Mock).mockResolvedValueOnce({ success: false, dismissedAction: true, message: '' });

  expect(await shareSurveyExport(file)).toBe('cancelled');
  expect(Share.open).toHaveBeenLastCalledWith(
    expect.objectContaining({ type: 'application/geo+json', filename: file.name, failOnCancel: false }),
  );
  expect(fs.__files.has(file.path)).toBe(true);
  expect(await listSurveyMapPoints(await getDatabase(), A)).toHaveLength(3);
});

test('exports made in the same minute keep independent files', async () => {
  for (const f of FIXTURES) await save(A, f);
  const source = createSurveyHistorySource(await getDatabase(), A);
  const time = new Date(2026, 11, 7, 9, 41);
  const first = await writeSurveyExport(source, [surveyId(1)], time);
  const second = await writeSurveyExport(source, [surveyId(2)], time);
  expect(first.path).not.toBe(second.path);
  expect(JSON.parse(fs.__files.get(first.path)!.content).features[0].id).toBe(surveyId(1));
  expect(JSON.parse(fs.__files.get(second.path)!.content).features[0].id).toBe(surveyId(2));
});
