import type { SurveyMapPoint } from '../../../services/map/surveyMapPoints';
import {
  MAX_ZOOM,
  MIN_PIN_ZOOM,
  SEPARATION_PX,
  clusterPoints,
  clusterZoom,
  expansionZoom,
  fanOffsets,
  pinZoom,
  project,
  sameSpot,
  separationZoom,
} from '../clusterPoints';

const at = (id: string, longitude: number, latitude: number, minute = 0): SurveyMapPoint => ({
  id,
  capturedAt: `2026-12-01T01:${String(minute).padStart(2, '0')}:00.000Z`,
  latitude,
  longitude,
  gpsAccuracyM: 9,
  waterBodyType: 'pond',
  hasPhoto: false,
  photoUri: null,
  top: null,
  suitable: [],
  allUnsuitable: false,
});

/** Three ponds about 1 km apart near Taal. */
const PONDS = [at('a', 121.0, 14.0, 3), at('b', 121.01, 14.0, 2), at('c', 121.0, 14.01, 1)];

const screenDistance = (p: SurveyMapPoint, q: SurveyMapPoint, zoom: number) => {
  const [px, py] = project(p.longitude, p.latitude, zoom);
  const [qx, qy] = project(q.longitude, q.latitude, zoom);
  return Math.hypot(px - qx, py - qy);
};

test('projection: the world is 512 px at zoom 0 and doubles each zoom', () => {
  expect(project(-180, 0, 0)).toEqual([0, 256]);
  expect(project(180, 0, 1)[0]).toBe(1024);
  expect(screenDistance(PONDS[0], PONDS[1], 11)).toBeCloseTo(screenDistance(PONDS[0], PONDS[1], 10) * 2);
});

test('nearby ponds form one cluster zoomed out and stand alone zoomed in', () => {
  const out = clusterPoints(PONDS, 10);
  expect(out).toHaveLength(1);
  expect(out[0].single).toBe(false);
  // Newest first: the front photo is the latest survey.
  expect(out[0].members.map(p => p.id)).toEqual(['a', 'b', 'c']);
  expect(out[0].key).toBe('a|b|c');

  const close = clusterPoints(PONDS, 18);
  expect(close).toHaveLength(3);
  expect(close.every(c => c.single)).toBe(true);
});

test('the expansion zoom separates every pair, and clustering agrees', () => {
  const z = expansionZoom(PONDS);
  for (let i = 0; i < PONDS.length; i++) {
    for (let j = i + 1; j < PONDS.length; j++) {
      expect(screenDistance(PONDS[i], PONDS[j], z)).toBeGreaterThanOrEqual(SEPARATION_PX - 1e-6);
    }
  }
  expect(clusterPoints(PONDS, z + 0.01)).toHaveLength(3);
  const [cluster] = clusterPoints(PONDS, 10);
  expect(clusterZoom(cluster, 10)).toBeCloseTo(z + 0.25);
});

test('a tapped pin flies close, past its nearest neighbour, within the limits', () => {
  // Far from everything: the street-level floor.
  expect(pinZoom(at('x', 125, 10), PONDS, 8)).toBe(MIN_PIN_ZOOM);
  // Two pins about 15 m apart need more than the floor to separate.
  const near = [at('p', 121.0, 14.0), at('q', 121.00015, 14.0)];
  const z = pinZoom(near[0], near, 12);
  expect(z).toBeGreaterThan(MIN_PIN_ZOOM);
  expect(z).toBeCloseTo(separationZoom(near[0], near[1]));
  expect(screenDistance(near[0], near[1], z)).toBeGreaterThanOrEqual(SEPARATION_PX - 1e-6);
  // Never zooms out, never past the ceiling.
  expect(pinZoom(at('x', 125, 10), PONDS, 19)).toBe(19);
  expect(pinZoom(near[0], [near[0], at('same', 121.0, 14.0)], 12)).toBe(MAX_ZOOM);
});

test('surveys at the very same spot are a same-spot stack; distinct ponds are not', () => {
  expect(sameSpot([at('1', 121, 14), at('2', 121, 14)])).toBe(true);
  expect(separationZoom(at('1', 121, 14), at('2', 121, 14))).toBe(Infinity);
  expect(sameSpot(PONDS)).toBe(false);
  expect(sameSpot([PONDS[0]])).toBe(false);
});

test('a mixed stack splits only as far as it can, leaving the same-spot surveys stacked', () => {
  // Two at one spot, the others about 430 m east and west.
  const mixed = [at('e', 121.004, 14, 4), at('t1', 121, 14, 3), at('t2', 121, 14, 2), at('w', 120.996, 14, 1)];
  const [cluster] = clusterPoints(mixed, 10);
  expect(cluster.members).toHaveLength(4);
  expect(sameSpot(cluster.members)).toBe(false);

  // The twins don't push the zoom to the maximum: the nearest separable pair sets it.
  const z = clusterZoom(cluster, 10);
  expect(z).toBeCloseTo(separationZoom(mixed[0], mixed[1]) + 0.25);
  expect(z).toBeLessThan(MIN_PIN_ZOOM);

  const split = clusterPoints(mixed, z);
  expect(split.map(c => c.key)).toEqual(['e', 't1|t2', 'w']);
  expect(sameSpot(split[1].members)).toBe(true);
});

test('a stack whose surveys all share a spot stays whole and fans, jitter included', () => {
  // About a metre apart: GPS jitter, still overlapping at the closest zoom.
  const spot = [at('1', 121, 14, 3), at('2', 121, 14, 2), at('3', 121.00001, 14, 1)];
  const [cluster, ...rest] = clusterPoints(spot, MAX_ZOOM);
  expect(rest).toHaveLength(0);
  expect(sameSpot(cluster.members)).toBe(true);
});

test('in a chain of near neighbours, every stack either splits on a tap or fans', () => {
  // Neighbours about 4 m apart overlap at the closest zoom; the ends (8 m) don't.
  const chain = (minutes: number[]) => minutes.map((m, i) => at(`${i}`, 121 + i * 0.00004, 14, m));
  // Newest in the middle: it holds both ends even at the closest zoom, so it fans.
  const [held] = clusterPoints(chain([1, 3, 2]), 10);
  expect(clusterPoints(held.members, MAX_ZOOM)).toHaveLength(1);
  expect(sameSpot(held.members)).toBe(true);
  // Newest at one end: the far end breaks away.
  const [splits] = clusterPoints(chain([3, 2, 1]), 10);
  expect(sameSpot(splits.members)).toBe(false);
  expect(clusterPoints(splits.members, clusterZoom(splits, 10)).map(c => c.key)).toEqual(['0|1', '2']);
});

test('fanned pins never overlap each other', () => {
  for (const count of [2, 3, 6, 7, 15]) {
    const offsets = fanOffsets(count);
    expect(offsets).toHaveLength(count);
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const d = Math.hypot(offsets[i][0] - offsets[j][0], offsets[i][1] - offsets[j][1]);
        expect(d).toBeGreaterThanOrEqual(SEPARATION_PX - 2);
      }
    }
  }
});
