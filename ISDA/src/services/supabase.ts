/**
 * Supabase Client Configuration for Project ISDA
 * Implements Row-Level Security (RLS) policies per PRD
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Survey, SurveyRecommendation, SpeciesProfile, SurveyBackup } from '../types/database';
import * as SecureStore from 'react-native-keychain';
import { runtimeConfig } from '../config/runtimeConfig';

const UNCONFIGURED_URL = 'https://unconfigured.invalid';
const UNCONFIGURED_KEY = 'unconfigured-anon-key';

if (!runtimeConfig.configured) {
  console.warn(
    `Supabase runtime configuration incomplete (${runtimeConfig.issues.join(' ')}). Cloud auth/sync disabled until configured.`,
  );
}

export const isSupabaseConfigured = (): boolean => runtimeConfig.configured;

export const getSupabaseConfigIssues = (): readonly string[] => runtimeConfig.issues;

export const supabase: SupabaseClient = createClient(
  runtimeConfig.configured ? runtimeConfig.supabaseUrl : UNCONFIGURED_URL,
  runtimeConfig.configured ? runtimeConfig.supabaseAnonKey : UNCONFIGURED_KEY,
  {
  auth: {
    storage: {
      getItem: async (key: string) => {
        try {
          const credentials = await SecureStore.getGenericPassword({ service: 'supabase-auth', account: key });
          return credentials ? credentials.password : null;
        } catch {
          return null;
        }
      },
      setItem: async (key: string, value: string) => {
        await SecureStore.setGenericPassword(key, value, { service: 'supabase-auth' });
      },
      removeItem: async (key: string) => {
        try {
          await SecureStore.resetGenericPassword({ service: 'supabase-auth', account: key });
        } catch {
          // Ignore errors
        }
      },
    },
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Auth helpers
export const signUp = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signUp({ email, password });
  return { data, error };
};

export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { data, error };
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  return { error };
};

export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
};

export const getSession = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
};

export const onAuthStateChange = (callback: (event: string, session: any) => void) => {
  return supabase.auth.onAuthStateChange(callback);
};

// Survey backup operations (with RLS)

export const uploadSurveyBackup = async (
  survey: Survey,
  recommendations: SurveyRecommendation[]
): Promise<{ data: SurveyBackup | null; error: any }> => {
  const user = await getCurrentUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const backup: Omit<SurveyBackup, 'id'> = {
    user_id: user.id,
    captured_at: survey.captured_at,
    latitude: survey.latitude,
    longitude: survey.longitude,
    gps_accuracy_m: survey.gps_accuracy_m,
    fu_index: survey.fu_index,
    hue_angle: survey.hue_angle,
    turbidity_index: survey.turbidity_index,
    glare_ratio: survey.glare_ratio,
    water_temp_c: survey.water_temp_c,
    salinity_ppt: survey.salinity_ppt,
    water_body_type: survey.water_body_type,
    notes: survey.notes,
    recommendations,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('survey_backups')
    .upsert({ id: survey.survey_id, ...backup }, { onConflict: 'id' })
    .select()
    .single();

  return { data: data as SurveyBackup | null, error };
};

export const downloadSurveyBackups = async (): Promise<{ data: SurveyBackup[] | null; error: any }> => {
  const user = await getCurrentUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('survey_backups')
    .select('*')
    .eq('user_id', user.id)
    .order('captured_at', { ascending: false });

  return { data: data as SurveyBackup[] | null, error };
};

export const deleteSurveyBackup = async (surveyId: string): Promise<{ error: any }> => {
  const user = await getCurrentUser();
  if (!user) return { error: new Error('Not authenticated') };

  const { error } = await supabase
    .from('survey_backups')
    .delete()
    .eq('id', surveyId)
    .eq('user_id', user.id);

  return { error };
};

// Species profiles (read-only for users, master table managed by admins)
export const getCloudSpeciesProfiles = async (): Promise<{ data: SpeciesProfile[] | null; error: any }> => {
  const { data, error } = await supabase
    .from('species_profiles')
    .select('*')
    .order('common_name');

  return { data: data as SpeciesProfile[] | null, error };
};

// Real-time subscriptions
export const subscribeToSurveyBackups = (callback: (payload: any) => void) => {
  return supabase
    .channel('survey_backups_changes')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'survey_backups' },
      callback
    )
    .subscribe();
};

// RLS Policies (these are SQL to run in Supabase dashboard)
/*
-- Enable RLS on tables
ALTER TABLE survey_backups ENABLE ROW LEVEL SECURITY;
ALTER TABLE species_profiles ENABLE ROW LEVEL SECURITY;

-- Survey backups policies
-- Users can only see their own backups
CREATE POLICY "Users can view own survey backups" ON survey_backups
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own survey backups" ON survey_backups
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own survey backups" ON survey_backups
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own survey backups" ON survey_backups
  FOR DELETE USING (auth.uid() = user_id);

-- Species profiles policies (read-only for authenticated users)
CREATE POLICY "Authenticated users can view species profiles" ON species_profiles
  FOR SELECT USING (auth.role() = 'authenticated');

-- Admin policies would be added separately for managing species_profiles
*/

export default supabase;