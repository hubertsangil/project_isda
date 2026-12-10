/**
 * Map, pin preview, filters and Saved areas (#95) against fake points and areas.
 */
import React from 'react';
import { AccessibilityInfo, ActionSheetIOS, Alert, Dimensions, StyleSheet } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme';
import type { SurveyMapPoint } from '../../services/map/surveyMapPoints';
import type { OfflineAreas, SavedArea } from '../../services/map/offlineAreas';

jest.mock('@react-navigation/native', () => {
  const { createContext, useEffect } = require('react');
  return {
    NavigationContext: createContext(undefined),
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});
jest.mock('../../services/database', () => ({ getDatabase: jest.fn() }));
jest.mock('../../app/auth/AuthProvider', () => ({
  useAuthState: () => ({ status: 'signedIn', account: { userId: 'owner-a', email: 'a@example.com' } }),
}));
let mockConnected: boolean | null = true;
jest.mock('@react-native-community/netinfo', () => ({
  useNetInfo: () => ({ isConnected: mockConnected }),
  fetch: async () => ({ isConnected: mockConnected }),
}));

import { MapScreen } from './MapScreen';
import { MapPreviewScreen } from './MapPreviewScreen';
import { OfflineAreasScreen, REMOVE_AREA_MESSAGE } from './OfflineAreasScreen';
import { markerLabel } from './mapFormat';
import { NO_FILTERS, getFilterCard, getMapFilters, resetMapFiltersForTests, setMapFilters } from './mapFilters';
import { clusterLabel } from './mapFormat';
import { clusterZoom, clusterPoints, expansionZoom, fanOffsets } from './clusterPoints';
import { fanMarkerOffset } from './fanGeometry';
import { PhotoPin } from '../../components';
import { motion } from '../../theme';

const camera = require('@maplibre/maplibre-react-native').__camera as Record<'fitBounds' | 'flyTo' | 'jumpTo', jest.Mock>;

jest.setTimeout(20000);

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
// The empty states' pictures keep moving for as long as they're mounted.
afterEach(() => {
  ReactTestRenderer.act(() => mounted.splice(0).forEach(tree => tree.unmount()));
});

async function render(node: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>{node}</ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  mounted.push(tree);
  return tree;
}
const textOf = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root
    .findAll(n => (n.type as unknown) === 'Text')
    .flatMap(n => [n.props.children].flat(Infinity))
    .filter(c => typeof c === 'string' || typeof c === 'number')
    .join(' ');
const press = async (tree: ReactTestRenderer.ReactTestRenderer, label: string | RegExp) => {
  const matches = (l: unknown) => (typeof label === 'string' ? l === label : typeof l === 'string' && label.test(l));
  const [node] = tree.root.findAll(n => matches(n.props.accessibilityLabel) && typeof n.props.onPress === 'function');
  if (!node) throw new Error(`No pressable "${label}"`);
  await ReactTestRenderer.act(async () => {
    await node.props.onPress();
  });
};

const point = (n: number, extra: Partial<SurveyMapPoint> = {}): SurveyMapPoint => ({
  id: `s-${n}`,
  capturedAt: '2026-12-01T01:00:00.000Z',
  latitude: 14 + n / 100,
  longitude: 121 + n / 100,
  gpsAccuracyM: 14,
  waterBodyType: 'pond',
  hasPhoto: true,
  photoUri: `/data/captures/photos/s-${n}.jpg`,
  top: { speciesId: 'tilapia_nile', name: 'Tilapia', suitability: 'highly', score: 0.82 },
  suitable: [
    { speciesId: 'tilapia_nile', name: 'Tilapia', suitability: 'highly', score: 0.82 },
    { speciesId: 'milkfish', name: 'Bangus', suitability: 'moderately', score: 0.6 },
    { speciesId: 'carp_common', name: 'Carp', suitability: 'marginally', score: 0.35 },
  ],
  allUnsuitable: false,
  ...extra,
});

const POINTS = [
  point(1),
  point(2, {
    top: { speciesId: 'milkfish', name: 'Bangus', suitability: 'marginally', score: 0.3 },
    suitable: [{ speciesId: 'milkfish', name: 'Bangus', suitability: 'marginally', score: 0.3 }],
    hasPhoto: false,
    photoUri: null,
    waterBodyType: 'coastal',
  }),
  point(3, {
    top: { speciesId: 'tilapia_nile', name: 'Tilapia', suitability: 'unsuitable', score: 0.1 },
    suitable: [],
    allUnsuitable: true,
  }),
];

const area = (extra: Partial<SavedArea> = {}): SavedArea => ({
  id: 'a1',
  name: 'Area near 14.00° N, 121.00° E',
  bounds: [120.9, 13.9, 121.1, 14.1],
  createdAt: '2026-12-07T01:00:00.000Z',
  state: 'complete',
  percentage: 100,
  bytes: 24 * 1024 * 1024,
  estimatedBytes: 30 * 1024 * 1024,
  ...extra,
});

function fakeAreas(list: SavedArea[] = []): OfflineAreas & Record<string, jest.Mock> {
  return {
    list: jest.fn(async () => list),
    download: jest.fn(async (_plan, _name, listener) => {
      const a = area({ state: 'downloading', percentage: 0, bytes: 0 });
      listener?.(a);
      return a;
    }),
    resume: jest.fn(async () => undefined),
    pause: jest.fn(async () => undefined),
    remove: jest.fn(async () => undefined),
    watch: jest.fn(() => () => undefined),
  } as never;
}

beforeEach(() => {
  mockConnected = true;
  jest.restoreAllMocks();
  resetMapFiltersForTests();
  Object.values(camera).forEach(fn => typeof fn === 'function' && 'mockClear' in fn && fn.mockClear());
});

/** The Map with fakes for everything it reads. */
function mapScreen(props: Partial<React.ComponentProps<typeof MapScreen>> = {}) {
  return (
    <MapScreen
      loadPoints={async () => POINTS}
      areas={fakeAreas()}
      onOpenPoint={jest.fn()}
      onSavedAreas={jest.fn()}
      loadDefaultArea={async () => 'all'}
      saveDefaultArea={async () => true}
      {...props}
    />
  );
}
const markersOf = (tree: ReactTestRenderer.ReactTestRenderer) => tree.root.findAll(n => (n.type as unknown) === 'MLMarker');
const mapOf = (tree: ReactTestRenderer.ReactTestRenderer) => tree.root.find(n => (n.type as unknown) === 'MLMap');
/** The person zooms the map: clusters redraw for the new zoom. */
const zoomTo = (tree: ReactTestRenderer.ReactTestRenderer, zoom: number) =>
  ReactTestRenderer.act(async () =>
    mapOf(tree).props.onRegionDidChange({ nativeEvent: { bounds: [120, 13, 122, 15], zoom, userInteraction: true } }),
  );

test('zoomed out, pins that would overlap stack into one photo stack with their number', async () => {
  const onOpenPoint = jest.fn();
  const tree = await render(mapScreen({ onOpenPoint }));
  const [stack] = markersOf(tree);
  expect(markersOf(tree)).toHaveLength(1);
  expect(stack.props.anchor).toBe('bottom');
  expect(textOf({ root: stack } as never)).toContain('3');
  expect(clusterLabel(POINTS)).toBe('3 surveys here. 1 highly suitable, 1 marginally suitable, 1 none suit.');
  expect(stack.findAll(n => n.props.accessibilityLabel === clusterLabel(POINTS))).not.toHaveLength(0);

  // Tapping zooms in just past where the pins stand apart; no preview opens.
  await ReactTestRenderer.act(async () => stack.props.onPress());
  const [cluster] = clusterPoints(POINTS, 5);
  const call = camera.flyTo.mock.calls[0][0];
  expect(call.zoom).toBeCloseTo(clusterZoom(cluster, 5));
  expect(call.zoom).toBeGreaterThanOrEqual(expansionZoom(POINTS));
  await ReactTestRenderer.act(() => new Promise(r => setTimeout(r, motion.map.pin + 50)));
  expect(onOpenPoint).not.toHaveBeenCalled();

  // There, every pin stands alone.
  await zoomTo(tree, call.zoom);
  expect(markersOf(tree)).toHaveLength(3);
});

test('surveys at the very same spot fan out around it, and fold back on a map tap', async () => {
  const twin = point(4, { latitude: POINTS[0].latitude, longitude: POINTS[0].longitude });
  const onOpenPoint = jest.fn();
  const tree = await render(mapScreen({ loadPoints: async () => [POINTS[0], twin], onOpenPoint }));
  await zoomTo(tree, 18);
  // Even this close they can't be told apart.
  expect(markersOf(tree)).toHaveLength(1);
  await ReactTestRenderer.act(async () => markersOf(tree)[0].props.onPress());
  expect(camera.flyTo).toHaveBeenCalledWith(expect.objectContaining({ zoom: 18 }));
  await ReactTestRenderer.act(() => new Promise(r => setTimeout(r, motion.map.pin + 50)));

  const fanned = markersOf(tree).filter(m => m.props.offset);
  expect(fanned.map(m => m.props.id).sort()).toEqual(['s-1', 's-4']);
  expect(fanned[0].props.offset).not.toEqual(fanned[1].props.offset);
  // Each sits on the ring and draws its frame and stem as one shape, running
  // to the spot (no separate tip, line or spot marker).
  expect(markersOf(tree).some(m => m.props.id === 'fan-spot')).toBe(false);
  const rings = fanOffsets(2);
  for (const marker of fanned) {
    expect(marker.props.anchor).toBe('center');
    expect(rings.map(r => fanMarkerOffset(r))).toContainEqual(marker.props.offset);
    expect(marker.findByType(PhotoPin).props.silhouette).toBe(false);
    expect(marker.findAllByProps({ testID: 'fan-stem' }).length).toBeGreaterThan(0);
  }

  // A fanned pin opens its preview where it is.
  camera.flyTo.mockClear();
  await ReactTestRenderer.act(async () => fanned[0].props.onPress());
  expect(camera.flyTo).not.toHaveBeenCalled();
  expect(onOpenPoint).toHaveBeenCalledTimes(1);

  // A map tap flies them back into the spot, then the stack returns.
  await ReactTestRenderer.act(async () => mapOf(tree).props.onPress());
  expect(markersOf(tree).filter(m => m.props.offset)).toHaveLength(2);
  await ReactTestRenderer.act(() => new Promise(r => setTimeout(r, motion.map.fold + 50)));
  expect(markersOf(tree)).toHaveLength(1);
});

test('a stack where only some share a spot zooms in, leaving those as a smaller stack that fans', async () => {
  const spot = { latitude: 14, longitude: 121 };
  const mixed = [
    point(1, spot),
    point(2, spot),
    point(3, { latitude: 14, longitude: 121.004 }),
    point(4, { latitude: 14, longitude: 120.996 }),
  ];
  const tree = await render(mapScreen({ loadPoints: async () => mixed }));
  const ids = () => markersOf(tree).map(m => m.props.id).sort();
  const hints = () => markersOf(tree).map(m => m.findAll(n => n.props.accessibilityHint)[0].props.accessibilityHint);
  expect(ids()).toEqual(['s-1|s-2|s-3|s-4']);
  expect(hints()).toEqual(['Zooms in to separate them']);

  await ReactTestRenderer.act(async () => markersOf(tree)[0].props.onPress());
  const { zoom } = camera.flyTo.mock.calls[0][0];
  expect(zoom).toBeLessThan(motion.map.minPinZoom);
  await zoomTo(tree, zoom);
  await ReactTestRenderer.act(() => new Promise(r => setTimeout(r, motion.map.pin + 50)));
  expect(markersOf(tree).filter(m => m.props.offset)).toHaveLength(0);
  expect(ids()).toEqual(['s-1|s-2', 's-3', 's-4']);

  // The smaller stack fans on its own tap; each survey is drawn once.
  const twins = markersOf(tree).find(m => m.props.id === 's-1|s-2')!;
  expect(twins.findAll(n => n.props.accessibilityHint === 'Spreads them out')).not.toHaveLength(0);
  await ReactTestRenderer.act(async () => twins.props.onPress());
  await zoomTo(tree, motion.map.minPinZoom);
  await ReactTestRenderer.act(() => new Promise(r => setTimeout(r, motion.map.pin + 50)));
  expect(markersOf(tree).filter(m => m.props.offset).map(m => m.props.id).sort()).toEqual(['s-1', 's-2']);
  expect(ids()).toEqual(['s-1', 's-2', 's-3', 's-4']);
});

test('a fanned survey is never also drawn in a stack that forms closer in', async () => {
  // At zoom 10 survey 1 reaches its neighbour (2) but not the twins (3, 4) about
  // 30 m further on; closer in, 2 leaves it and would stack with the twins.
  const at = (n: number, longitude: number) =>
    point(n, { latitude: 14, longitude, capturedAt: `2026-12-01T0${9 - n}:00:00.000Z` });
  const surveys = [at(1, 121), at(2, 121.0465), at(3, 121.0468), at(4, 121.0468)];
  expect(clusterPoints(surveys, 16).map(c => c.key)).toEqual(['s-1', 's-2|s-3|s-4']);

  const tree = await render(mapScreen({ loadPoints: async () => surveys }));
  const ids = () => markersOf(tree).map(m => m.props.id).sort();
  await zoomTo(tree, 10);
  expect(ids()).toEqual(['s-1|s-2', 's-3|s-4']);
  await ReactTestRenderer.act(async () => markersOf(tree).find(m => m.props.id === 's-3|s-4')!.props.onPress());
  await zoomTo(tree, motion.map.minPinZoom);
  await ReactTestRenderer.act(() => new Promise(r => setTimeout(r, motion.map.pin + 50)));
  expect(ids()).toEqual(['s-1', 's-2', 's-3', 's-4']);
});

test('plots each survey as a photo pin whose tip sits on its coordinates, labelled in words', async () => {
  const tree = await render(mapScreen());
  await zoomTo(tree, 18);
  const markers = markersOf(tree);
  expect(markers.map(m => m.props.lngLat)).toEqual(POINTS.map(p => [p.longitude, p.latitude]));
  expect(markers.every(m => m.props.anchor === 'bottom')).toBe(true);

  expect(markerLabel(POINTS[0])).toContain('Tilapia · Highly suitable');
  expect(markerLabel(POINTS[0])).toContain('Also suits Bangus and Carp');
  expect(markerLabel(POINTS[1])).toContain('Photo not available');
  // All unsuitable is never a recommendation.
  expect(markerLabel(POINTS[2])).toContain('None of the 5 species suit these conditions');
  expect(markerLabel(POINTS[2])).not.toContain('Tilapia');
  expect(tree.root.findAll(n => n.props.accessibilityLabel === markerLabel(POINTS[1]))).not.toHaveLength(0);

  // Two fish bubbles, then "+1".
  const pin = markers[0].findByProps({ accessibilityLabel: markerLabel(POINTS[0]) });
  expect(textOf({ root: pin } as never)).toContain('+1');
  // The map data's credit is off the map, one tap away on the ⓘ control.
  expect(textOf(tree)).not.toContain('© OpenStreetMap contributors');
  await press(tree, 'Map credits');
  expect(textOf(tree)).toContain('© OpenStreetMap contributors');
  expect(textOf(tree)).toContain('OpenFreeMap');
  // A tap on the map puts it away.
  await ReactTestRenderer.act(async () => mapOf(tree).props.onPress());
  expect(textOf(tree)).not.toContain('© OpenStreetMap contributors');
});

test('tapping a pin flies in close, clear of its neighbours, then opens its preview', async () => {
  const onOpenPoint = jest.fn();
  const tree = await render(mapScreen({ onOpenPoint }));
  await zoomTo(tree, 13);
  expect(markersOf(tree)).toHaveLength(3);
  await ReactTestRenderer.act(async () => markersOf(tree)[1].props.onPress());

  // Neighbours already stand apart at 13, so street level (16) is enough.
  expect(camera.flyTo).toHaveBeenCalledWith(
    expect.objectContaining({ center: [POINTS[1].longitude, POINTS[1].latitude], zoom: motion.map.minPinZoom, duration: motion.map.pin }),
  );
  expect(onOpenPoint).not.toHaveBeenCalled();
  await ReactTestRenderer.act(() => new Promise(r => setTimeout(r, motion.map.pin + 50)));
  expect(onOpenPoint).toHaveBeenCalledTimes(1);
  expect(onOpenPoint).toHaveBeenCalledWith(POINTS[1]);
});

test('under Reduce Motion a pin jumps in and opens at once', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const onOpenPoint = jest.fn();
  const tree = await render(mapScreen({ onOpenPoint }));
  await zoomTo(tree, 13);
  await ReactTestRenderer.act(async () => markersOf(tree)[0].props.onPress());
  expect(camera.jumpTo).toHaveBeenCalledWith(expect.objectContaining({ zoom: motion.map.minPinZoom }));
  expect(camera.flyTo).not.toHaveBeenCalled();
  expect(onOpenPoint).toHaveBeenCalledWith(POINTS[0]);
});

