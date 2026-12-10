/**
 * Map pin clustering and zoom-to-separate, in screen space (no dependency).
 *
 * Pins overlap when their tips are closer than `pin.separation` on screen.
 * At a given zoom, overlapping pins merge into one cluster (a photo stack).
 * Tapping a pin or a cluster zooms in just far enough that no pins overlap.
 * Pins at the very same spot never separate: a cluster of only those fans out,
 * and in a mixed cluster they stay behind as a smaller stack of their own.
 *
 * Projection is Web Mercator in MapLibre's 512-pixel world, so a distance at
 * zoom z is the distance at zoom 0 times 2^z.
 */
import { motion, pin } from '../../theme';
import type { SurveyMapPoint } from '../../services/map/surveyMapPoints';
import { MIN_LEADER, POINTER_REACH } from './fanGeometry';

export const SEPARATION_PX = pin.separation;
export const MIN_PIN_ZOOM = motion.map.minPinZoom;
export const MAX_ZOOM = motion.map.maxZoom;
const TILE = 512;

type LngLat = Pick<SurveyMapPoint, 'latitude' | 'longitude'>;

export interface Cluster {
  /** Stable while the same surveys stay together. */
  key: string;
  /** Newest first; the first is the front photo. */
  members: SurveyMapPoint[];
  /** [longitude, latitude]: the members' centre. */
  center: [number, number];
  single: boolean;
}

/** Pixel position at `zoom` in a 512-pixel Web Mercator world. */
export function project(longitude: number, latitude: number, zoom: number): [number, number] {
  const world = TILE * Math.pow(2, zoom);
  const phi = (Math.max(-85.0511, Math.min(85.0511, latitude)) * Math.PI) / 180;
  const x = ((longitude + 180) / 360) * world;
  const y = ((1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2) * world;
  return [x, y];
}

/** Screen distance between two points at zoom 0. */
function distanceAtZero(a: LngLat, b: LngLat): number {
  const [ax, ay] = project(a.longitude, a.latitude, 0);
  const [bx, by] = project(b.longitude, b.latitude, 0);
  return Math.hypot(ax - bx, ay - by);
}

/** The zoom from which two pins no longer overlap. Infinity at the same spot. */
export function separationZoom(a: LngLat, b: LngLat): number {
  const d = distanceAtZero(a, b);
  return d === 0 ? Infinity : Math.log2(SEPARATION_PX / d);
}

/**
 * The zoom from which every member that can stand alone does. Pairs that
 * overlap even at MAX_ZOOM don't count, since zooming can't help them: from
 * here on the members cluster as they do at MAX_ZOOM. -Infinity when no pair
 * can separate.
 */
export function expansionZoom(members: readonly LngLat[]): number {
  let zoom = -Infinity;
  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      const z = separationZoom(members[i], members[j]);
      if (z <= MAX_ZOOM) zoom = Math.max(zoom, z);
    }
  }
  return zoom;
}

/**
 * A whole cluster that stays one stack even at the closest zoom: it fans out
 * instead. Measured from the first (newest) member, as clusterPoints does, so
 * a stack left at MAX_ZOOM always fans.
 */
export function sameSpot(members: readonly LngLat[]): boolean {
  return members.length > 1 && members.slice(1).every(m => separationZoom(members[0], m) > MAX_ZOOM);
}

/**
 * Where tapping a pin flies: close (at least MIN_PIN_ZOOM), and far enough in
 * that its nearest neighbour doesn't overlap it, never past MAX_ZOOM and never
 * out from where the map already is.
 */
export function pinZoom(point: SurveyMapPoint, others: readonly SurveyMapPoint[], currentZoom: number): number {
  let zoom = Math.max(currentZoom, MIN_PIN_ZOOM);
  for (const other of others) {
    if (other.id === point.id) continue;
    const z = separationZoom(point, other);
    if (z > zoom) zoom = z;
  }
  return Math.min(zoom, MAX_ZOOM);
}

/** Where tapping a cluster flies: just past the zoom that splits it as far as it can split. */
export function clusterZoom(cluster: Cluster, currentZoom: number): number {
  return Math.min(Math.max(currentZoom, expansionZoom(cluster.members) + 0.25), MAX_ZOOM);
}

/**
 * Greedy clustering at `zoom`: each point not yet taken (newest first) takes
 * every other free point whose pin would overlap its own. O(n²), fine for the
 * hundreds of surveys one phone holds.
 */
export function clusterPoints(points: readonly SurveyMapPoint[], zoom: number): Cluster[] {
  const ordered = [...points].sort(
    (a, b) => b.capturedAt.localeCompare(a.capturedAt) || a.id.localeCompare(b.id),
  );
  const pixels = ordered.map(p => project(p.longitude, p.latitude, zoom));
  const taken = new Array<boolean>(ordered.length).fill(false);
  const clusters: Cluster[] = [];
  for (let i = 0; i < ordered.length; i++) {
    if (taken[i]) continue;
    taken[i] = true;
    const members = [ordered[i]];
    for (let j = i + 1; j < ordered.length; j++) {
      if (taken[j]) continue;
      if (Math.hypot(pixels[i][0] - pixels[j][0], pixels[i][1] - pixels[j][1]) < SEPARATION_PX) {
        taken[j] = true;
        members.push(ordered[j]);
      }
    }
    const lng = members.reduce((sum, p) => sum + p.longitude, 0) / members.length;
    const lat = members.reduce((sum, p) => sum + p.latitude, 0) / members.length;
    clusters.push({
      key: members.map(p => p.id).sort().join('|'),
      members,
      center: [lng, lat],
      single: members.length === 1,
    });
  }
  return clusters;
}

/** The nearest a fanned pin's body comes to its spot: its pointer plus a leader line that still reads. */
export const FAN_MIN_RADIUS = Math.max(SEPARATION_PX, POINTER_REACH + MIN_LEADER);

/**
 * Pixel offsets from the spot to each fanned pin's body centre: a ring of up
 * to six, then a spiral outward, so no two overlap and each keeps a leader
 * line to the spot. The first sits straight up.
 */
export function fanOffsets(count: number): [number, number][] {
  const offsets: [number, number][] = [];
  if (count <= 6) {
    // Ring radius so neighbours on the ring are a full pin apart.
    const radius = count <= 1 ? 0 : Math.max(FAN_MIN_RADIUS, SEPARATION_PX / (2 * Math.sin(Math.PI / count)));
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / count;
      offsets.push([Math.round(radius * Math.cos(angle)), Math.round(radius * Math.sin(angle))]);
    }
    return offsets;
  }
  // Archimedean spiral with a pin's width between turns and along the arc.
  let angle = 0;
  for (let i = 0; i < count; i++) {
    const radius = FAN_MIN_RADIUS * (1 + angle / (2 * Math.PI));
    offsets.push([Math.round(radius * Math.cos(angle - Math.PI / 2)), Math.round(radius * Math.sin(angle - Math.PI / 2))]);
    angle += SEPARATION_PX / radius;
  }
  return offsets;
}
