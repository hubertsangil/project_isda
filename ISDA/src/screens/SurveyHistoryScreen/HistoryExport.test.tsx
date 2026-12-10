/**
 * History → Select → Export GeoJSON (#95, F-07) against a fake source and a stubbed file writer.
 */
import React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme';
import type { SurveyHistoryItem, SurveyHistorySource } from '../../services/surveyHistoryV2';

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
const mockWrite = jest.fn();
const mockShare = jest.fn();
jest.mock('../../services/export/exportSurveys', () => {
  const actual = jest.requireActual('../../services/export/exportSurveys');
  return { ...actual, writeSurveyExport: (...a: unknown[]) => mockWrite(...a), shareSurveyExport: (...a: unknown[]) => mockShare(...a) };
});

import { HistoryScreen } from './HistoryScreen';
import { EXPORT_DISCLOSURE, ExportError } from '../../services/export/exportSurveys';

jest.setTimeout(20000);

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
// Unmounted after each test so FlatList's deferred render timer can't log once Jest is done.
const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
afterEach(() => {
  ReactTestRenderer.act(() => mounted.splice(0).forEach(t => t.unmount()));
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
const pressWhere = async (tree: ReactTestRenderer.ReactTestRenderer, match: (label: string) => boolean) => {
  const [node] = tree.root.findAll(n => typeof n.props.accessibilityLabel === 'string' && match(n.props.accessibilityLabel) && typeof n.props.onPress === 'function');
  if (!node) throw new Error('No matching pressable');
  await ReactTestRenderer.act(async () => {
    await node.props.onPress();
  });
};
const press = (tree: ReactTestRenderer.ReactTestRenderer, label: string) => pressWhere(tree, l => l === label);

const item = (n: number): SurveyHistoryItem => ({
  id: `s-${n}`,
  capturedAt: `2026-12-0${n}T01:00:00.000Z`,
  waterBodyType: n === 2 ? 'river' : 'pond',
  photoUri: null,
  photoStatus: 'present',
  syncState: 'never',
  restored: false,
  top: { name: 'Tilapia', suitability: 'highly' },
  allUnsuitable: false,
});

const source = (): SurveyHistorySource => ({
  list: jest.fn(async () => ({ items: [item(1), item(2), item(3)] })),
  detail: jest.fn(),
  updateNotes: jest.fn(),
  dismissSupersededNotes: jest.fn(),
  deleteSurvey: jest.fn(),
});

beforeEach(() => {
  jest.restoreAllMocks();
  mockWrite.mockReset();
  mockShare.mockReset();
});

test('selecting rows toggles them instead of opening; empty selection says what to do', async () => {
  const onOpen = jest.fn();
  const tree = await render(<HistoryScreen source={source()} onOpen={onOpen} onStartAssessment={jest.fn()} />);
  await press(tree, 'Select');
  expect(textOf(tree)).toContain('Select surveys to export');

  await press(tree, 'Export GeoJSON');
  expect(textOf(tree)).toContain('No surveys selected');
  expect(mockWrite).not.toHaveBeenCalled();

  await pressWhere(tree, l => l.startsWith('River'));
  expect(onOpen).not.toHaveBeenCalled();
  expect(textOf(tree)).toContain('1 selected');
});

test('export shows the location and notes disclosure, then writes and shares only the selection', async () => {
  const src = source();
  const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
    buttons?.find(b => b.text === 'Export and share')?.onPress?.();
  });
  mockWrite.mockResolvedValue({ path: '/data/docs/exports/f.geojson', name: 'f.geojson', count: 2 });
  mockShare.mockResolvedValue('cancelled');
  const tree = await render(<HistoryScreen source={src} onOpen={jest.fn()} onStartAssessment={jest.fn()} />);
  await press(tree, 'Select');
  await pressWhere(tree, l => l.startsWith('River'));
  await pressWhere(tree, l => l.includes('Dec 3') || l.startsWith('Pond'));
  await press(tree, 'Export GeoJSON');

  expect(alert).toHaveBeenCalledWith('Export 2 surveys?', expect.stringContaining(EXPORT_DISCLOSURE), expect.any(Array));
  expect(alert.mock.calls[0][1]).toContain('isn’t a backup');
  expect(mockWrite).toHaveBeenCalledWith(src, expect.arrayContaining(['s-2']));
  expect(mockWrite.mock.calls[0][1]).toHaveLength(2);
  expect(mockShare).toHaveBeenCalled();
  // Cancelled sharing: the file stays, nothing is deleted, selection mode ends.
  expect(src.deleteSurvey).not.toHaveBeenCalled();
  expect(textOf(tree)).toContain('Saved f.geojson on this phone');
});

test('a write failure is explained and leaves the selection to retry', async () => {
  jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
    buttons?.find(b => b.text === 'Export and share')?.onPress?.();
  });
  mockWrite.mockRejectedValue(new ExportError('diskFull', 'Not enough space to export'));
  const tree = await render(<HistoryScreen source={source()} onOpen={jest.fn()} onStartAssessment={jest.fn()} />);
  await press(tree, 'Select');
  await press(tree, 'Select all');
  expect(textOf(tree)).toContain('3 selected');
  await press(tree, 'Export GeoJSON');
  expect(textOf(tree)).toContain('Not enough space to export');
  expect(textOf(tree)).toContain('3 selected');
  expect(mockShare).not.toHaveBeenCalled();
});