test('the filter sheet is always up: its chips narrow the pins, say how many are left, and clear', async () => {
  const tree = await render(mapScreen());
  await zoomTo(tree, 18);
  expect(textOf(tree)).toContain('All surveys');
  // Suitability chips carry their glyphs and words, so the sheet is also the legend.
  expect(textOf(tree)).toContain('None suit');
  // A larger, heavier title than the rest of the map chrome.
  const title = tree.root.findAll(n => (n.type as unknown) === 'Text' && n.props.children === 'Filters')[0];
  expect(StyleSheet.flatten(title.props.style)).toEqual(expect.objectContaining({ fontSize: 22, fontWeight: '700' }));

  await press(tree, 'Highly suitable');
  expect(getMapFilters().classes).toEqual(['highly']);
  expect(markersOf(tree).map(m => m.props.id)).toEqual(['s-1']);
  expect(textOf(tree)).toContain('1 of 3 surveys');
  expect(textOf(tree)).toContain('1 on');
  await press(tree, 'Clear filters');
  expect(getMapFilters()).toEqual(NO_FILTERS);

  // Species: a pin matches when the fish is among its suitable species.
  await ReactTestRenderer.act(async () => setMapFilters({ ...NO_FILTERS, species: ['milkfish'] }));
  expect(markersOf(tree).map(m => m.props.id)).toEqual(['s-1', 's-2']);
  // Across groups every choice must match.
  await ReactTestRenderer.act(async () => setMapFilters({ ...NO_FILTERS, species: ['milkfish'], waterBodies: ['coastal'] }));
  expect(markersOf(tree).map(m => m.props.id)).toEqual(['s-2']);

  await ReactTestRenderer.act(async () => setMapFilters({ ...NO_FILTERS, species: ['snakehead_striped'] }));
  expect(markersOf(tree)).toHaveLength(0);
  expect(textOf(tree)).toContain('No surveys match these filters');
  await press(tree, 'Clear filters');
  expect(markersOf(tree)).toHaveLength(3);
});

