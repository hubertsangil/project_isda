import RNFS from 'react-native-fs';
import {
  adoptCapture,
  commitCapture,
  discardPending,
  pendingDir,
  resolvePhotoPath,
  savedDir,
  sweepOrphans,
} from '../photoStore';
import type { CaptureMetadata } from '../captureMetadata';

const fs = RNFS as unknown as {
  __files: Map<string, { content: string; mtime: Date }>;
  __reset: () => void;
  unlink: jest.Mock;
};

const put = (path: string, ageMs = 60_000) => fs.__files.set(path, { content: 'x', mtime: new Date(Date.now() - ageMs) });
const meta = (surveyId: string) => ({ surveyId } as CaptureMetadata);

beforeEach(() => fs.__reset());

test('a new photo moves out of the camera temp folder into pending', async () => {
  put('/data/cache/vc-123.jpg');
  const pending = await adoptCapture('file:///data/cache/vc-123.jpg', 'abc');
  expect(pending).toBe(`${pendingDir()}/abc.jpg`);
  expect(fs.__files.has(pending)).toBe(true);
  expect(fs.__files.has('/data/cache/vc-123.jpg')).toBe(false);
});

test('retake deletes the pending photo but never a saved one', async () => {
  put(`${pendingDir()}/a.jpg`);
  put(`${savedDir()}/b.jpg`);
  expect(await discardPending(`${pendingDir()}/a.jpg`)).toBe(true);
  expect(fs.__files.has(`${pendingDir()}/a.jpg`)).toBe(false);
  expect(await discardPending(`${savedDir()}/b.jpg`)).toBe(false);
  expect(fs.__files.has(`${savedDir()}/b.jpg`)).toBe(true);
  // A path that only looks pending can't escape the folder.
  fs.__files.set(`${pendingDir()}/../photos/b.jpg`, { content: 'x', mtime: new Date() });
  expect(await discardPending(`${pendingDir()}/../photos/b.jpg`)).toBe(false);
  expect(await discardPending(null)).toBe(false);
});

test('a failed delete is reported, not thrown, and the file stays for the next clean-up', async () => {
  put(`${pendingDir()}/a.jpg`);
  fs.unlink.mockRejectedValueOnce(new Error('busy'));
  expect(await discardPending(`${pendingDir()}/a.jpg`)).toBe(false);
  expect(fs.__files.has(`${pendingDir()}/a.jpg`)).toBe(true);
});

test('save moves the photo with its metadata, and can be retried', async () => {
  put(`${pendingDir()}/s1.jpg`);
  const saved = await commitCapture(`${pendingDir()}/s1.jpg`, meta('s1'));
  expect(saved).toBe(`${savedDir()}/s1.jpg`);
  expect(fs.__files.has(`${savedDir()}/s1.json`)).toBe(true);
  // A retry after a failed database write finds the photo already saved.
  expect(await commitCapture(`${pendingDir()}/s1.jpg`, meta('s1'))).toBe(saved);
});

test('launch clean-up removes orphans and keeps referenced photos', async () => {
  put(`${pendingDir()}/left-over.jpg`);
  put(`${pendingDir()}/just-taken.jpg`, -1_000); // written after the clean-up started
  put(`${savedDir()}/kept.jpg`);
  put(`${savedDir()}/kept.json`);
  put(`${savedDir()}/old-container.jpg`);
  put(`${savedDir()}/orphan.jpg`);
  put(`${savedDir()}/orphan.json`);

  const result = await sweepOrphans([
    `${savedDir()}/kept.jpg`,
    // Saved before an iOS update moved the app container: still the same photo.
    'file:///var/mobile/Containers/Data/Application/OLD/Documents/captures/photos/old-container.jpg',
    // A photo outside our folders (older builds) is never ours to delete.
    '/data/cache/legacy.jpg',
  ]);

  expect(result.failed).toEqual([]);
  expect(result.deleted.sort()).toEqual(
    [`${pendingDir()}/left-over.jpg`, `${savedDir()}/orphan.jpg`, `${savedDir()}/orphan.json`].sort(),
  );
  expect(fs.__files.has(`${pendingDir()}/just-taken.jpg`)).toBe(true);
  expect(fs.__files.has(`${savedDir()}/kept.json`)).toBe(true);
  expect(fs.__files.has(`${savedDir()}/old-container.jpg`)).toBe(true);
});

test('without the survey list, only pending photos are removed', async () => {
  put(`${pendingDir()}/p.jpg`);
  put(`${savedDir()}/s.jpg`);
  const result = await sweepOrphans(null);
  expect(result.deleted).toEqual([`${pendingDir()}/p.jpg`]);
  expect(fs.__files.has(`${savedDir()}/s.jpg`)).toBe(true);
});

test('clean-up keeps going past a file it cannot delete', async () => {
  put(`${pendingDir()}/a.jpg`);
  put(`${pendingDir()}/b.jpg`);
  fs.unlink.mockRejectedValueOnce(new Error('busy'));
  const result = await sweepOrphans([]);
  expect(result.failed).toHaveLength(1);
  expect(result.deleted).toHaveLength(1);
});

test('a saved path from an old app container resolves under today’s folder', () => {
  expect(resolvePhotoPath('file:///var/OLD/Documents/captures/photos/x.jpg')).toBe(`${savedDir()}/x.jpg`);
  expect(resolvePhotoPath('/data/cache/legacy.jpg')).toBe('/data/cache/legacy.jpg');
});

test('deleting a survey removes only its own photo and metadata', async () => {
  const { removeSurveyPhoto } = require('../photoStore');
  put(`${savedDir()}/s1.jpg`);
  put(`${savedDir()}/s1.json`);
  put(`${savedDir()}/s2.jpg`);
  expect(await removeSurveyPhoto(`file://${savedDir()}/s1.jpg`, 's1')).toBe(true);
  expect(fs.__files.has(`${savedDir()}/s1.jpg`)).toBe(false);
  expect(fs.__files.has(`${savedDir()}/s1.json`)).toBe(false);
  // Another survey's photo, or a path outside the saved folder, is refused.
  expect(await removeSurveyPhoto(`${savedDir()}/s2.jpg`, 's1')).toBe(false);
  expect(await removeSurveyPhoto(`${pendingDir()}/s1.jpg`, 's1')).toBe(false);
  expect(fs.__files.has(`${savedDir()}/s2.jpg`)).toBe(true);
  expect(await removeSurveyPhoto(null, 's1')).toBe(true);
});

test('a photo that fails to delete stays for the launch sweep', async () => {
  const { removeSurveyPhoto } = require('../photoStore');
  put(`${savedDir()}/s1.jpg`);
  fs.unlink.mockRejectedValueOnce(new Error('busy'));
  expect(await removeSurveyPhoto(`${savedDir()}/s1.jpg`, 's1')).toBe(false);
  expect(fs.__files.has(`${savedDir()}/s1.jpg`)).toBe(true);
  const swept = await sweepOrphans([], Date.now());
  expect(swept.deleted).toContain(`${savedDir()}/s1.jpg`);
});
