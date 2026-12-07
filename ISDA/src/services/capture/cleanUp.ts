/**
 * Launch-time photo clean-up (#90). Runs once per launch, in the background.
 * If the survey database can't be read, saved photos are left alone and only
 * pending (never-saved) photos are removed.
 */
import { initDatabase, listPhotoUris } from '../database';
import { sweepOrphans, type CleanUpResult } from './photoStore';

let started: Promise<CleanUpResult> | null = null;

export function cleanUpCapturePhotos(): Promise<CleanUpResult> {
  if (started) return started;
  const startedAt = Date.now();
  started = (async () => {
    let referenced: string[] | null = null;
    try {
      await initDatabase();
      referenced = await listPhotoUris();
    } catch (error) {
      console.warn('Photo clean-up: surveys unreadable, keeping saved photos', error);
    }
    return sweepOrphans(referenced, startedAt);
  })().catch(error => {
    console.warn('Photo clean-up failed; will retry next launch', error);
    return { deleted: [], failed: [] };
  });
  return started;
}
