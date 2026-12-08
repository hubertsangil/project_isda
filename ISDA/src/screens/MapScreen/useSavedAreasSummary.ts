import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getOfflineAreas } from '../../services/map/offlineAreas';
import { formatBytes } from '../../services/map/offlineRegion';

/** "None", "1 area · 24 MB" or "3 areas · 84 MB", refreshed on focus. */
export function useSavedAreasSummary(enabled = true): string | undefined {
  const [summary, setSummary] = useState<string | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return undefined;
      let active = true;
      getOfflineAreas()
        .list()
        .then(list => {
          if (!active) return;
          const bytes = list.reduce((sum, a) => sum + a.bytes, 0);
          setSummary(list.length === 0 ? 'None' : `${list.length === 1 ? '1 area' : `${list.length} areas`} · ${formatBytes(bytes)}`);
        })
        .catch(() => active && setSummary(undefined));
      return () => {
        active = false;
      };
    }, [enabled]),
  );
  return summary;
}
