/** Wording and formatting for History and Survey detail (#93). Rendering only: stored codes never change. */
import type { RecordState } from '../../components';
import { suitability } from '../../theme';
import type { SurveyRecommendation, SurveySummary, SyncState } from '../../services/surveyHistory';

export const WATER_BODY_LABEL: Record<SurveySummary['waterBodyType'], string> = {
  pond: 'Pond',
  river: 'River',
  lake: 'Lake',
  coastal: 'Coastal',
};

export function recordState(sync: SyncState): RecordState {
  switch (sync) {
    case 'synced':
      return 'backedUp';
    case 'pending':
    case 'syncing':
      return 'pending';
    case 'failed':
      return 'failed';
    default:
      return 'local';
  }
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const time = (d: Date) => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** "Today, 9:41 AM" · "Yesterday, 4:10 PM" · "Dec 2, 7:55 AM" · "Dec 2, 2025, 7:55 AM". */
export function formatCapturedAt(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return 'Unknown time';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, now)) return `Today, ${time(d)}`;
  if (sameDay(d, yesterday)) return `Yesterday, ${time(d)}`;
  const date = d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
  return `${date}, ${time(d)}`;
}

/** The row's result line: the best match and its class, or the all-unsuitable words. */
export function resultLine(summary: SurveySummary): string {
  if (!summary.top) return 'No result stored';
  if (summary.allUnsuitable) return 'None suit these conditions';
  return `${summary.top.localName || summary.top.commonName} · ${suitability[summary.top.suitabilityClass].label}`;
}

/** The lower suitability index limits the score; none when both are ideal. */
export function limitingFactor(rec: Pick<SurveyRecommendation, 'siTemperature' | 'siSalinity'>): string | null {
  if (rec.siTemperature >= 1 && rec.siSalinity >= 1) return null;
  return rec.siTemperature <= rec.siSalinity ? 'temperature' : 'salinity';
}

export const formatCoordinate = (value: number) => value.toFixed(5);
