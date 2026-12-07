import type { Transaction } from '@op-engineering/op-sqlite';
import { applyProfileUpdateV2, readCurrentProfilesV2 } from './updateProfilesV2';

const speciesIds = ['tilapia_nile', 'milkfish', 'catfish_african', 'snakehead_striped', 'carp_common'];
const profiles = speciesIds.map(speciesId => ({
  species_id: speciesId,
  profile_version: 2,
  common_name: speciesId,
  local_name: 'Local name',
  scientific_name: 'Scientific name',
  temperature_breakpoints: [[10, 0], [25, 1], [40, 0]],
  salinity_breakpoints: [[0, 1], [20, 0]],
  citations: ['https://example.org/study'],
  published_at: '2026-12-07T00:00:00Z',
}));

function fixture() {
  const execute: jest.MockedFunction<Transaction['execute']> = jest.fn(async (sql: string) => ({
    rows: sql.includes('SELECT')
      ? speciesIds.map(species_id => ({species_id, profile_version: 1}))
      : [],
    rowsAffected: 1,
  }));
  const transaction = jest.fn(async (callback: (tx: Transaction) => Promise<void>) => {
    const finish = () => ({rows: [], rowsAffected: 0});
    await callback({execute, commit: finish, rollback: finish});
  });
  return {execute, transaction};
}

test('replaces all five current versions in one transaction without deleting any rows', async () => {
  const db = fixture();
  await applyProfileUpdateV2(db, profiles);
  expect(db.transaction).toHaveBeenCalledTimes(1);
  const writes = db.execute.mock.calls.filter(([sql]) => !sql.includes('SELECT'));
  expect(writes).toHaveLength(10);
  expect(writes.filter(([sql]) => sql.includes('UPDATE')).map(([, params]) => params?.slice(1)))
    .toEqual(speciesIds.map(id => [id, 1]));
  expect(writes.filter(([sql]) => sql.includes('INSERT')).map(([, params]) => params?.slice(0, 2)))
    .toEqual(speciesIds.map(id => [id, 2]));
  expect(writes.some(([sql]) => sql.includes('DELETE'))).toBe(false);
});

test.each([
  profiles.slice(1),
  [{...profiles[0], citations: []}, ...profiles.slice(1)],
  [{...profiles[0], temperature_breakpoints: [[20, 1], [20, 0]]}, ...profiles.slice(1)],
  [{...profiles[0], published_at: 'yesterday'}, ...profiles.slice(1)],
])('rejects incomplete or malformed data before any transaction', async (...args) => {
  const db = fixture();
  await expect(applyProfileUpdateV2(db, args)).rejects.toThrow();
  expect(db.transaction).not.toHaveBeenCalled();
});

test('rejects a stale or unknown version before changing the current set', async () => {
  for (const change of [{profile_version: 1}, {species_id: 'unknown'}]) {
    const db = fixture();
    await expect(applyProfileUpdateV2(db, [{...profiles[0], ...change}, ...profiles.slice(1)]))
      .rejects.toThrow('Every species');
    expect(db.execute).toHaveBeenCalledTimes(1);
  }
});

test('reads and validates the current SQLite profiles for display', async () => {
  const rows = profiles.map(profile => ({
    ...profile,
    temperature_breakpoints: JSON.stringify(profile.temperature_breakpoints),
    salinity_breakpoints: JSON.stringify(profile.salinity_breakpoints),
    citations: JSON.stringify(profile.citations),
  }));
  const db = {execute: jest.fn(async () => ({rows, rowsAffected: 0}))};
  const current = await readCurrentProfilesV2(db);
  expect(db.execute).toHaveBeenCalledWith(expect.stringContaining('WHERE is_current = 1'));
  expect(current[0]).toMatchObject({
    id: speciesIds[0],
    version: 2,
    temperature: profiles[0].temperature_breakpoints,
    citations: profiles[0].citations,
  });
  rows[0].salinity_breakpoints = '[[0,2],[20,0]]';
  await expect(readCurrentProfilesV2(db)).rejects.toThrow('invalid suitability curve');
});
