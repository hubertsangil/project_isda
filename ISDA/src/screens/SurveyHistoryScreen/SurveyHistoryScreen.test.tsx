import React from 'react';
import { ActionSheetIOS } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { SurveyHistoryDetail, SurveyHistoryItem, SurveyHistorySource } from '../../services/surveyHistoryV2';
import { ThemeProvider } from '../../theme';
import { SurveyHistoryScreen } from './SurveyHistoryScreen';

const survey: SurveyHistoryDetail = {
  id: 'survey-one', capturedAt: '2026-12-07T00:00:00.000Z', waterBodyType: 'pond',
  latitude: 14.58, longitude: 121.05, temperatureC: 28, salinityPpt: 0,
  temperatureSource: 'assumed', salinitySource: 'measured', fuClass: 7, hueAngle: 105,
  illumination: 'sunny', photoStatus: 'not_backed_up', photoUri: null, notes: 'Original field notes',
  hsiModelVersion: 'hsi-ts-1', opticsModelVersion: 'optics-wacodi-1',
  results: [{speciesId: 'milkfish', name: 'Milkfish', rank: 1, score: 0.71,
    suitability: 'moderately', profileVersion: 2, tied: false}],
};

const metrics = {
  frame: {x: 0, y: 0, width: 390, height: 844},
  insets: {top: 47, left: 0, right: 0, bottom: 34},
};

function screen(source: SurveyHistorySource) {
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider><SurveyHistoryScreen source={source} /></ThemeProvider>
    </SafeAreaProvider>
  );
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return {promise, resolve, reject};
}

async function render(source: SurveyHistorySource) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => { tree = ReactTestRenderer.create(screen(source)); });
  const text = () => JSON.stringify(tree.toJSON());
  const pressable = (label: string) => tree.root.findAll(node =>
    typeof node.props.accessibilityLabel === 'string' && node.props.accessibilityLabel.startsWith(label) &&
    typeof node.props.onPress === 'function');
  const press = async (label: string) => {
    await ReactTestRenderer.act(async () => { pressable(label)[0].props.onPress(); });
  };
  return {tree, text, pressable, press};
}

/** Answers the next delete confirmation sheet with the given option index (0 deletes, 1 keeps). */
function answerSheet(index: number) {
  return jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
    .mockImplementationOnce((_options, callback) => callback(index));
}

// On a cold cache, React Native modules compile on first render and outrun the 5 s default.
jest.setTimeout(20000);

afterEach(() => jest.restoreAllMocks());

test('shows saved history and historical detail, then clears it for another account', async () => {
  const source: SurveyHistorySource = {
    list: jest.fn(async () => ({items: [survey]})),
    detail: jest.fn(async () => survey),
    updateNotes: jest.fn(async (_id, notes) => notes.trim()),
    deleteSurvey: jest.fn(async () => {}),
  };
  const {tree, text, pressable, press} = await render(source);
  await press('Pond survey');
  expect(source.detail).toHaveBeenCalledWith(survey.id);
  expect(text()).toContain('Original field notes');
  expect(text()).toContain('Profile version');
  expect(text()).toContain('Moderately suitable');
  expect(text()).toContain('backups don’t include photos');
  expect(text()).toContain('hsi-ts-1');
  expect(text()).toContain('Assumed');

  await press('Edit notes');
  expect(pressable('Delete survey')).toHaveLength(0);
  const field = tree.root.find(node => node.props.accessibilityLabel === 'Survey notes' &&
    typeof node.props.onChangeText === 'function');
  ReactTestRenderer.act(() => field.props.onChangeText('  Updated field notes  '));
  await press('Save notes');
  expect(source.updateNotes).toHaveBeenCalledWith(survey.id, '  Updated field notes  ');
  expect(text()).toContain('Updated field notes');
  expect(text()).toContain('Moderately suitable');

  const sheet = answerSheet(1);
  await press('Delete survey');
  expect(sheet).toHaveBeenCalledWith(
    expect.objectContaining({message: expect.stringContaining('backup copy'), destructiveButtonIndex: 0}),
    expect.any(Function),
  );
  expect(source.deleteSurvey).not.toHaveBeenCalled();

  const second: SurveyHistorySource = {
    list: jest.fn(async () => ({items: []})),
    detail: jest.fn(async () => null),
    updateNotes: jest.fn(async () => null),
    deleteSurvey: jest.fn(async () => {}),
  };
  await ReactTestRenderer.act(async () => { tree.update(screen(second)); });
  expect(second.detail).not.toHaveBeenCalled();
  expect(text()).toContain('No assessments yet');
  expect(text()).not.toContain('Original field notes');
  ReactTestRenderer.act(() => tree.unmount());
});

