/** The app's backup service, wired to Supabase, secure storage and the auth service. */

import { authService } from '../AuthService';
import { secureStore } from '../auth/secureStore';
import { resetSyncAfterClear } from '../localData';
import { isSupabaseConfigured, supabase } from '../supabase';
import { BackupService } from './BackupService';

export * from './BackupService';

export const backupService = new BackupService({
  store: secureStore,
  rpc: fn => supabase.rpc(fn),
  sessionUserId: async () => {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id ?? null;
  },
  isConfigured: isSupabaseConfigured,
  onCloudCleared: resetSyncAfterClear,
  auth: authService,
});
