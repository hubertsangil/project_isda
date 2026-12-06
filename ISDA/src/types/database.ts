// Database TypeScript types for Project ISDA
// Based on PRD Section 6.3 - Data Storage and Data Model Documentation

export interface SpeciesProfile {
  species_id: string;
  common_name: string;
  local_name: string;
  scientific_name: string;
  temp_opt_min: number;
  temp_opt_max: number;
  temp_tol_min: number;
  temp_tol_max: number;
  salinity_opt_min: number;
  salinity_opt_max: number;
  salinity_tol_min: number;
  salinity_tol_max: number;
  fu_opt_min: number;
  fu_opt_max: number;
  fu_max: number;
  turbidity_max: number;
  profile_version: number;
  updated_at: string; // ISO 8601
}

export interface Survey {
  survey_id: string; // UUID
  owner_uid: string;
  captured_at: string; // ISO 8601
  latitude: number;
  longitude: number;
  gps_accuracy_m: number;
  photo_uri: string;
  fu_index: number | null; // 1-21
  hue_angle: number | null;
  turbidity_index: number | null; // 0-100
  glare_ratio: number | null;
  water_temp_c: number | null;
  salinity_ppt: number | null;
  water_body_type: string | null;
  notes: string | null;
  sync_status: 'pending' | 'synced';
  updated_at: string; // ISO 8601
}

export interface SurveyRecommendation {
  rec_id: string; // UUID
  survey_id: string;
  species_id: string;
  hsi_score: number; // 0-1
  suitability_class: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  rank: number; // 1-5
}

export interface AppMeta {
  key: string;
  value: string;
}

// Supabase Cloud Tables

export interface SurveyBackup {
  id: string; // = survey_id
  user_id: string; // FK to auth.users.id
  captured_at: string;
  latitude: number;
  longitude: number;
  gps_accuracy_m: number;
  fu_index: number | null;
  hue_angle: number | null;
  turbidity_index: number | null;
  glare_ratio: number | null;
  water_temp_c: number | null;
  salinity_ppt: number | null;
  water_body_type: string | null;
  notes: string | null;
  recommendations: SurveyRecommendation[]; // JSONB
  updated_at: string;
}

export interface CloudSpeciesProfile extends SpeciesProfile {
  // Same fields as local SpeciesProfile but cloud master
}

// Validation types
export type SyncStatus = 'pending' | 'synced';
export type SuitabilityClass = 'Excellent' | 'Good' | 'Fair' | 'Poor';