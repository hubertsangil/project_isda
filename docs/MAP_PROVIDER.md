# Offline map provider (#95, was #52)

**Status:** proposed, 2026-12-07. Code is in place; device proof on both platforms is still to do (see "Proof before production").
**Owner:** San Gil (PRD D-04).

## Decision

Use **OpenFreeMap** vector tiles, style `https://tiles.openfreemap.org/styles/liberty`, rendered by **MapLibre Native** through `@maplibre/maplibre-react-native` 11.5.2. Offline areas are MapLibre offline packs that the user starts one at a time from the Map tab.

Never use `tile.openstreetmap.org`. The OSM Foundation's tile policy forbids offline use and preloading regions.

## Why OpenFreeMap

| Need | OpenFreeMap | Notes |
| --- | --- | --- |
| Offline caching allowed | Yes, within limits (below) | Its terms name app offline downloads as the one allowed automated fetch |
| Cost | $0: no API key, no account, no request limit on the public instance | Funded by donations, with no SLA, and may stop without notice |
| Attribution | "© OpenMapTiles · Data from OpenStreetMap". MapLibre draws the style's attribution itself; Linaw also shows it on the map, in Saved areas and in Settings → Map data | The "OpenFreeMap" credit is optional |
| Platforms | iOS and Android through MapLibre Native | Same style URL on both |
| Data | OpenStreetMap, rebuilt weekly | Vector tiles up to z14, overzoomed beyond |

Alternatives considered:
- **OSM tile server:** offline use is prohibited.
- **MapTiler, Stadia, Mapbox:** they need an API key in the app, and offline packs are a paid feature or are limited per plan. We have no budget line (feasibility.md assumes $0).
- **Self-hosted PMTiles or MBTiles (Protomaps or OpenFreeMap planet extracts):** no third-party limits, but they need hosting and a build step. This is the fallback if OpenFreeMap's limits or availability become a problem.

## The terms we must keep (read 2026-12-07)

OpenFreeMap allows an app to let users download areas for offline use when **each download**:

1. is started by the user;
2. is at most **3,000 tiles** and **50 MB**;
3. uses at most **4 parallel requests**;
4. sends a **User-Agent that identifies the app**.

What the app does about each (`ISDA/src/services/map/`):

| Term | How Linaw keeps it |
| --- | --- |
| User-started | Only **Save this area** on the Map tab creates a pack, after a confirmation that shows the size and attribution. Nothing downloads in the background |
| ≤ 3,000 tiles | `planRegion` counts tiles for zooms 6–14 over the visible bounds and refuses more than `MAX_PLANNED_TILES` (1,467: the lower of the cap and the size budget below). Larger views get "Zoom in to save this area" |
| ≤ 50 MB | We plan with 30 KB per tile plus 2 MB of style, sprites and glyphs, against 90% of 50 MB. While downloading, `offlineAreas` pauses a pack that passes 50 MB and marks it "Too big for one download"; it can't be resumed, only removed |
| User-Agent | `configureMapRequests()` adds `User-Agent: Linaw/<version> (...)` to requests for `tiles.openfreemap.org` |
| ≤ 4 parallel requests | **Not met yet.** See open items |

## Storage and failure behaviour

- Before downloading, Linaw checks that free space is at least the estimate plus 200 MB, which is room for photos and the database (NFR-06).
- Offline, or with the provider unreachable, a download won't start. A download that stops shows "Download stopped" and can be resumed from Saved areas.
- Cancelling a download removes the partial pack.
- Removing an area deletes only the MapLibre pack. Surveys, results and photos are in SQLite and the photo folder, and are never touched.
- If the basemap can't load (offline outside every saved area, or the provider is down), the map switches to a plain ground. Markers keep their places, and a banner points to History for coordinates. Capture, assessment and History never wait on the map.

## Open items

1. **Parallel requests.** Android?s install hook patches MapLibre React Native 11.5.2?s OkHttp dispatcher to four simultaneous requests across all hosts. It preserves the request transformer and fails on unsupported dependency versions. A native offline pack on a Redmi 12 5G (Android 15, ARM64 debug build) completed against a loopback fixture server: 42 tiles plus one style, four requests at peak, and the Linaw User-Agent on all 43 requests. The test made no public-provider requests. iOS still needs a request-level cap and device evidence.
2. **Tile size.** 30 KB per tile is an assumption. Measure real packs over Batangas and Laguna and adjust `ESTIMATED_TILE_BYTES`.
3. **"Download on Wi-Fi only"** (the Settings design) isn't built. Downloads currently go over any connection, after the size confirmation.
4. **Account scope.** Saved areas belong to the phone, not the account: tiles contain no survey data. Signing out with "remove from this phone" doesn't remove them. Revisit this if an area's location is judged sensitive.

## Proof before production

On one iPhone and one Android phone, using a release build:

- [ ] The Map tab shows three seeded surveys at the expected places, with correct callouts.
- [ ] Save an area of about 20 × 20 km around Taal Lake. Progress, then "Area saved", appear, and Saved areas lists its size.
- [ ] In airplane mode, the saved area renders; panning outside it shows "Offline · no saved map here" without crashing.
- [ ] Cold start in airplane mode: the map loads from the pack, or else shows the plain-ground banner. History and assessment still work.
- [ ] Turn the network off during a download: it shows "Download stopped", and **Resume download** finishes it.
- [ ] Remove the area: its tiles are gone, and all surveys and photos remain.
- [ ] Attribution is visible on the map in both online and offline modes.
- [ ] Export three surveys, share the file to Files or Drive, and open it in QGIS: three points at the expected places.

### Android local fixture results

On a Redmi 12 5G running Android 15, an ARM64 debug build downloaded a local raster fixture. When the fixture server began returning HTTP 503, Linaw showed **Download stopped** at 24% and paused the native pack. The server recorded no additional requests during the observation interval. After the server recovered, **Resume download** finished the pack.

With Wi-Fi off and airplane mode on, Linaw cold-started, rendered the cached fixture tiles inside the saved area, and showed the unsaved-area notice outside it. All three synthetic surveys remained visible in History. GeoJSON opened Android?s native share sheet in airplane mode. Removing the offline area left all three surveys in place. These checks used a local server and debug build. Production-provider checks, iOS, QGIS import, and release-build sign-off remain pending.