test('the area pill opens on the default area and switches, frames and pins a default', async () => {
  const saveDefaultArea = jest.fn(async () => true);
  const tree = await render(
    mapScreen({ areas: fakeAreas([area()]), loadDefaultArea: async () => 'a1', saveDefaultArea }),
  );
  // Opens framed on the pinned area.
  expect(camera.fitBounds).toHaveBeenCalledWith(area().bounds, expect.objectContaining({ duration: 0 }));
  await press(tree, 'Area: Area near 14.00° N, 121.00° E');
  const text = textOf(tree);
  expect(text).toContain('All surveys');
  expect(text).toContain('Default · Available offline · 24 MB');
  expect(text).toContain('New area');
  expect(text).toContain('Manage areas');

  await press(tree, 'Make All surveys the default');
  expect(saveDefaultArea).toHaveBeenCalledWith('all');

  camera.fitBounds.mockClear();
  await press(tree, /^All surveys\./);
  expect(camera.fitBounds).toHaveBeenCalledTimes(1);
  expect(camera.fitBounds.mock.calls[0][0]).not.toEqual(area().bounds);
  expect(tree.root.findAll(n => n.props.accessibilityLabel === 'Area: All surveys')).not.toHaveLength(0);
});

test('a pinned area that was removed falls back to all surveys', async () => {
  await render(mapScreen({ loadDefaultArea: async () => 'gone' }));
  expect(camera.fitBounds).toHaveBeenCalledTimes(1);
  expect(camera.fitBounds.mock.calls[0][0]).not.toEqual(area().bounds);
});

