/**
 * Backup state for the active account. Screens read it here; the service is
 * injectable through BackupContext for tests.
 */

import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { backupService as defaultService, DEFAULT_BACKUP_SETTINGS, type BackupService, type BackupSettings } from '../../services/backup';

export const BackupContext = createContext<BackupService>(defaultService);

export interface BackupView {
  service: BackupService;
  settings: BackupSettings;
  /** False until this account's settings were read from the phone. */
  loaded: boolean;
  /** Waiting on the server to turn backup on or clear it. */
  busy: boolean;
}

export function useBackup(userId: string | null): BackupView {
  const service = useContext(BackupContext);
  const subscribe = (listener: () => void): (() => void) => service.subscribe(listener);
  const settings = useSyncExternalStore(subscribe, () =>
    userId ? service.getSettings(userId) : DEFAULT_BACKUP_SETTINGS,
  );
  const loaded = useSyncExternalStore(subscribe, () => (userId ? service.isLoaded(userId) : false));
  const busy = useSyncExternalStore(subscribe, () => (userId ? service.isBusy(userId) : false));

  useEffect(() => {
    if (userId) service.load(userId).catch(() => undefined);
  }, [service, userId]);

  return { service, settings, loaded, busy };
}
