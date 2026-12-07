/**
 * Photo files for capture (#90).
 *
 *   captures/pending/<id>.<ext>   taken, not saved yet (review, retake, rejected)
 *   captures/photos/<id>.<ext>    saved with a survey ("committed")
 *   captures/photos/<id>.json     its capture metadata
 *
 * A photo moves out of VisionCamera's temporary file as soon as it is taken,
 * so every file Linaw owns lives in one of these two folders. Only pending
 * files are ever deleted during a session. At launch, cleanUpCapturePhotos()
 * removes pending leftovers and saved files no survey points at. Anything that
 * fails to delete stays put and is tried again at the next launch.
 */
import RNFS from 'react-native-fs';
import type { CaptureMetadata } from './captureMetadata';

const root = () => `${RNFS.DocumentDirectoryPath}/captures`;
export const pendingDir = () => `${root()}/pending`;
export const savedDir = () => `${root()}/photos`;

/** Marker that identifies a committed photo path, whatever app container it was saved in. */
const SAVED_MARKER = '/captures/photos/';

/** Strips a file:// scheme: the database and RNFS use plain paths. */
export const toPath = (uri: string) => uri.replace(/^file:\/\//, '');
export const toUri = (path: string) => (path.startsWith('file://') ? path : `file://${path}`);

const extensionOf = (path: string) => {
  const m = /\.([a-z0-9]{2,5})$/i.exec(path);
  return m ? `.${m[1].toLowerCase()}` : '.jpg';
};
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);
const stemOf = (name: string) => name.replace(/\.[^.]+$/, '');

/**
 * iOS moves the app container on update, so an absolute path saved earlier can
 * go stale. A committed photo is found again by its name under today's folder.
 */
export function resolvePhotoPath(uri: string): string {
  const path = toPath(uri);
  const i = path.lastIndexOf(SAVED_MARKER);
  return i === -1 ? path : `${savedDir()}/${path.slice(i + SAVED_MARKER.length)}`;
}

const isInside = (path: string, dir: string) => {
  const p = toPath(path);
  return p.startsWith(`${dir}/`) && !p.split('/').includes('..');
};

/** Takes ownership of VisionCamera's temporary file. Returns the pending path. */
export async function adoptCapture(tempPath: string, id: string): Promise<string> {
  await RNFS.mkdir(pendingDir());
  const dest = `${pendingDir()}/${id}${extensionOf(tempPath)}`;
  try {
    await RNFS.moveFile(toPath(tempPath), dest);
  } catch (error) {
    // Don't leave the temp file behind; the caller shows "take it again".
    await RNFS.unlink(toPath(tempPath)).catch(() => {});
    throw error;
  }
  return dest;
}

/**
 * Deletes a photo that was taken but not saved (retake, cancel, rejection).
 * Refuses anything outside the pending folder, so a saved photo can't be lost.
 * Returns false if the file couldn't be deleted; the launch clean-up retries it.
 */
export async function discardPending(path: string | null | undefined): Promise<boolean> {
  if (!path || !isInside(path, pendingDir())) return false;
  try {
    if (await RNFS.exists(toPath(path))) await RNFS.unlink(toPath(path));
    return true;
  } catch {
    return false;
  }
}

/**
 * Moves a pending photo into the saved folder and writes its metadata beside
 * it. Safe to call again after a failed database write: if the photo is
 * already saved, it returns the saved path.
 */
export async function commitCapture(pendingPath: string, metadata: CaptureMetadata): Promise<string> {
  await RNFS.mkdir(savedDir());
  const dest = `${savedDir()}/${metadata.surveyId}${extensionOf(pendingPath)}`;
  if (!(await RNFS.exists(dest))) await RNFS.moveFile(toPath(pendingPath), dest);
  await RNFS.writeFile(`${savedDir()}/${metadata.surveyId}.json`, JSON.stringify(metadata), 'utf8');
  return dest;
}

/**
 * Deletes a deleted survey's own photo and metadata file (#93). Only touches
 * files in the saved folder named after that survey, so another survey's photo
 * is never removed. Returns false when something stays on disk; the launch
 * sweep removes it later because no survey refers to it.
 */
export async function removeSurveyPhoto(uri: string | null, surveyId: string): Promise<boolean> {
  if (!uri) return true;
  const path = resolvePhotoPath(uri);
  if (!isInside(path, savedDir()) || stemOf(nameOf(path)) !== surveyId) return false;
  let ok = true;
  for (const file of [path, `${savedDir()}/${surveyId}.json`]) {
    try {
      if (await RNFS.exists(file)) await RNFS.unlink(file);
    } catch {
      ok = false;
    }
  }
  return ok;
}

export interface CleanUpResult {
  deleted: string[];
  /** Still on disk; tried again at the next launch. */
  failed: string[];
}

async function listOlderThan(dir: string, before: number) {
  if (!(await RNFS.exists(dir))) return [];
  const items = await RNFS.readDir(dir);
  const files = [];
  for (const item of items) {
    if (!item.isFile()) continue;
    const mtime = item.mtime ?? (await RNFS.stat(item.path)).mtime;
    // Files written after the clean-up started belong to a capture in progress.
    if (new Date(mtime).getTime() < before) files.push(item);
  }
  return files;
}

/**
 * Removes orphaned photos. `referenced` is every photo_uri a survey row holds,
 * for every account on this phone; pass null when the database couldn't be
 * read, and only pending files are touched.
 */
export async function sweepOrphans(referenced: string[] | null, startedAt = Date.now()): Promise<CleanUpResult> {
  const result: CleanUpResult = { deleted: [], failed: [] };
  const remove = async (path: string) => {
    try {
      await RNFS.unlink(path);
      result.deleted.push(path);
    } catch {
      result.failed.push(path);
    }
  };

  for (const item of await listOlderThan(pendingDir(), startedAt)) await remove(item.path);

  if (referenced === null) return result;
  const keep = new Set(
    referenced.map(toPath).filter(p => p.includes(SAVED_MARKER)).map(p => stemOf(nameOf(p))),
  );
  for (const item of await listOlderThan(savedDir(), startedAt)) {
    // A metadata file stays exactly as long as its photo does.
    if (!keep.has(stemOf(item.name))) await remove(item.path);
  }
  return result;
}