test('the compass sits under the controls, and the area list is full width and scrolls', async () => {
  const tree = await render(mapScreen({ areas: fakeAreas([area()]) }));
  const { top } = mapOf(tree).props.compassPosition;
  // Below the safe area and the 48 pt control stack.
  expect(top).toBeGreaterThanOrEqual(metrics.insets.top + 48);
  expect(mapOf(tree).props.compassHiddenFacingNorth).toBe(true);

  await press(tree, 'Area: All surveys');
  const menu = tree.root.find(n => n.props.testID === 'area-menu' && typeof n.type !== 'string');
  expect(menu.props.style.maxHeight).toBe(Math.round(Dimensions.get('window').height * 0.6));
});

test('the map controls can’t be tapped or read while the area list covers them', async () => {
  const tree = await render(mapScreen());
  const controls = () => tree.root.find(n => typeof n.type === 'string' && n.props.testID === 'map-controls').props;
  expect(controls().pointerEvents).toBe('auto');
  await press(tree, 'Area: All surveys');
  expect(controls()).toMatchObject({
    pointerEvents: 'none',
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
  });
});

test('when the basemap fails, markers stay on a plain ground and coordinates are pointed to', async () => {
  const tree = await render(mapScreen());
  await zoomTo(tree, 18);
  const map = () => tree.root.find(n => (n.type as unknown) === 'MLMap');
  expect(map().props.mapStyle).toBe('https://tiles.openfreemap.org/styles/liberty');

  await ReactTestRenderer.act(async () => map().props.onDidFailLoadingMap());
  expect(typeof map().props.mapStyle).toBe('object');
  expect(tree.root.findAll(n => (n.type as unknown) === 'MLMarker')).toHaveLength(3);
  expect(textOf(tree)).toContain('Map not available here');
  expect(textOf(tree)).toContain('coordinates are still in History');
});

