/**
 * Map, marker preview and Saved areas (#95) against fake points and areas.
 */
import React from 'react';
import { ActionSheetIOS, Alert } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme';
import type { SurveyMapPoint } from '../../services/map/surveyMapPoints';
import type { OfflineAreas, SavedArea } from '../../services/map/offlineAreas';

jest.mock('@react-navigation/native', () => {
  const { useEffect } = require('react');
  return { useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) };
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

jest.setTimeout(20000);

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

async function render(node: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>{node}</ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  return tree;
}
const textOf = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root
    .findAll(n => (n.type as unknown) === 'Text')
    .flatMap(n => [n.props.children].flat(Infinity))
    .filter(c => typeof c === 'string' || typeof c === 'number')
    .join(' ');
const press = async (tree: ReactTestRenderer.ReactTestRenderer, label: string) => {
  const [node] = tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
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
  top: { name: 'Tilapia', suitability: 'highly', score: 0.82 },
  allUnsuitable: false,
  ...extra,
});

const POINTS = [
  point(1),
  point(2, { top: { name: 'Bangus', suitability: 'marginally', score: 0.3 }, hasPhoto: false, photoUri: null }),
  point(3, { top: { name: 'Tilapia', suitability: 'unsuitable', score: 0.1 }, allUnsuitable: true }),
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
});

test('plots each owned survey as a marker at its coordinates, labelled in words', async () => {
  const onOpenPoint = jest.fn();
  const tree = await render(<MapScreen loadPoints={async () => POINTS} areas={fakeAreas()} onOpenPoint={onOpenPoint} onSavedAreas={jest.fn()} />);

  const markers = tree.root.findAll(n => (n.type as unknown) === 'MLMarker');
  expect(markers.map(m => m.props.lngLat)).toEqual(POINTS.map(p => [p.longitude, p.latitude]));
  expect(markerLabel(POINTS[0])).toContain('Tilapia · Highly suitable');
  expect(markerLabel(POINTS[1])).toContain('Photo not available');
  // All unsuitable is never a recommendation.
  expect(markerLabel(POINTS[2])).toContain('None of the 5 species suit these conditions');
  expect(markerLabel(POINTS[2])).not.toContain('Tilapia');

  expect(tree.root.findAll(n => n.props.accessibilityLabel === markerLabel(POINTS[1]))).not.toHaveLength(0);
  await ReactTestRenderer.act(async () => markers[1].props.onPress());
  expect(onOpenPoint).toHaveBeenCalledTimes(1);
  expect(onOpenPoint).toHaveBeenCalledWith(POINTS[1]);
  expect(textOf(tree)).toContain('© OpenStreetMap contributors');
});

test('when the basemap fails, markers stay on a plain ground and coordinates are pointed to', async () => {
  const tree = await render(<MapScreen loadPoints={async () => POINTS} areas={fakeAreas()} onOpenPoint={jest.fn()} onSavedAreas={jest.fn()} />);
  const map = () => tree.root.find(n => (n.type as unknown) === 'MLMap');
  expect(map().props.mapStyle).toBe('https://tiles.openfreemap.org/styles/liberty');

  await ReactTestRenderer.act(async () => map().props.onDidFailLoadingMap());
  expect(typeof map().props.mapStyle).toBe('object');
  expect(tree.root.findAll(n => (n.type as unknown) === 'MLMarker')).toHaveLength(3);
  expect(textOf(tree)).toContain('Map not available here');
  expect(textOf(tree)).toContain('coordinates are still in History');
});

test('offline outside a saved area says so; Save this area needs a connection', async () => {
  mockConnected = false;
  const tree = await render(<MapScreen loadPoints={async () => POINTS} areas={fakeAreas([area()])} onOpenPoint={jest.fn()} onSavedAreas={jest.fn()} />);
  const map = tree.root.find(n => (n.type as unknown) === 'MLMap');
  await ReactTestRenderer.act(async () => map.props.onRegionDidChange({ nativeEvent: { bounds: [125, 10, 125.1, 10.1] } }));
  expect(textOf(tree)).toContain('Offline · no saved map here');
  await ReactTestRenderer.act(async () => map.props.onRegionDidChange({ nativeEvent: { bounds: [120.95, 13.95, 121.05, 14.05] } }));
  expect(textOf(tree)).toContain('Offline · saved map');
  expect(textOf(tree)).toContain('Connect to the internet to save an area.');
});

test('Save this area shows the size and attribution first, then download progress with cancel', async () => {
  const areas = fakeAreas();
  const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
    buttons?.find(b => b.text === 'Save area')?.onPress?.();
  });
  const tree = await render(<MapScreen loadPoints={async () => POINTS} areas={areas} onOpenPoint={jest.fn()} onSavedAreas={jest.fn()} />);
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
  const tree = await render(<OfflineAreasScreen areas={areas} />);
  const text = textOf(tree);
  expect(text).toContain('Available offline · 24 MB');
  expect(text).toContain('Download stopped · 40%');
  expect(text).toContain('Your surveys and photos stay on this phone');

  await press(tree, 'Resume download');
  expect(areas.resume).toHaveBeenCalledWith('a2');

  const [removeFirst] = tree.root.findAll(n => n.props.accessibilityLabel === 'Remove area' && typeof n.props.onPress === 'function');
  await ReactTestRenderer.act(async () => {
    await removeFirst.props.onPress();
  });
  expect(sheet).toHaveBeenCalled();
  expect(areas.remove).toHaveBeenCalledWith('a1');
});

test('Saved areas empty state explains how to save one', async () => {
  const text = textOf(await render(<OfflineAreasScreen areas={fakeAreas([])} />));
  expect(text).toContain('No saved areas');
  expect(text).toContain('Save this area');
});
