/** Wording for map markers and the preview sheet (#95). Text alongside colour, always. */
import { suitability, formatScore, type SuitabilityClass } from '../../theme';
import type { SurveyMapPoint } from '../../services/map/surveyMapPoints';
import { formatCapturedAt, isSuitabilityClass, waterBodyLabel } from '../SurveyHistoryScreen/historyFormat';

/** The marker's class: the saved best match, or unsuitable when nothing suits. Null without a stored result. */
export function markerClass(point: SurveyMapPoint): SuitabilityClass | null {
  if (point.allUnsuitable) return 'unsuitable';
  const cls = point.top?.suitability;
  return cls && isSuitabilityClass(cls) ? cls : null;
}

/** "Tilapia · Highly suitable", or the all-unsuitable words. Never a recommendation when none suit. */
export function markerResult(point: SurveyMapPoint): string {
  if (!point.top) return 'No result stored';
  if (point.allUnsuitable) return 'None of the 5 species suit these conditions';
  const cls = point.top.suitability;
  return `${point.top.name} · ${isSuitabilityClass(cls) ? suitability[cls].label : cls}`;
}

/** The score line, shown only for a positive best match. */
export function markerScore(point: SurveyMapPoint): string | null {
  if (!point.top || point.allUnsuitable || !Number.isFinite(point.top.score)) return null;
  return `Score ${formatScore(point.top.score)}`;
}

export function markerTitle(point: SurveyMapPoint): string {
  return waterBodyLabel(point.waterBodyType);
}

export function markerSubtitle(point: SurveyMapPoint, now?: Date): string {
  const accuracy = Number.isFinite(point.gpsAccuracyM) ? ` · ±${Math.round(point.gpsAccuracyM)} m` : '';
  return `${formatCapturedAt(point.capturedAt, now)}${accuracy}`;
}

/** The marker's screen-reader label: place, time, result and photo availability. */
export function markerLabel(point: SurveyMapPoint, now?: Date): string {
  return `${markerTitle(point)}, ${markerSubtitle(point, now)}. ${markerResult(point)}.${point.hasPhoto ? '' : ' Photo not available.'}`;
}
