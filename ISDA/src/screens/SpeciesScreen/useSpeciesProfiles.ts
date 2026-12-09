/**
 * The five current species profiles from SQLite v2 (`readCurrentProfilesV2`),
 * for the Fish catalog and a fish's page. A newer request wins; a screen that
 * has gone away ignores late answers.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { getDatabase } from '../../services/database';
import { readCurrentProfilesV2 } from '../../services/updateProfilesV2';

export type StoredSpeciesProfile = Awaited<ReturnType<typeof readCurrentProfilesV2>>[number];

export type ProfilesState =
  | { status: 'loading' }
  | { status: 'ready'; profiles: StoredSpeciesProfile[] }
  | { status: 'error' };

export const LOAD_ERROR_COPY =
  'Could not load the approved offline species profiles. Try again, or restart the app if this continues.';

export async function defaultLoadProfiles(): Promise<StoredSpeciesProfile[]> {
  const db = await getDatabase();
  return readCurrentProfilesV2(db);
}

export function useSpeciesProfiles(loadProfiles: () => Promise<StoredSpeciesProfile[]> = defaultLoadProfiles) {
  const [state, setState] = useState<ProfilesState>({ status: 'loading' });
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const reload = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setState({ status: 'loading' });
    try {
      const profiles = await loadProfiles();
      if (!mountedRef.current || requestIdRef.current !== requestId) return;
      setState({ status: 'ready', profiles });
    } catch (error) {
      console.warn('Failed to load offline species profiles:', error);
      if (!mountedRef.current || requestIdRef.current !== requestId) return;
      setState({ status: 'error' });
    }
  }, [loadProfiles]);

  useEffect(() => {
    mountedRef.current = true;
    reload();
    return () => {
      mountedRef.current = false;
    };
  }, [reload]);

  return { state, reload };
}
