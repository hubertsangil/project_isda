import type { DB } from '@op-engineering/op-sqlite';
import NetInfo from '@react-native-community/netinfo';
import { isSupabaseConfigured, supabase } from './supabase';
import { applyProfileUpdateV2 } from './updateProfilesV2';

export async function downloadProfilesV2(db: Pick<DB, 'transaction'>): Promise<void> {
  if (!isSupabaseConfigured()) throw new Error('Profile downloads are unavailable');

  const connection = await NetInfo.fetch();
  if (connection.isConnected === false || connection.isInternetReachable === false) {
    throw new Error('Connect to the internet to update profiles');
  }
  const {data: {user}, error: authError} = await supabase.auth.getUser();
  if (authError || !user) throw new Error('Sign in online to update profiles');

  const {data, error} = await supabase.from('species_profiles')
    .select(
      'species_id,profile_version,common_name,local_name,scientific_name,' +
      'temperature_breakpoints,salinity_breakpoints,citations,published_at',
    )
    .eq('is_current', true)
    .limit(6);
  if (error) throw new Error('Could not download species profiles. Try again.');

  const {data: {session}} = await supabase.auth.getSession();
  if (session?.user.id !== user.id) throw new Error('The active account changed. Try again.');
  await applyProfileUpdateV2(db, data);
}
