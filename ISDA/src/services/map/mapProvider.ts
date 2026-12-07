/**
 * The basemap provider and the terms its offline downloads must keep (#95,
 * docs/MAP_PROVIDER.md). OpenFreeMap: OpenStreetMap vector tiles, no API key,
 * no account, no cost. tile.openstreetmap.org is never used: its policy forbids
 * offline use and preloading regions.
 */

import { TransformRequestManager } from '@maplibre/maplibre-react-native';

export const mapProvider = {
  name: 'OpenFreeMap',
  styleUrl: 'https://tiles.openfreemap.org/styles/liberty',
  /** Request host, for the User-Agent rule below. */
  host: 'tiles.openfreemap.org',
  /** Shown on the map and in Settings → Map data. MapLibre also draws the style's own. */
  attribution: '© OpenMapTiles · © OpenStreetMap contributors',
  attributionShort: '© OpenStreetMap',
  /** OpenFreeMap's vector tiles stop here; deeper zooms overzoom z14 tiles. */
  sourceMaxZoom: 14,
} as const;

/**
 * OpenFreeMap's terms for offline downloads (read 2026-12-07): each download
 * is started by the user, at most 3,000 tiles and 50 MB, at most 4 parallel
 * requests, with a User-Agent naming the app.
 */
export const offlineTerms = {
  maxTiles: 3000,
  maxBytes: 50 * 1024 * 1024,
  maxParallelRequests: 4,
} as const;

export const userAgent = 'Linaw/0.0.1 (water-suitability field app; React Native MapLibre)';

let configured = false;

/** Names the app on every tile request (OpenFreeMap's offline-download rule). Safe to call twice. */
export function configureMapRequests(): void {
  if (configured) return;
  try {
    TransformRequestManager.addHeader({ id: 'linaw-ua', match: mapProvider.host, name: 'User-Agent', value: userAgent });
    configured = true;
  } catch (error) {
    // No native map module (tests, a build without MapLibre): the map shows its unavailable state.
    console.warn('Map: could not set request headers', error);
  }
}
