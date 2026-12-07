import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { SurveyHistoryDetail, SurveyHistorySource } from '../../services/surveyHistoryV2';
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

test('shows saved history and historical detail, then clears it for another account', async () => {
  const source: SurveyHistorySource = {
    list: jest.fn(async () => ({items: [survey]})),
    detail: jest.fn(async () => survey),
    updateNotes: jest.fn(async (_id, notes) => notes.trim()),
    deleteSurvey: jest.fn(async () => {}),
  };
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => { tree = ReactTestRenderer.create(screen(source)); });
  const text = () => JSON.stringify(tree.toJSON());
  const pond = tree.root.find(node => node.props.accessibilityLabel?.startsWith('Pond survey') &&
    typeof node.props.onPress === 'function');
  await ReactTestRenderer.act(async () => { pond.props.onPress(); });
  expect(source.detail).toHaveBeenCalledWith(survey.id);
  expect(text()).toContain('Original field notes');
  expect(text()).toContain('Profile version');
  expect(text()).toContain('Moderately suitable');
  expect(text()).toContain('Backups exclude photos');
  expect(text()).toContain('hsi-ts-1');
  const button = (label: string) => tree.root.find(node =>
    node.props.accessibilityLabel === label && typeof node.props.onPress === 'function');
  ReactTestRenderer.act(() => button('Edit notes').props.onPress());
  const field = tree.root.find(node => node.props.accessibilityLabel === 'Survey notes' &&
    typeof node.props.onChangeText === 'function');
  ReactTestRenderer.act(() => field.props.onChangeText('  Updated field notes  '));
  await ReactTestRenderer.act(async () => { button('Save notes').props.onPress(); });
  expect(source.updateNotes).toHaveBeenCalledWith(survey.id, '  Updated field notes  ');
  expect(text()).toContain('Updated field notes');
  expect(text()).toContain('Moderately suitable');
  ReactTestRenderer.act(() => button('Delete survey').props.onPress());
  expect(text()).toContain('cloud backup');
  ReactTestRenderer.act(() => button('Keep survey').props.onPress());
  expect(source.deleteSurvey).not.toHaveBeenCalled();
  const second: SurveyHistorySource = {
    list: jest.fn(async () => ({items: []})),
    detail: jest.fn(async () => null),
    updateNotes: jest.fn(async () => null),
    deleteSurvey: jest.fn(async () => {}),
  };
  await ReactTestRenderer.act(async () => { tree.update(screen(second)); });
  expect(second.detail).not.toHaveBeenCalled();
  expect(text()).toContain('No saved surveys');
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
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => { tree = ReactTestRenderer.create(screen(source)); });
  const trigger = (label: string) => tree.root.find(node =>
    node.props.accessibilityLabel?.startsWith(label) && typeof node.props.onPress === 'function');
  await ReactTestRenderer.act(async () => { trigger('Pond survey').props.onPress(); });
  ReactTestRenderer.act(() => trigger('Delete survey').props.onPress());
  expect(source.deleteSurvey).not.toHaveBeenCalled();
  await ReactTestRenderer.act(async () => { trigger('Confirm deletion').props.onPress(); });
  expect(source.deleteSurvey).toHaveBeenCalledWith(survey.id);
  expect(list).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(tree.toJSON())).toContain('No saved surveys');
  ReactTestRenderer.act(() => tree.unmount());
});
