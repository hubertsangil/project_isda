import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { buildSurveyGeoJson } from './exportGeoJson';
import { shareSurveyGeoJson } from './shareSurveyGeoJson';

jest.mock('react-native-fs', () => ({
  CachesDirectoryPath: '/cache',
  writeFile: jest.fn(),
  unlink: jest.fn(),
}));
jest.mock('react-native-share', () => ({open: jest.fn()}));
jest.mock('uuid', () => ({v4: () => 'test-id'}));
jest.mock('./exportGeoJson', () => ({buildSurveyGeoJson: jest.fn()}));

const db = {transaction: jest.fn()};
const collection = {type: 'FeatureCollection' as const, features: []};

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(buildSurveyGeoJson).mockResolvedValue(collection);
  jest.mocked(RNFS.writeFile).mockResolvedValue(undefined);
  jest.mocked(RNFS.unlink).mockResolvedValue(undefined);
});

test('prompts about private data before creating a file for native sharing', async () => {
  const confirm = jest.fn(async () => true);
  jest.mocked(Share.open).mockResolvedValue({success: true, message: ''});

  await expect(shareSurveyGeoJson(db, 'owner-a', ['a'], confirm)).resolves.toBe('handed-off');
  expect(confirm).toHaveBeenCalledWith(expect.stringMatching(/locations and notes/i));
  expect(RNFS.writeFile).toHaveBeenCalledWith(
    '/cache/linaw-surveys-test-id.geojson', JSON.stringify(collection), 'utf8',
  );
  expect(Share.open).toHaveBeenCalledWith(expect.objectContaining({
    url: 'file:///cache/linaw-surveys-test-id.geojson',
    type: 'application/geo+json',
    failOnCancel: false,
  }));
  expect(RNFS.unlink).not.toHaveBeenCalled();
});

test('declining disclosure writes nothing', async () => {
  await expect(shareSurveyGeoJson(db, 'owner-a', ['a'], async () => false)).resolves.toBe('cancelled');
  expect(buildSurveyGeoJson).not.toHaveBeenCalled();
  expect(RNFS.writeFile).not.toHaveBeenCalled();
  expect(Share.open).not.toHaveBeenCalled();
});

test('removes the generated copy after cancellation or a failed write', async () => {
  jest.mocked(Share.open).mockResolvedValue({success: false, dismissedAction: true, message: ''});
  await expect(shareSurveyGeoJson(db, 'owner-a', ['a'], async () => true)).resolves.toBe('cancelled');
  expect(RNFS.unlink).toHaveBeenCalledWith('/cache/linaw-surveys-test-id.geojson');

  jest.clearAllMocks();
  jest.mocked(RNFS.writeFile).mockRejectedValue(new Error('Disk full'));
  await expect(shareSurveyGeoJson(db, 'owner-a', ['a'], async () => true)).rejects.toThrow('Disk full');
  expect(RNFS.unlink).toHaveBeenCalledWith('/cache/linaw-surveys-test-id.geojson');
  expect(Share.open).not.toHaveBeenCalled();
});
