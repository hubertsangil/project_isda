import type { DB } from '@op-engineering/op-sqlite';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { v4 as uuidV4 } from 'uuid';
import { buildSurveyGeoJson } from './exportGeoJson';

const exportDisclosure =
  'This GeoJSON file includes survey locations and notes. Anyone who receives it can read them. Use it in a mapping app or share it with people you choose. It does not include survey photos.';

export async function shareSurveyGeoJson(
  db: Pick<DB, 'transaction'>,
  activeOwnerUid: string,
  surveyIds: readonly string[],
  confirmDisclosure: (message: string) => Promise<boolean>,
): Promise<'cancelled' | 'handed-off'> {
  const selectedIds = [...surveyIds];
  if (!(await confirmDisclosure(exportDisclosure))) return 'cancelled';

  const collection = await buildSurveyGeoJson(db, activeOwnerUid, selectedIds);
  const filename = `linaw-surveys-${uuidV4()}.geojson`;
  const path = `${RNFS.CachesDirectoryPath}/${filename}`;
  const cleanup = () => RNFS.unlink(path).catch(() => undefined);
  try {
    await RNFS.writeFile(path, JSON.stringify(collection), 'utf8');
    const result = await Share.open({
      url: `file://${path}`,
      type: 'application/geo+json',
      failOnCancel: false,
    });
    if (result.dismissedAction || !result.success) {
      await cleanup();
      return 'cancelled';
    }
    // A receiving app may still be reading the exported cache file.
    return 'handed-off';
  } catch (error) {
    await cleanup();
    throw error;
  }
}