test('offline outside a saved area says so; New area needs a connection', async () => {
  mockConnected = false;
  const tree = await render(mapScreen({ areas: fakeAreas([area()]) }));
  const map = tree.root.find(n => (n.type as unknown) === 'MLMap');
  await ReactTestRenderer.act(async () => map.props.onRegionDidChange({ nativeEvent: { bounds: [125, 10, 125.1, 10.1] } }));
  expect(textOf(tree)).toContain('Offline · no saved map here');
  await ReactTestRenderer.act(async () => map.props.onRegionDidChange({ nativeEvent: { bounds: [120.95, 13.95, 121.05, 14.05] } }));
  expect(textOf(tree)).toContain('Offline · saved map');
  await press(tree, 'Area: All surveys');
  expect(textOf(tree)).toContain('Connect to the internet to save an area');
  const newArea = tree.root.findAll(n => /^New area\./.test(n.props.accessibilityLabel ?? '') && n.props.onPress)[0];
  expect(newArea.props.disabled).toBe(true);
});

test('New area frames the map, then shows the size and attribution before downloading with cancel', async () => {
  const areas = fakeAreas();
  const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
    buttons?.find(b => b.text === 'Save area')?.onPress?.();
  });
  const tree = await render(mapScreen({ areas }));
  await press(tree, 'Area: All surveys');
  await press(tree, /^New area\./);
  expect(textOf(tree)).toContain('Move and zoom the map until the frame holds the area you work in.');
  await press(tree, 'Save this area');

  expect(alert).toHaveBeenCalledWith('Save this area for offline use?', expect.stringMatching(/About .*MB.*OpenStreetMap.*OpenFreeMap/), expect.any(Array));
  expect(areas.download).toHaveBeenCalled();
  expect(textOf(tree)).toContain('Saving map area…');
  await press(tree, 'Cancel download');
  expect(areas.remove).toHaveBeenCalledWith('a1');
});

