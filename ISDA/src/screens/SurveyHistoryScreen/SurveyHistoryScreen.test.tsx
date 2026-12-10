/**
 * History and Survey detail screens (#93) against a fake SurveyHistorySource.
 */
import React from 'react';
import { ActionSheetIOS } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme';
import type { SurveyHistoryDetail, SurveyHistoryItem, SurveyHistorySource } from '../../services/surveyHistoryV2';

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
let mockBackup = { enabled: false, epoch: null as number | null };
jest.mock('../../app/backup/useBackup', () => ({
  useBackup: () => ({ settings: { ...mockBackup, lastSuccessAt: null, clearedElsewhere: false }, loaded: true, busy: false }),
}));

import { HistoryScreen } from './HistoryScreen';
import { DELETE_MESSAGE_CLOUD, DELETE_MESSAGE_LOCAL, SurveyDetailScreen } from './SurveyDetailScreen';

// On a cold cache, React Native modules compile on first render and outrun the 5 s default.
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
/** Every rendered string (FlatList props hold elements, so the JSON tree can't be stringified). */
const textOf = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root
    .findAll(n => (n.type as unknown) === 'Text')
    .flatMap(n => [n.props.children].flat(Infinity))
    .filter(c => typeof c === 'string' || typeof c === 'number')
    .join(' ');
const press = async (tree: ReactTestRenderer.ReactTestRenderer, label: string) => {
  const [node] = tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
  await ReactTestRenderer.act(async () => {
    await node.props.onPress();
  });
};

const item = (n: number, extra: Partial<SurveyHistoryItem> = {}): SurveyHistoryItem => ({
  id: `s-${n}`,
  capturedAt: '2026-12-01T01:00:00.000Z',
  waterBodyType: 'pond',
  photoUri: null,
  photoStatus: 'present',
  syncState: 'never',
  restored: false,
  top: { name: 'Tilapia', suitability: 'highly' },
  allUnsuitable: false,
  ...extra,
});

const detail = (extra: Partial<SurveyHistoryDetail> = {}): SurveyHistoryDetail => ({
  id: 's-1',
  capturedAt: '2026-12-01T01:00:00.000Z',
  waterBodyType: 'pond',
  latitude: 14.58,
  longitude: 121.05,
  gpsAccuracyM: 8,
  glareRatio: 0.1,
  photoUri: '/data/captures/photos/s-1.jpg',
  photoStatus: 'present',
  fuClass: 9,
  hueAngle: 105,
  illumination: 'sunny',
  temperatureC: 28,
  temperatureSource: 'assumed',
  salinityPpt: 0,
  salinitySource: 'measured',
  hsiModelVersion: 'hsi-ts-1',
  opticsModelVersion: 'optics-wacodi-1',
  notes: null,
  supersededNotes: null,
  syncState: 'never',
  restored: false,
  results: [1, 2, 3, 4, 5].map(rank => ({
    speciesId: `sp-${rank}`,
    name: `Local ${rank}`,
    commonName: `Species ${rank}`,
    siTemperature: 0.9,
    siSalinity: 1,
    rank,
    score: 0.9 - rank * 0.1,
    suitability: rank === 1 ? 'highly' : 'moderately',
    profileVersion: 2,
    tied: false,
  })),
  ...extra,
});

const fakeSource = (over: Partial<SurveyHistorySource> = {}): SurveyHistorySource => ({
  list: jest.fn(async () => ({ items: [] })),
  detail: jest.fn(async () => detail()),
  updateNotes: jest.fn(async (_id: string, notes: string) => notes.trim() || null),
  dismissSupersededNotes: jest.fn(async () => {}),
  deleteSurvey: jest.fn(async () => {}),
  ...over,
});

/** Answers the next delete sheet with the given option index (0 deletes, 1 keeps). */
const answerSheet = (index: number) =>
  jest
    .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
    .mockImplementationOnce((_options, callback) => callback(index));

