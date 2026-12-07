import type { Transaction } from '@op-engineering/op-sqlite';
import { saveAssessmentV2, type CompletedAssessment } from './saveAssessmentV2';
import { scoreAndSaveAssessmentV2, scoreAssessmentV2 } from './scoreAssessmentV2';
import { seedProfilesV2 } from './seedProfilesV2';

jest.mock('./saveAssessmentV2', () => ({saveAssessmentV2: jest.fn()}));

type Row = Awaited<ReturnType<Transaction['execute']>>['rows'][number];

function reader(rows: Row[]) {
  return {execute: jest.fn(async () => ({rows, rowsAffected: 0}))};
}

async function seededRows(): Promise<Row[]> {
  const rows: Row[] = [];
  const execute: Transaction['execute'] = async (_sql, params = []) => {
    const [speciesId, profileVersion, , , , temperature, salinity] = params;
    rows.push({
      species_id: speciesId,
      profile_version: profileVersion,
      temperature_breakpoints: temperature,
      salinity_breakpoints: salinity,
    });
    return {rows: [], rowsAffected: 1};
  };
  await seedProfilesV2({execute});
  return rows.sort((a, b) => String(a.species_id).localeCompare(String(b.species_id)));
}

const assessment: Omit<CompletedAssessment, 'hsiModelVersion'> = {
  surveyId: '98765432-1234-4234-8234-123456789012',
  capturedAt: '2026-12-06T00:00:00Z',
  latitude: 14,
  longitude: 121,
  gpsAccuracyM: 5,
  photoUri: '/capture.jpg',
  fuClass: 6,
  hueAngle: 100,
  illumination: 'sunny',
  glareRatio: 0.2,
  temperatureC: 28,
  temperatureSource: 'assumed',
  salinityPpt: 0,
  salinitySource: 'assumed',
  waterBodyType: 'pond',
  opticsModelVersion: 'optics-wacodi-1',
  notes: null,
};

test('classifies the unrounded score at and just below the boundaries', async () => {
  const values = [0.75, 0.7499, 0.5, 0.25, 0.2499];
  const profiles = values.map((score, index) => ({
    species_id: `fish-${index}`,
    profile_version: 1,
    temperature_breakpoints: '[[0,1],[45,1]]',
    salinity_breakpoints: JSON.stringify([[0, score ** 2], [40, score ** 2]]),
  }));
  const scores = (await scoreAssessmentV2(reader(profiles), 28, 0)).recommendations;
  expect(scores.map(row => row.hsiScore)).toEqual(values);
  expect(scores.map(row => row.suitabilityClass)).toEqual([
    'highly', 'moderately', 'moderately', 'marginally', 'unsuitable',
  ]);
});

test('ranks the seeded freshwater scores and passes model and profile provenance to save', async () => {
  const rows = await seededRows();
  const before = JSON.stringify(rows);
  const db = {...reader(rows), transaction: jest.fn()};
  let id = 0;
  const result = await scoreAndSaveAssessmentV2(db, 'owner', assessment, () => `rec-${++id}`);
  const {recommendations} = result;
  expect(result).toMatchObject({hsiModelVersion: 'hsi-ts-1', temperatureC: 28, salinityPpt: 0, allUnsuitable: false});
  expect(Object.isFrozen(result)).toBe(true);
  expect(Object.isFrozen(recommendations[0])).toBe(true);
  expect(recommendations.map(row => row.id)).toEqual(['rec-1', 'rec-2', 'rec-3', 'rec-4', 'rec-5']);
  expect(recommendations.map(row => row.speciesId)).toEqual([
    'carp_common', 'catfish_african', 'snakehead_striped', 'tilapia_nile', 'milkfish',
  ]);
  expect(recommendations.map(row => row.rank)).toEqual([1, 2, 3, 4, 5]);
  expect(recommendations.map(row => row.tied)).toEqual([true, true, true, true, false]);
  expect(recommendations[4]).toMatchObject({
    profileVersion: 1, siTemperature: 1, siSalinity: 0.5, hsiScore: Math.sqrt(0.5),
  });
  expect(saveAssessmentV2).toHaveBeenCalledWith(db, 'owner', {
    ...assessment, hsiModelVersion: 'hsi-ts-1',
  }, recommendations);
  expect(await scoreAssessmentV2(db, 28, 0)).toEqual(await scoreAssessmentV2(db, 28, 0));
  expect(JSON.stringify(rows)).toBe(before);
});

