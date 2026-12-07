/** Wording and formatting for History and Survey detail (#93). Rendering only: stored codes never change. */
import type { RecordState } from '../../components';
import { suitability, type SuitabilityClass } from '../../theme';
import type { SurveyHistoryItem, SyncState } from '../../services/surveyHistoryV2';

export function isSuitabilityClass(value: string): value is SuitabilityClass {
  return Object.prototype.hasOwnProperty.call(suitability, value);
}

/** "pond" → "Pond". */
export const waterBodyLabel = (type: string) => `${type[0]?.toUpperCase() ?? ''}${type.slice(1)}`;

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

/** The row's result line: the best match and its stored class, or the all-unsuitable words. */
export function resultLine(item: SurveyHistoryItem): string {
  if (!item.top) return 'No result stored';
  if (item.allUnsuitable) return 'None suit these conditions';
  const cls = item.top.suitability;
  return `${item.top.name} · ${isSuitabilityClass(cls) ? suitability[cls].label : cls}`;
}

/** The lower suitability index limits the score; none when both are ideal. */
export function limitingFactor(rec: { siTemperature: number; siSalinity: number }): string | null {
  if (rec.siTemperature >= 1 && rec.siSalinity >= 1) return null;
  return rec.siTemperature <= rec.siSalinity ? 'temperature' : 'salinity';
}

export const formatCoordinate = (value: number) => value.toFixed(5);
