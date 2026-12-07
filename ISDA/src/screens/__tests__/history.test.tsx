/**
 * History and Survey detail screens (#93) against a fake HistoryApi.
 */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme';

jest.mock('@react-navigation/native', () => {
  const { useEffect } = require('react');
  return { useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) };
});
jest.mock('../../services/database', () => ({ getDatabase: jest.fn() }));
jest.mock('../../app/auth/AuthProvider', () => ({
  useAuthState: () => ({ status: 'signedIn', account: { userId: 'owner-a', email: 'a@example.com' } }),
}));
let mockBackup = { enabled: false, epoch: null as number | null };
jest.mock('../../app/backup/useBackup', () => ({
  useBackup: () => ({ settings: { ...mockBackup, lastSuccessAt: null, clearedElsewhere: false }, loaded: true, busy: false }),
}));

import { HistoryScreen } from '../HistoryScreen/HistoryScreen';
import { DELETE_MESSAGE_CLOUD, DELETE_MESSAGE_LOCAL, SurveyDetailScreen } from '../HistoryScreen/SurveyDetailScreen';
import type { HistoryApi } from '../HistoryScreen/historyApi';
import type { SurveyDetail, SurveySummary } from '../../services/surveyHistory';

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
/** Every rendered string (FlatList props hold elements, so the JSON tree can't be stringified). */
const textOf = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root
    .findAll(n => (n.type as unknown) === 'Text')
    .flatMap(n => [n.props.children].flat(Infinity))
    .filter(c => typeof c === 'string' || typeof c === 'number')
    .join(' ');
const press = async (tree: ReactTestRenderer.ReactTestRenderer, label: string) => {
  const node = tree.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
  await ReactTestRenderer.act(async () => {
    await node.props.onPress();
  });
};

const summary = (n: number, extra: Partial<SurveySummary> = {}): SurveySummary => ({
  surveyId: `s-${n}`,
  capturedAt: '2026-12-01T01:00:00.000Z',
  waterBodyType: 'pond',
  photoUri: null,
  photoStatus: 'present',
  syncState: 'never',
  restored: false,
  top: { commonName: 'Nile tilapia', localName: 'Tilapia', suitabilityClass: 'highly' },
  allUnsuitable: false,
  ...extra,
});

const detail = (extra: Partial<SurveyDetail> = {}): SurveyDetail => ({
  surveyId: 's-1',
  capturedAt: '2026-12-01T01:00:00.000Z',
  latitude: 14.58,
  longitude: 121.05,
  gpsAccuracyM: 8,
  photoUri: '/data/captures/photos/s-1.jpg',
  photoStatus: 'present',
  fuClass: 9,
  hueAngle: 105,
  illumination: 'sunny',
  glareRatio: 0.1,
  temperatureC: 28,
  temperatureSource: 'assumed',
  salinityPpt: 0,
  salinitySource: 'assumed',
  waterBodyType: 'pond',
  hsiModelVersion: 'hsi-ts-1',
  opticsModelVersion: 'optics-wacodi-1',
  notes: null,
  notesEditedAt: null,
  supersededNotes: null,
  syncState: 'never',
  restored: false,
  recommendations: [1, 2, 3, 4, 5].map(rank => ({
    rank,
    tied: false,
    speciesId: `sp-${rank}`,
    profileVersion: 1,
    commonName: `Species ${rank}`,
    localName: `Local ${rank}`,
    scientificName: `Sci ${rank}`,
    siTemperature: 0.9,
    siSalinity: 1,
    hsiScore: 0.9 - rank * 0.1,
    suitabilityClass: rank === 1 ? 'highly' : 'moderately',
  })),
  ...extra,
});

const fakeApi = (over: Partial<HistoryApi> = {}): HistoryApi => ({
  listPage: jest.fn(async () => ({ items: [], hasMore: false })),
  getDetail: jest.fn(async () => detail()),
  saveNotes: jest.fn(async (_o, _s, notes: string) => ({ status: 'updated' as const, notes: notes.trim() || null })),
  dismissSuperseded: jest.fn(async () => {}),
  remove: jest.fn(async () => ({ status: 'deleted' as const, photoUri: null, intentRecorded: false })),
  ...over,
});

