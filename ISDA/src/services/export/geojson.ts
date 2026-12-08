/**
 * Survey → GeoJSON (#95, F-07). An RFC 7946 FeatureCollection of Points in
 * WGS 84, coordinates in [longitude, latitude] order, no `crs` member.
 *
 * Carries what was measured, entered and scored, with each value's source and
 * the model/profile versions behind it (DATA_POLICY §2.3). Leaves out photo
 * paths (useless off this phone), account IDs, sync state and anything
 * credential-like. It's an interchange file, not a backup: no photos, no app state.
 */

import { v4 as uuidV4 } from 'uuid';
import type { SurveyHistoryDetail } from '../surveyHistoryV2';

export interface SurveyFeatureProperties {
  survey_id: string;
  captured_at: string;
  water_body_type: string;
  gps_accuracy_m: number;
  forel_ule_class: number;
  hue_angle_deg: number;
  illumination: string;
  glare_ratio: number;
  water_temp_c: number;
  water_temp_source: string;
  salinity_ppt: number;
  salinity_source: string;
  notes: string | null;
  /** Flat copies of rank 1, so GIS tools can style by them. Null when every species is unsuitable. */
  top_species: string | null;
  top_class: string | null;
  top_score: number | null;
  all_unsuitable: boolean;
  results: {
    rank: number;
    species_id: string;
    name: string;
    common_name: string;
    hsi_score: number;
    suitability_class: string;
    si_temperature: number;
    si_salinity: number;
    tied: boolean;
    profile_version: number;
  }[];
  hsi_model_version: string;
  optics_model_version: string;
}

export interface SurveyFeatureCollection {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    id: string;
    geometry: { type: 'Point'; coordinates: [number, number] };
    properties: SurveyFeatureProperties;
  }[];
}

const validCoordinate = (lat: number, lon: number) =>
  Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;

export function surveyToFeature(d: SurveyHistoryDetail): SurveyFeatureCollection['features'][number] {
  if (!validCoordinate(d.latitude, d.longitude)) throw new Error(`Survey ${d.id} has no valid location`);
  const results = [...d.results].sort((a, b) => a.rank - b.rank);
  const allUnsuitable = results.length > 0 && results.every(r => r.suitability === 'unsuitable');
  const top = !allUnsuitable ? results[0] : undefined;
  return {
    type: 'Feature',
    id: d.id,
    geometry: { type: 'Point', coordinates: [d.longitude, d.latitude] },
    properties: {
      survey_id: d.id,
      captured_at: d.capturedAt,
      water_body_type: d.waterBodyType,
      gps_accuracy_m: d.gpsAccuracyM,
      forel_ule_class: d.fuClass,
      hue_angle_deg: d.hueAngle,
      illumination: d.illumination,
      glare_ratio: d.glareRatio,
      water_temp_c: d.temperatureC,
      water_temp_source: d.temperatureSource,
      salinity_ppt: d.salinityPpt,
      salinity_source: d.salinitySource,
      notes: d.notes,
      top_species: top?.name ?? null,
      top_class: top?.suitability ?? null,
      top_score: top?.score ?? null,
      all_unsuitable: allUnsuitable,
      results: results.map(r => ({
        rank: r.rank,
        species_id: r.speciesId,
        name: r.name,
        common_name: r.commonName,
        hsi_score: r.score,
        suitability_class: r.suitability,
        si_temperature: r.siTemperature,
        si_salinity: r.siSalinity,
        tied: r.tied,
        profile_version: r.profileVersion,
      })),
      hsi_model_version: d.hsiModelVersion,
      optics_model_version: d.opticsModelVersion,
    },
  };
}

export function buildFeatureCollection(details: SurveyHistoryDetail[]): SurveyFeatureCollection {
  return { type: 'FeatureCollection', features: details.map(surveyToFeature) };
}

/**
 * "linaw-surveys-2026-12-07-0941-3f2a9c1b.geojson": the phone's local time, then a short random
 * suffix so two exports in the same minute never overwrite each other.
 */
export function exportFileName(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  const suffix = uuidV4().replace(/-/g, '').slice(0, 8);
  return `linaw-surveys-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}-${suffix}.geojson`;
}
