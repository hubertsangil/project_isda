import { computeHsi, evaluateCurve, type SpeciesCurves } from './hsiEngine';

const flat = (speciesId: string, si: number): SpeciesCurves => ({
  speciesId,
  profileVersion: 1,
  temperature: [[0, 1], [45, 1]],
  salinity: [[0, si], [40, si]],
});

test('clamps outside the end breakpoints and hits endpoints exactly', () => {
  const curve = [[14, 0], [27, 1], [32, 1], [38, 0]] as const;
  expect(evaluateCurve(curve, 0)).toBe(0);
  expect(evaluateCurve(curve, 14)).toBe(0);
  expect(evaluateCurve(curve, 27)).toBe(1);
  expect(evaluateCurve(curve, 35)).toBeCloseTo(0.5);
  expect(evaluateCurve(curve, 38)).toBe(0);
  expect(evaluateCurve(curve, 45)).toBe(0);
});

test('treats floating-point noise as a tie and orders ties by species ID', () => {
  const profiles = [flat('b', 0.3), flat('a', 0.1 + 0.2), flat('c', 0.25), flat('d', 0), flat('e', 1)];
  const result = computeHsi(profiles, 28, 0);
  expect(result.recommendations.map(row => [row.speciesId, row.rank, row.tied])).toEqual([
    ['e', 1, false], ['a', 2, true], ['b', 3, true], ['c', 4, false], ['d', 5, false],
  ]);
});

test('does not mutate the profiles and repeats identically', () => {
  const profiles = ['a', 'b', 'c', 'd', 'e'].map((id, index) => flat(id, index / 4));
  const before = JSON.stringify(profiles);
  expect(computeHsi(profiles, 20, 5)).toEqual(computeHsi(profiles, 20, 5));
  expect(JSON.stringify(profiles)).toBe(before);
});

test('returns a frozen result', () => {
  const result = computeHsi(['a', 'b', 'c', 'd', 'e'].map(id => flat(id, 1)), 28, 0);
  expect(Object.isFrozen(result)).toBe(true);
  expect(Object.isFrozen(result.recommendations)).toBe(true);
  expect(Object.isFrozen(result.recommendations[0])).toBe(true);
  try {
    (result.recommendations[0] as {hsiScore: number}).hsiScore = 0;
  } catch {
    // Strict mode throws; either way the value must not change.
  }
  expect(result.recommendations[0].hsiScore).toBe(1);
});

test('rejects invalid profile identities and curves', () => {
  const good = ['a', 'b', 'c', 'd'].map(id => flat(id, 1));
  expect(() => computeHsi([...good, {...flat('e', 1), profileVersion: 0}], 28, 0)).toThrow('invalid identity');
  expect(() => computeHsi([...good, {...flat('e', 1), speciesId: ' '}], 28, 0)).toThrow('invalid identity');
  expect(() => computeHsi([...good, {...flat('e', 1), salinity: [[0, 1]]}], 28, 0)).toThrow('missing');
  expect(() => computeHsi([...good, {...flat('e', 1), salinity: [[0, 1.2], [40, 1]]}], 28, 0))
    .toThrow('invalid suitability curve');
  expect(() => computeHsi(good, 28, 0)).toThrow('five current');
  expect(() => computeHsi([...good, flat('e', 1)], -1, 0)).toThrow('Enter temperature');
});

test('never ties or misorders near-equal scores across a class boundary', () => {
  const below = 0.7499999999;
  const above = 0.7500000001;
  const profiles = [flat('a', below ** 2), flat('b', above ** 2), flat('c', 0), flat('d', 0), flat('e', 0)];
  const result = computeHsi(profiles, 28, 0);
  expect(result.recommendations.slice(0, 2).map(row => [row.speciesId, row.suitabilityClass, row.rank, row.tied]))
    .toEqual([['b', 'highly', 1, false], ['a', 'moderately', 2, false]]);
});