test.each([[6, 1], [10, 5 / 9], [15, 0], [16, 0]])(
  'interpolates or clamps the approved snakehead salinity curve at %s ppt',
  async (salinity, expected) => {
    const scores = (await scoreAssessmentV2(reader(await seededRows()), 28, salinity)).recommendations;
    expect(scores.find(row => row.speciesId === 'snakehead_striped')?.siSalinity).toBeCloseTo(expected);
  },
);

test('marks all five species unsuitable when the temperature factor is zero', async () => {
  const result = await scoreAssessmentV2(reader(await seededRows()), 45, 0);
  expect(result.allUnsuitable).toBe(true);
  expect(result.recommendations.map(row => row.rank)).toEqual([1, 2, 3, 4, 5]);
  for (const row of result.recommendations) {
    expect(row).toMatchObject({siTemperature: 0, hsiScore: 0, suitabilityClass: 'unsuitable'});
  }
});

test('rejects invalid readings, missing profiles and unsupported curves', async () => {
  const rows = await seededRows();
  const db = reader(rows);
  await expect(scoreAssessmentV2(db, NaN, 0)).rejects.toThrow('Enter temperature');
  await expect(scoreAssessmentV2(db, 28, 41)).rejects.toThrow('Enter temperature');
  expect(db.execute).not.toHaveBeenCalled();
  await expect(scoreAssessmentV2(reader(rows.slice(1)), 28, 0)).rejects.toThrow('five current');
  const malformed = [{...rows[0], salinity_breakpoints: '[[0,1],[0,0]]'}, ...rows.slice(1)];
  await expect(scoreAssessmentV2(reader(malformed), 28, 0)).rejects.toThrow('invalid suitability curve');
});

test('matches the brackish sanity check in the science model', async () => {
  const result = await scoreAssessmentV2(reader(await seededRows()), 28, 15);
  expect(result.recommendations.map(row => [row.speciesId, Number(row.hsiScore.toFixed(2)), row.suitabilityClass]))
    .toEqual([
      ['milkfish', 1, 'highly'],
      ['tilapia_nile', 0.7, 'moderately'],
      ['carp_common', 0, 'unsuitable'],
      ['catfish_african', 0, 'unsuitable'],
      ['snakehead_striped', 0, 'unsuitable'],
    ]);
  expect(result.recommendations.map(row => row.tied)).toEqual([false, false, true, true, true]);
  expect(result.allUnsuitable).toBe(false);
});

test('ranks by score then species ID regardless of row order', async () => {
  const rows = await seededRows();
  const forward = await scoreAssessmentV2(reader(rows), 28, 0);
  const reversed = await scoreAssessmentV2(reader([...rows].reverse()), 28, 0);
  expect(reversed).toEqual(forward);
});

test('rejects duplicate species and curves that are not valid JSON', async () => {
  const rows = await seededRows();
  await expect(scoreAssessmentV2(reader([...rows.slice(1), rows[1]]), 28, 0)).rejects.toThrow('five distinct');
  const broken = [{...rows[0], temperature_breakpoints: '[[0,1],'}, ...rows.slice(1)];
  await expect(scoreAssessmentV2(reader(broken), 28, 0)).rejects.toThrow('invalid suitability curve');
  const missing = [{...rows[0], temperature_breakpoints: null}, ...rows.slice(1)];
  await expect(scoreAssessmentV2(reader(missing), 28, 0)).rejects.toThrow('missing its suitability curve');
});