beforeEach(() => {
  mockBackup = { enabled: false, epoch: null };
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('HistoryScreen', () => {
  test('the empty state offers Start assessment', async () => {
    const onStart = jest.fn();
    const tree = await render(<HistoryScreen source={fakeSource()} onOpen={jest.fn()} onStartAssessment={onStart} />);
    expect(textOf(tree)).toContain('No assessments yet');
    await press(tree, 'Start assessment');
    expect(onStart).toHaveBeenCalled();
  });

  test('rows show the saved result, backup state and a missing photo', async () => {
    const source = fakeSource({
      list: jest.fn(async () => ({
        items: [
          item(1),
          item(2, { syncState: 'synced', photoStatus: 'not_backed_up', restored: true }),
          item(3, { allUnsuitable: true, top: { name: 'Hito', suitability: 'unsuitable' } }),
        ],
      })),
    });
    const onOpen = jest.fn();
    const tree = await render(<HistoryScreen source={source} onOpen={onOpen} onStartAssessment={jest.fn()} />);
    const text = textOf(tree);
    expect(text).toContain('3 surveys');
    expect(text).toContain('Tilapia · Highly suitable');
    expect(text).toContain('None suit these conditions');
    expect(text).toContain('photo not available');
    expect(text).toContain('Backed up');
    expect(text).toContain('Saved on this phone');
    const [row] = tree.root.findAll(n => typeof n.props.onPress === 'function' && n.props.accessibilityHint === 'Opens the survey');
    // A row reads as one element, so its label carries where the record lives.
    expect(row.props.accessibilityLabel).toContain('Saved on this phone');
    await ReactTestRenderer.act(async () => row.props.onPress());
    expect(onOpen).toHaveBeenCalledWith('s-1');
  });

  test('a read failure can be retried', async () => {
    const list = jest
      .fn()
      .mockRejectedValueOnce(new Error('locked'))
      .mockResolvedValueOnce({ items: [item(1)] });
    const tree = await render(<HistoryScreen source={fakeSource({ list })} onOpen={jest.fn()} onStartAssessment={jest.fn()} />);
    expect(textOf(tree)).toContain('Couldn’t load surveys');
    await press(tree, 'Try again');
    expect(textOf(tree)).toContain('Tilapia · Highly suitable');
  });

  test('the next page loads after the cursor and keeps the shown rows', async () => {
    const cursor = { capturedAt: '2026-12-01T01:00:00.000Z', id: 's-1' };
    const list = jest
      .fn()
      .mockResolvedValueOnce({ items: [item(1)], next: cursor })
      .mockResolvedValueOnce({ items: [item(2, { top: { name: 'Bangus', suitability: 'moderately' } })] });
    const tree = await render(<HistoryScreen source={fakeSource({ list })} onOpen={jest.fn()} onStartAssessment={jest.fn()} />);
    const flat = tree.root.find(n => n.props.testID === 'history-list' && typeof n.props.onEndReached === 'function');
    await ReactTestRenderer.act(async () => flat.props.onEndReached());
    expect(list).toHaveBeenLastCalledWith(cursor);
    const text = textOf(tree);
    expect(text).toContain('Tilapia');
    expect(text).toContain('Bangus · Moderately suitable');
    expect(text).toContain('2 surveys');
  });
});

describe('SurveyDetailScreen', () => {
  test('shows saved results with the limitations note, readings and provenance', async () => {
    const tree = await render(<SurveyDetailScreen surveyId="s-1" source={fakeSource()} onClose={jest.fn()} />);
    const text = textOf(tree);
    expect(text).toContain('Local 1');
    expect(text).toContain('A screening estimate, not a lab test.');
    expect(text).toContain('hsi-ts-1');
    expect(text).toContain('optics-wacodi-1');
    expect(text).toContain('Assumed');
    expect(text).toContain('never recalculated');
  });

  test('the survey’s own readings come first, then the fish, with the caveat one tap away', async () => {
    const tree = await render(<SurveyDetailScreen surveyId="s-1" source={fakeSource()} onClose={jest.fn()} />);
    const text = textOf(tree);
    expect(text.indexOf('Saved conditions')).toBeLessThan(text.indexOf('Saved recommendations'));
    // The short lead shows; the rest waits behind it.
    expect(text).toContain('A screening estimate, not a lab test.');
    expect(text).not.toContain('Oxygen, pH and chemicals weren’t measured.');
    await press(tree, 'A screening estimate, not a lab test.');
    expect(textOf(tree)).toContain('Oxygen, pH and chemicals weren’t measured.');
  });

  test('a restored survey shows the no-photo placeholder', async () => {
    const source = fakeSource({ detail: jest.fn(async () => detail({ photoUri: null, photoStatus: 'not_backed_up', restored: true })) });
    const tree = await render(<SurveyDetailScreen surveyId="s-1" source={source} onClose={jest.fn()} />);
    expect(textOf(tree)).toContain('Photo not available — backups don’t include photos');
  });

  test('an absent or foreign survey reveals nothing', async () => {
    const source = fakeSource({ detail: jest.fn(async () => null) });
    const tree = await render(<SurveyDetailScreen surveyId="someone-elses" source={source} onClose={jest.fn()} />);
    const text = textOf(tree);
    expect(text).toContain('Survey unavailable');
    expect(text).not.toContain('hsi-ts-1');
  });

  test('saving notes recovers from a failure', async () => {
    const updateNotes = jest.fn().mockRejectedValueOnce(new Error('disk full')).mockResolvedValueOnce('Murky');
    const tree = await render(<SurveyDetailScreen surveyId="s-1" source={fakeSource({ updateNotes })} onClose={jest.fn()} />);
    const field = tree.root.find(n => n.props.accessibilityLabel === 'Survey notes' && typeof n.props.onChangeText === 'function');
    await ReactTestRenderer.act(async () => field.props.onChangeText(' Murky '));
    await press(tree, 'Save notes');
    expect(textOf(tree)).toContain('Couldn’t save notes. Nothing was lost.');
    await press(tree, 'Try again');
    expect(updateNotes).toHaveBeenLastCalledWith('s-1', ' Murky ');
    expect(textOf(tree)).toContain('Notes saved on this phone');
  });

  test('notes over 500 characters cannot be saved', async () => {
    const source = fakeSource();
    const tree = await render(<SurveyDetailScreen surveyId="s-1" source={source} onClose={jest.fn()} />);
    const field = tree.root.find(n => n.props.accessibilityLabel === 'Survey notes' && typeof n.props.onChangeText === 'function');
    await ReactTestRenderer.act(async () => field.props.onChangeText('a'.repeat(501)));
    expect(textOf(tree)).toContain('Use 500 characters or fewer.');
    await press(tree, 'Save notes');
    expect(source.updateNotes).not.toHaveBeenCalled();
  });

  test('notes replaced on another device can be restored or dismissed', async () => {
    const source = fakeSource({ detail: jest.fn(async () => detail({ notes: 'Theirs', supersededNotes: 'Mine' })) });
    const tree = await render(<SurveyDetailScreen surveyId="s-1" source={source} onClose={jest.fn()} />);
    expect(textOf(tree)).toContain('These notes were replaced by a newer edit from another device.');
    await press(tree, 'Use my notes');
    const field = tree.root.find(n => n.props.accessibilityLabel === 'Survey notes' && typeof n.props.onChangeText === 'function');
    expect(field.props.value).toBe('Mine');
    await press(tree, 'Dismiss');
    expect(source.dismissSupersededNotes).toHaveBeenCalledWith('s-1');
    expect(textOf(tree)).not.toContain('replaced by a newer edit');
  });

  test('keeping the survey cancels the delete', async () => {
    const sheet = answerSheet(1);
    const source = fakeSource();
    const onClose = jest.fn();
    const tree = await render(<SurveyDetailScreen surveyId="s-1" source={source} onClose={onClose} />);
    await press(tree, 'Delete survey');
    expect(sheet).toHaveBeenCalledWith(expect.objectContaining({ message: DELETE_MESSAGE_LOCAL, destructiveButtonIndex: 0 }), expect.any(Function));
    expect(source.deleteSurvey).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  test('deleting passes the backup history and explains the cloud effect', async () => {
    mockBackup = { enabled: false, epoch: 3 };
    const sheet = answerSheet(0);
    const source = fakeSource();
    const onClose = jest.fn();
    const tree = await render(<SurveyDetailScreen surveyId="s-1" source={source} onClose={onClose} />);
    await press(tree, 'Delete survey');
    expect(sheet).toHaveBeenCalledWith(expect.objectContaining({ message: DELETE_MESSAGE_CLOUD }), expect.any(Function));
    expect(source.deleteSurvey).toHaveBeenCalledWith('s-1', { backupEverEnabled: true });
    expect(onClose).toHaveBeenCalled();
  });

  test('a failed delete keeps the survey on screen', async () => {
    answerSheet(0);
    const source = fakeSource({ deleteSurvey: jest.fn(async () => Promise.reject(new Error('locked'))) });
    const onClose = jest.fn();
    const tree = await render(<SurveyDetailScreen surveyId="s-1" source={source} onClose={onClose} />);
    await press(tree, 'Delete survey');
    expect(textOf(tree)).toContain('Couldn’t delete this survey.');
    expect(onClose).not.toHaveBeenCalled();
  });
});
