/**
 * Plans an offline map area (#95): which tiles a bounded area needs, how much
 * space they'll take, and whether one download stays inside the provider's
 * limits (mapProvider.offlineTerms). Pure: no native calls.
 */

import { mapProvider, offlineTerms } from './mapProvider';

/** [west, south, east, north] in degrees, WGS 84. */
export type Bounds = [west: number, south: number, east: number, north: number];

/** Whole-region overview zooms are cheap (a tile or two each); detail stops at the source's max zoom. */
export const OFFLINE_MIN_ZOOM = 6;
export const OFFLINE_MAX_ZOOM = mapProvider.sourceMaxZoom;

/**
 * Average vector tile size we plan with. Rural OpenFreeMap tiles are mostly
 * smaller; towns are larger. The download also stops at offlineTerms.maxBytes,
 * so a high estimate only makes the allowed area smaller.
 */
export const ESTIMATED_TILE_BYTES = 30 * 1024;
/** Style, sprites and glyph ranges that come with every pack. */
export const ESTIMATED_FIXED_BYTES = 2 * 1024 * 1024;

const MAX_LAT = 85.0511;

const clampLat = (lat: number) => Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));

export function lonToTileX(lon: number, z: number): number {
  const n = 2 ** z;
  return Math.min(n - 1, Math.max(0, Math.floor(((lon + 180) / 360) * n)));
}

export function latToTileY(lat: number, z: number): number {
  const n = 2 ** z;
  const rad = (clampLat(lat) * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n);
  return Math.min(n - 1, Math.max(0, y));
}

/** Tiles a pack needs for these bounds at every zoom from minZoom to maxZoom. */
export function countTiles(bounds: Bounds, minZoom = OFFLINE_MIN_ZOOM, maxZoom = OFFLINE_MAX_ZOOM): number {
  const [west, south, east, north] = bounds;
  let total = 0;
  for (let z = minZoom; z <= maxZoom; z++) {
    const xs = lonToTileX(east, z) - lonToTileX(west, z) + 1;
    const ys = latToTileY(south, z) - latToTileY(north, z) + 1;
    total += xs * ys;
  }
  return total;
}

export function isValidBounds(bounds: readonly number[]): bounds is Bounds {
  if (bounds.length !== 4 || !bounds.every(Number.isFinite)) return false;
  const [west, south, east, north] = bounds;
  return (
    west >= -180 && east <= 180 && south >= -90 && north <= 90 &&
    // An area that crosses the antimeridian is never one field site; refuse it rather than download the world.
    west < east && south < north
  );
}

export type RegionPlan =
  | { ok: true; bounds: Bounds; minZoom: number; maxZoom: number; tiles: number; estimatedBytes: number }
  | { ok: false; reason: 'invalid' }
  | { ok: false; reason: 'tooLarge'; tiles: number; estimatedBytes: number };

/** The most tiles one download may hold: the provider's cap, or fewer if the size estimate would pass its byte cap. */
export const MAX_PLANNED_TILES = Math.min(
  offlineTerms.maxTiles,
  Math.floor((offlineTerms.maxBytes * 0.9 - ESTIMATED_FIXED_BYTES) / ESTIMATED_TILE_BYTES),
);

export function planRegion(bounds: readonly number[]): RegionPlan {
  if (!isValidBounds(bounds)) return { ok: false, reason: 'invalid' };
  const tiles = countTiles(bounds);
  const estimatedBytes = ESTIMATED_FIXED_BYTES + tiles * ESTIMATED_TILE_BYTES;
  if (tiles > MAX_PLANNED_TILES) return { ok: false, reason: 'tooLarge', tiles, estimatedBytes };
  return { ok: true, bounds: [...bounds] as Bounds, minZoom: OFFLINE_MIN_ZOOM, maxZoom: OFFLINE_MAX_ZOOM, tiles, estimatedBytes };
}

/** True when the point is inside the bounds. */
export function contains(bounds: Bounds, lon: number, lat: number): boolean {
  return lon >= bounds[0] && lon <= bounds[2] && lat >= bounds[1] && lat <= bounds[3];
}

/** True when `inner` lies wholly inside `outer`. */
export function covers(outer: Bounds, inner: Bounds): boolean {
  return contains(outer, inner[0], inner[1]) && contains(outer, inner[2], inner[3]);
}

/** "84 MB", "950 KB", "1.2 GB". */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
  if (mb >= 10) return `${Math.round(mb)} MB`;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const hemi = (value: number, pos: string, neg: string) => `${Math.abs(value).toFixed(2)}° ${value >= 0 ? pos : neg}`;

/** A name that needs no network: "Area near 13.94° N, 121.16° E". */
export function areaName(bounds: Bounds): string {
  const lat = (bounds[1] + bounds[3]) / 2;
  const lon = (bounds[0] + bounds[2]) / 2;
  return `Area near ${hemi(lat, 'N', 'S')}, ${hemi(lon, 'E', 'W')}`;
}