test('the preview shows result, score, photo availability and coordinates, and opens the survey', async () => {
  const onView = jest.fn();
  const tree = await render(<MapPreviewScreen point={POINTS[0]} onViewSurvey={onView} />);
  const text = textOf(tree);
  expect(text).toContain('Tilapia · Highly suitable');
  expect(text).toContain('Score 0.82');
  expect(text).toContain('Photo on this phone');
  expect(text).toContain('14.01000, 121.01000');
  await press(tree, 'View survey');
  expect(onView).toHaveBeenCalled();

  // Every suitable fish, each with its class in words.
  expect(text).toContain('Bangus');
  expect(text).toContain('Moderately suitable');
  expect(text).toContain('Carp');

  const none = textOf(await render(<MapPreviewScreen point={POINTS[2]} onViewSurvey={jest.fn()} />));
  expect(none).toContain('None of the 5 species suit these conditions');
  expect(none).not.toContain('Score');
});

test('Saved areas shows state and size, resumes a stopped download and removes after confirming', async () => {
  const areas = fakeAreas([area(), area({ id: 'a2', name: 'Laguna', state: 'failed', percentage: 40, bytes: 1e6 })]);
  const sheet = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation((options, cb) => {
    expect(options.message).toBe(REMOVE_AREA_MESSAGE);
    cb(0);
  });
  const saveDefaultArea = jest.fn(async () => true);
  const tree = await render(
    <OfflineAreasScreen areas={areas} loadDefaultArea={async () => 'all'} saveDefaultArea={saveDefaultArea} />,
  );
  const text = textOf(tree);
  expect(text).toContain('Available offline · 24 MB');
  expect(text).toContain('Download stopped · 40%');
  expect(text).toContain('Your surveys and photos stay on this phone');

  await press(tree, /^Resume download, /);
  expect(areas.resume).toHaveBeenCalledWith('a2');

  // Only a finished area can be the default.
  expect(tree.root.findAll(n => n.props.label === 'Set as default map' && n.props.onPress)).toHaveLength(1);
  await press(tree, /^Set as default map, /);
  expect(saveDefaultArea).toHaveBeenCalledWith('a1');
  expect(textOf(tree)).toContain('Default map area');

  const [removeFirst] = tree.root.findAll(n => /^Remove area, /.test(n.props.accessibilityLabel) && typeof n.props.onPress === 'function');
  await ReactTestRenderer.act(async () => {
    await removeFirst.props.onPress();
  });
  expect(sheet).toHaveBeenCalled();
  expect(areas.remove).toHaveBeenCalledWith('a1');
});

