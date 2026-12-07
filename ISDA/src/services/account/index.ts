/** The app's account-deletion service, wired to Supabase and the auth service. */

import { authService } from '../AuthService';
import { isSupabaseConfigured, supabase } from '../supabase';
import { AccountDeletionService } from './AccountDeletionService';

export * from './AccountDeletionService';

const requests = () => supabase.from('account_deletion_requests');

export const accountDeletionService = new AccountDeletionService({
  insertRequest: userId => requests().insert({ user_id: userId }).select('requested_at').single(),
  readPending: userId =>
    requests()
      .select('requested_at')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('requested_at', { ascending: false })
      .limit(1),
  sessionUserId: async () => {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id ?? null;
  },
  isConfigured: isSupabaseConfigured,
  auth: authService,
});