test('requires confirmation and refreshes history after deleting a survey', async () => {
  const list = jest.fn<ReturnType<SurveyHistorySource['list']>, Parameters<SurveyHistorySource['list']>>()
    .mockResolvedValueOnce({items: [survey]})
    .mockResolvedValueOnce({items: []});
  const source: SurveyHistorySource = {
    list,
    detail: jest.fn(async () => survey),
    updateNotes: jest.fn(async () => null),
    deleteSurvey: jest.fn(async () => {}),
  };
  const {tree, text, press} = await render(source);
  await press('Pond survey');
  answerSheet(0);
  await press('Delete survey');
  expect(source.deleteSurvey).toHaveBeenCalledWith(survey.id);
  expect(list).toHaveBeenCalledTimes(2);
  expect(text()).toContain('No assessments yet');
  ReactTestRenderer.act(() => tree.unmount());
});

test('keeps the survey open and explains when deletion fails', async () => {
  const source: SurveyHistorySource = {
    list: jest.fn(async () => ({items: [survey]})),
    detail: jest.fn(async () => survey),
    updateNotes: jest.fn(async () => null),
    deleteSurvey: jest.fn(async () => { throw new Error('locked'); }),
  };
  const {tree, text, pressable, press} = await render(source);
  await press('Pond survey');
  answerSheet(0);
  await press('Delete survey');
  expect(text()).toContain('Couldn’t delete this survey.');
  expect(text()).toContain('Original field notes');
  expect(pressable('Delete survey')).toHaveLength(1);
  ReactTestRenderer.act(() => tree.unmount());
});

test('keeps loaded surveys visible while loading more and when that fails', async () => {
  const second: SurveyHistoryItem = {id: 'survey-two', capturedAt: '2026-12-06T00:00:00.000Z', waterBodyType: 'river'};
  const page = deferred<{items: SurveyHistoryItem[]; next?: SurveyHistoryItem}>();
  const list = jest.fn<ReturnType<SurveyHistorySource['list']>, Parameters<SurveyHistorySource['list']>>()
    .mockResolvedValueOnce({items: [survey], next: survey})
    .mockReturnValueOnce(page.promise)
    .mockResolvedValueOnce({items: [second]});
  const source: SurveyHistorySource = {
    list,
    detail: jest.fn(async () => survey),
    updateNotes: jest.fn(async () => null),
    deleteSurvey: jest.fn(async () => {}),
  };
  const {tree, text, pressable, press} = await render(source);
  await press('Load more surveys');
  expect(list).toHaveBeenLastCalledWith(survey);
  expect(pressable('Pond survey')).toHaveLength(1);
  expect(text()).toContain('Loading…');

  await ReactTestRenderer.act(async () => { page.reject(new Error('offline')); });
  expect(pressable('Pond survey')).toHaveLength(1);
  expect(text()).toContain('Couldn’t load more surveys.');

  // The banner's retry action is labelled by its text.
  let retry: ReactTestRenderer.ReactTestInstance | null = tree.root.findAll(node =>
    node.props.children === 'Load more surveys')[0];
  while (retry && typeof retry.props.onPress !== 'function') retry = retry.parent;
  await ReactTestRenderer.act(async () => { retry!.props.onPress(); });
  expect(list).toHaveBeenCalledTimes(3);
  expect(pressable('Pond survey')).toHaveLength(1);
  expect(pressable('River survey')).toHaveLength(1);
  expect(text()).not.toContain('Load more surveys');
  ReactTestRenderer.act(() => tree.unmount());
});

test('reloads quietly when the tab comes back, keeping the list on screen', async () => {
  const second: SurveyHistoryItem = {id: 'survey-two', capturedAt: '2026-12-08T00:00:00.000Z', waterBodyType: 'river'};
  const page = deferred<{items: SurveyHistoryItem[]}>();
  const list = jest.fn<ReturnType<SurveyHistorySource['list']>, Parameters<SurveyHistorySource['list']>>()
    .mockResolvedValueOnce({items: [survey]})
    .mockReturnValueOnce(page.promise);
  const source: SurveyHistorySource = {
    list,
    detail: jest.fn(async () => survey),
    updateNotes: jest.fn(async () => null),
    deleteSurvey: jest.fn(async () => {}),
  };
  const view = (token: number) => (
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider><SurveyHistoryScreen source={source} reloadToken={token} /></ThemeProvider>
    </SafeAreaProvider>
  );
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => { tree = ReactTestRenderer.create(view(0)); });
  await ReactTestRenderer.act(async () => { tree.update(view(1)); });
  expect(list).toHaveBeenCalledTimes(2);
  expect(list).toHaveBeenLastCalledWith(undefined);
  const labelled = (label: string) => tree.root.findAll(node =>
    typeof node.props.accessibilityLabel === 'string' && node.props.accessibilityLabel.startsWith(label) &&
    typeof node.props.onPress === 'function');
  expect(labelled('Pond survey')).toHaveLength(1);
  await ReactTestRenderer.act(async () => { page.resolve({items: [second, survey]}); });
  expect(labelled('River survey')).toHaveLength(1);
  expect(labelled('Pond survey')).toHaveLength(1);
  ReactTestRenderer.act(() => tree.unmount());
});
