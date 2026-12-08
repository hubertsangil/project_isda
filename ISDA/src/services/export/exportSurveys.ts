/**
 * Export selected surveys as a .geojson file and hand it to the system share
 * sheet (#95, F-07). Works offline: the file is written to the app's documents
 * folder first, so a cancelled or failed share still leaves it there.
 * Nothing here deletes or changes a survey.
 */

import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import type { SurveyHistoryDetail, SurveyHistorySource } from '../surveyHistoryV2';
import { buildFeatureCollection, exportFileName } from './geojson';

export const EXPORT_DIR = `${RNFS.DocumentDirectoryPath}/exports`;
/** Android's share provider only reaches the cache folder, so shares go from a copy there. */
export const SHARE_DIR = `${RNFS.CachesDirectoryPath}/exports`;

export type ExportFailure = 'empty' | 'unavailable' | 'diskFull' | 'writeFailed';

export class ExportError extends Error {
  constructor(readonly reason: ExportFailure, message: string) {
    super(message);
    this.name = 'ExportError';
  }
}

export const exportMessages: Record<ExportFailure, { title: string; detail: string }> = {
  empty: { title: 'No surveys selected', detail: 'Select at least one survey to export.' },
  unavailable: {
    title: 'Couldn’t export these surveys',
    detail: 'One or more of them is no longer on this phone. Nothing was changed.',
  },
  diskFull: {
    title: 'Not enough space to export',
    detail: 'Free up some space on this phone, then export again. Your surveys are unchanged.',
  },
  writeFailed: { title: 'Couldn’t write the export file', detail: 'Your surveys are unchanged. Export again.' },
};

/** DATA_POLICY §7, "Export (before sharing)". */
export const EXPORT_DISCLOSURE =
  'This file contains the exact locations and notes of the surveys you selected. Once you share it, Linaw can’t protect or delete it. Photos aren’t included.';

export interface ExportedFile {
  path: string;
  name: string;
  count: number;
}

const isDiskFull = (error: unknown) => /ENOSPC|no space|disk full|not enough space/i.test(String((error as Error)?.message ?? error));

/**
 * Reads each selected survey through the account-scoped source (so another
 * account's IDs come back as missing), builds the file and writes it.
 */
export async function writeSurveyExport(
  source: Pick<SurveyHistorySource, 'detail'>,
  selectedIds: readonly string[],
  now: Date = new Date(),
): Promise<ExportedFile> {
  const ids = [...new Set(selectedIds)];
  if (ids.length === 0) throw new ExportError('empty', exportMessages.empty.title);

  const details: SurveyHistoryDetail[] = [];
  for (const id of ids) {
    const detail = await source.detail(id);
    if (!detail) throw new ExportError('unavailable', exportMessages.unavailable.title);
    details.push(detail);
  }

  let json: string;
  try {
    json = JSON.stringify(buildFeatureCollection(details), null, 2);
  } catch (error) {
    console.warn('Export: could not build GeoJSON', error);
    throw new ExportError('unavailable', exportMessages.unavailable.title);
  }

  const name = exportFileName(now);
  const path = `${EXPORT_DIR}/${name}`;
  try {
    await RNFS.mkdir(EXPORT_DIR);
    await RNFS.writeFile(path, json, 'utf8');
  } catch (error) {
    console.warn('Export: could not write file', error);
    // A half-written file is worse than none.
    await RNFS.unlink(path).catch(() => undefined);
    throw isDiskFull(error)
      ? new ExportError('diskFull', exportMessages.diskFull.title)
      : new ExportError('writeFailed', exportMessages.writeFailed.title);
  }
  return { path, name, count: details.length };
}

export type ShareOutcome = 'shared' | 'cancelled';

/** Opens the system share sheet for an exported file. Cancelling is not an error. */
export async function shareSurveyExport(file: ExportedFile): Promise<ShareOutcome> {
  const sharePath = `${SHARE_DIR}/${file.name}`;
  try {
    await RNFS.mkdir(SHARE_DIR);
    await RNFS.writeFile(sharePath, await RNFS.readFile(file.path, 'utf8'), 'utf8');
  } catch (error) {
    throw isDiskFull(error)
      ? new ExportError('diskFull', exportMessages.diskFull.title)
      : new ExportError('writeFailed', exportMessages.writeFailed.title);
  }
  const result = await Share.open({
    url: `file://${sharePath}`,
    type: 'application/geo+json',
    filename: file.name,
    title: 'Share surveys',
    subject: file.count === 1 ? 'Linaw survey' : `${file.count} Linaw surveys`,
    failOnCancel: false,
  });
  return result.success ? 'shared' : 'cancelled';
}