beforeEach(() => {
  mockBackup = { enabled: false, epoch: null };
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('HistoryScreen', () => {
  test('empty state offers Start assessment', async () => {
    const onStart = jest.fn();
    const tree = await render(<HistoryScreen api={fakeApi()} onOpen={jest.fn()} onStart={onStart} />);
    expect(textOf(tree)).toContain('No assessments yet');
    await press(tree, 'Start assessment');
    expect(onStart).toHaveBeenCalled();
  });

  test('lists the owner’s surveys with result, backup state and missing photos', async () => {
    const api = fakeApi({
      listPage: jest.fn(async () => ({
        items: [
          summary(1),
          summary(2, { syncState: 'synced', photoStatus: 'not_backed_up', restored: true }),
          summary(3, { allUnsuitable: true, top: { commonName: 'x', localName: 'x', suitabilityClass: 'unsuitable' } }),
        ],
        hasMore: false,
      })),
    });
    const onOpen = jest.fn();
    const tree = await render(<HistoryScreen api={api} onOpen={onOpen} onStart={jest.fn()} />);
    expect(api.listPage).toHaveBeenCalledWith('owner-a', 0);
    const text = textOf(tree);
    expect(text).toContain('3 surveys');
    expect(text).toContain('Tilapia · Highly suitable');
    expect(text).toContain('None suit these conditions');
    expect(text).toContain('photo not available');
    expect(text).toContain('Backed up');
    expect(text).toContain('Saved on this phone');
    const [row] = tree.root.findAll(
      n => typeof n.props.onPress === 'function' && n.props.accessibilityHint === 'Opens the survey',
    );
    await ReactTestRenderer.act(async () => row.props.onPress());
    expect(onOpen).toHaveBeenCalledWith('s-1');
  });

  test('a read failure shows an error with retry', async () => {
    const listPage = jest
      .fn()
      .mockRejectedValueOnce(new Error('locked'))
      .mockResolvedValueOnce({ items: [summary(1)], hasMore: false });
    const tree = await render(<HistoryScreen api={fakeApi({ listPage })} onOpen={jest.fn()} onStart={jest.fn()} />);
    expect(textOf(tree)).toContain('Couldn’t load your surveys');
    await press(tree, 'Try again');
    expect(textOf(tree)).toContain('Tilapia · Highly suitable');
  });

  test('loads the next page at the end of the list', async () => {
    const listPage = jest
      .fn()
      .mockResolvedValueOnce({ items: [summary(1)], hasMore: true })
      .mockResolvedValueOnce({ items: [summary(2)], hasMore: false });
    const tree = await render(<HistoryScreen api={fakeApi({ listPage })} onOpen={jest.fn()} onStart={jest.fn()} />);
    const list = tree.root.find(n => n.props.testID === 'history-list' && typeof n.props.onEndReached === 'function');
    await ReactTestRenderer.act(async () => list.props.onEndReached());
    expect(listPage).toHaveBeenLastCalledWith('owner-a', 1);
    expect(textOf(tree)).toContain('2 surveys');
  });
});

describe('SurveyDetailScreen', () => {
  test('shows stored results, readings and provenance', async () => {
    const tree = await render(<SurveyDetailScreen surveyId="s-1" api={fakeApi()} onClose={jest.fn()} />);
    const text = textOf(tree);
    expect(text).toContain('Local 1');
    expect(text).toContain('hsi-ts-1');
    expect(text).toContain('optics-wacodi-1');
    expect(text).toContain('Assumed');
    expect(text).toContain('never recalculated');
  });

  test('a restored survey shows the no-photo placeholder', async () => {
    const api = fakeApi({ getDetail: jest.fn(async () => detail({ photoUri: null, photoStatus: 'not_backed_up', restored: true })) });
    const tree = await render(<SurveyDetailScreen surveyId="s-1" api={api} onClose={jest.fn()} />);
    expect(textOf(tree)).toContain('Photo not available — backups don’t include photos');
  });

  test('an absent or foreign survey reveals nothing', async () => {
    const api = fakeApi({ getDetail: jest.fn(async () => null) });
    const tree = await render(<SurveyDetailScreen surveyId="someone-elses" api={api} onClose={jest.fn()} />);
    const text = textOf(tree);
    expect(text).toContain('Survey not found');
    expect(text).not.toContain('hsi-ts-1');
  });

  test('saving notes sends only the notes and recovers from a failure', async () => {
    const saveNotes = jest
      .fn()
      .mockRejectedValueOnce(new Error('disk full'))
      .mockResolvedValueOnce({ status: 'updated', notes: 'Murky' });
    const tree = await render(<SurveyDetailScreen surveyId="s-1" api={fakeApi({ saveNotes })} onClose={jest.fn()} />);
    const field = tree.root.find(n => n.props.accessibilityLabel === 'Notes' && typeof n.props.onChangeText === 'function');
    await ReactTestRenderer.act(async () => field.props.onChangeText(' Murky '));
    await press(tree, 'Save notes');
    expect(textOf(tree)).toContain('Couldn’t save notes. Nothing was lost.');
    await press(tree, 'Try again');
    expect(saveNotes).toHaveBeenLastCalledWith('owner-a', 's-1', ' Murky ');
    expect(textOf(tree)).toContain('Notes saved on this phone');
  });

  test('notes over 500 characters cannot be saved', async () => {
    const api = fakeApi();
    const tree = await render(<SurveyDetailScreen surveyId="s-1" api={api} onClose={jest.fn()} />);
    const field = tree.root.find(n => n.props.accessibilityLabel === 'Notes' && typeof n.props.onChangeText === 'function');
    await ReactTestRenderer.act(async () => field.props.onChangeText('a'.repeat(501)));
    expect(textOf(tree)).toContain('Keep notes to 500 characters or fewer.');
    await press(tree, 'Save notes');
    expect(api.saveNotes).not.toHaveBeenCalled();
  });

  describe('delete', () => {
    const { ActionSheetIOS } = require('react-native');
    const sheet = (choice: number) =>
      jest
        .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
        .mockImplementation((_options: unknown, callback: unknown) => (callback as (i: number) => void)(choice));

    test('cancel keeps the survey', async () => {
      const alert = sheet(1);
      const api = fakeApi();
      const onClose = jest.fn();
      const tree = await render(<SurveyDetailScreen surveyId="s-1" api={api} onClose={onClose} />);
      await press(tree, 'Delete survey');
      expect(alert).toHaveBeenCalledWith(expect.objectContaining({ message: DELETE_MESSAGE_LOCAL, destructiveButtonIndex: 0 }), expect.any(Function));
      expect(api.remove).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });

    test('confirming deletes, explains the cloud effect and passes the backup history', async () => {
      mockBackup = { enabled: false, epoch: 3 };
      const alert = sheet(0);
      const api = fakeApi();
      const onClose = jest.fn();
      const tree = await render(<SurveyDetailScreen surveyId="s-1" api={api} onClose={onClose} />);
      await press(tree, 'Delete survey');
      expect(alert).toHaveBeenCalledWith(expect.objectContaining({ message: DELETE_MESSAGE_CLOUD }), expect.any(Function));
      expect(api.remove).toHaveBeenCalledWith('owner-a', 's-1', true);
      expect(onClose).toHaveBeenCalled();
    });
  });
});