test('Saved areas empty state explains how to save one', async () => {
  const text = textOf(await render(<OfflineAreasScreen areas={fakeAreas([])} loadDefaultArea={async () => 'all'} />));
  expect(text).toContain('No saved areas');
  expect(text).toContain('choose New area');
});

/** Text VoiceOver can't reach: inside a group the sheet has hidden. */
const hiddenText = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root
    .findAll(n => typeof n.type === 'string' && n.props.accessibilityElementsHidden === true)
    .flatMap(n => n.findAll(c => (c.type as unknown) === 'Text'))
    .flatMap(n => [n.props.children].flat(Infinity))
    .filter(c => typeof c === 'string')
    .join(' ');

test('the filter sheet drags between its head, the suitability chips and every filter, in rows', async () => {
  const tree = await render(mapScreen());
  const sheet = tree.root.findByProps({ testID: 'filter-sheet' });
  // Every group is there, chips wrapping in rows, never a sideways-scrolling row.
  expect(sheet.findAll(n => n.props.horizontal === true)).toHaveLength(0);
  expect(textOf(tree)).toContain('Tilapia');
  expect(textOf(tree)).toContain('Coastal');

  // It starts at peek: the suitability chips show, the rest wait below.
  expect(getFilterCard().detent).toBe('peek');
  expect(hiddenText(tree)).toContain('Tilapia');
  expect(hiddenText(tree)).not.toContain('None suit');

  // Tapping the head pulls it all the way up.
  await press(tree, /^Filters\./);
  expect(getFilterCard().detent).toBe('open');
  expect(hiddenText(tree)).toBe('');

  // VoiceOver steps it down a height at a time, to the head alone.
  const head = () => tree.root.findAll(n => /^Filters\./.test(String(n.props.accessibilityLabel)) && n.props.onAccessibilityAction)[0];
  expect(head().props.accessibilityActions.map((a: { name: string }) => a.name)).toEqual(['collapse']);
  await ReactTestRenderer.act(async () => head().props.onAccessibilityAction({ nativeEvent: { actionName: 'collapse' } }));
  expect(getFilterCard().detent).toBe('peek');
  await ReactTestRenderer.act(async () => head().props.onAccessibilityAction({ nativeEvent: { actionName: 'collapse' } }));
  expect(getFilterCard().detent).toBe('closed');
  expect(head().props.accessibilityState).toEqual({ expanded: false });
  expect(hiddenText(tree)).toContain('None suit');
  expect(head().props.accessibilityActions.map((a: { name: string }) => a.name)).toEqual(['expand']);
  await press(tree, /^Filters\./);
  expect(getFilterCard().detent).toBe('peek');
});

