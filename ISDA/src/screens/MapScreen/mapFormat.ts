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

/** "A, B and C" */
function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * The other suitable fish after the best match, in words: "Also suits Bangus
 * and Hito." The pin shows them as bubbles; this is what a screen reader hears.
 */
export function alsoSuits(point: SurveyMapPoint): string | null {
  if (point.allUnsuitable) return null;
  const rest = point.suitable.filter(sp => sp.speciesId !== point.top?.speciesId).map(sp => sp.name);
  return rest.length > 0 ? `Also suits ${joinNames(rest)}` : null;
}

/** The pin's screen-reader label: place, time, result, the other suitable fish and photo availability. */
export function markerLabel(point: SurveyMapPoint, now?: Date): string {
  const more = alsoSuits(point);
  return `${markerTitle(point)}, ${markerSubtitle(point, now)}. ${markerResult(point)}.${more ? ` ${more}.` : ''}${
    point.hasPhoto ? '' : ' Photo not available.'
  }`;
}

/** The whole map's label on Android, where a screen reader can't reach the pins. */
export function mapLabel(count: number): string {
  if (count === 0) return 'Map. No surveys shown.';
  return count === 1 ? 'Map, 1 survey shown. It’s also in History.' : `Map, ${count} surveys shown. Each one is also in History.`;
}

/**
 * A cluster's screen-reader label: how many surveys, then how many of each
 * class in words, best first. "12 surveys here. 5 highly suitable,
 * 3 marginally suitable, 4 none suit."
 */
export function clusterLabel(points: readonly SurveyMapPoint[]): string {
  const order: (SuitabilityClass | null)[] = ['highly', 'moderately', 'marginally', 'unsuitable', null];
  const counts = new Map<SuitabilityClass | null, number>();
  for (const p of points) {
    const cls = markerClass(p);
    counts.set(cls, (counts.get(cls) ?? 0) + 1);
  }
  const parts = order
    .filter(cls => counts.has(cls))
    .map(cls => {
      const n = counts.get(cls)!;
      if (cls === 'unsuitable') return `${n} none suit`;
      if (cls === null) return `${n} without a result`;
      return `${n} ${suitability[cls].label.toLowerCase()}`;
    });
  return `${points.length} surveys here. ${parts.join(', ')}.`;
}
