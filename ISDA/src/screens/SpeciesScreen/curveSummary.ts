/**
 * Pure presentation helpers for SpeciesScreen (#94).
 *
 * Derives human-readable optimum and tolerance ranges directly from the stored
 * SQLite v2 suitability curve points, matching `evaluateCurve` (which clamps
 * values past either end of the curve to the endpoint's suitability).
 */

import { BUNDLED_PROFILE_VERSION } from '../../services/seedProfilesV2';

export type CurvePoint = readonly [input: number, suitability: number];

export interface CurveSummary {
  optimum: string | null;
  tolerance: string;
  endpointNote: string | null;
}

export interface SpeciesPresentationNotes {
  sourceSummary: string;
  waterAppearanceNote: string;
}

function formatEndpointValue(value: number, unit: string): string {
  return `${value} ${unit}`;
}

export function summarizeCurve(points: readonly CurvePoint[], unit: string): CurveSummary {
  if (points.length === 0) {
    return { optimum: null, tolerance: `— ${unit}`, endpointNote: null };
  }

  const lastIdx = points.length - 1;
  const first = points[0];
  const last = points[lastIdx];

  // Collect continuous runs where suitability === 1 so dips between peaks are never hidden.
  const runs: Array<{ startIdx: number; endIdx: number }> = [];
  let runStart: number | null = null;
  for (let i = 0; i < points.length; i += 1) {
    if (points[i][1] === 1) {
      if (runStart === null) runStart = i;
    } else if (runStart !== null) {
      runs.push({ startIdx: runStart, endIdx: i - 1 });
      runStart = null;
    }
  }
  if (runStart !== null) {
    runs.push({ startIdx: runStart, endIdx: lastIdx });
  }

  let optimum: string | null = null;
  if (runs.length > 0) {
    optimum = runs
      .map(({ startIdx, endIdx }) => {
        const openLeft = startIdx === 0 && first[0] > 0;
        const openRight = endIdx === lastIdx;
        if (openLeft && openRight) return 'All values';
        if (openLeft) return `≤ ${formatEndpointValue(points[endIdx][0], unit)}`;
        if (openRight) return `≥ ${formatEndpointValue(points[startIdx][0], unit)}`;
        if (startIdx === endIdx) return formatEndpointValue(points[startIdx][0], unit);
        return `${points[startIdx][0]}–${points[endIdx][0]} ${unit}`;
      })
      .join(', ');
  }

  // Trim leading and trailing flat SI = 0 plateaus for tolerance.
  const firstPositiveIdx = points.findIndex(([, si]) => si > 0);
  let tolerance: string;
  if (firstPositiveIdx === -1) {
    tolerance = 'None';
  } else {
    let lastPositiveIdx = lastIdx;
    while (lastPositiveIdx > 0 && points[lastPositiveIdx][1] === 0) {
      lastPositiveIdx -= 1;
    }

    const tolStartIdx = firstPositiveIdx > 0 ? firstPositiveIdx - 1 : 0;
    const tolEndIdx = lastPositiveIdx < lastIdx ? lastPositiveIdx + 1 : lastIdx;
    const openLeftTol = first[1] > 0 && first[0] > 0;
    const openRightTol = last[1] > 0;

    if (openLeftTol && openRightTol) {
      tolerance = 'All values';
    } else if (openLeftTol) {
      tolerance = `≤ ${formatEndpointValue(points[tolEndIdx][0], unit)}`;
    } else if (openRightTol) {
      tolerance = `≥ ${formatEndpointValue(points[tolStartIdx][0], unit)}`;
    } else {
      tolerance = `${points[tolStartIdx][0]}–${points[tolEndIdx][0]} ${unit}`;
    }
  }

  // Surface any non-zero endpoint suitability because evaluateCurve holds end values past the curve.
  const notes: string[] = [];
  if (first[1] > 0) {
    if (first[0] === 0 && first[1] < 1) {
      notes.push(`At 0 ${unit}, suitability is ${first[1]} (partial tolerance).`);
    } else if (first[0] > 0) {
      notes.push(`At or below ${formatEndpointValue(first[0], unit)}, suitability stays ${first[1]}.`);
    }
  }
  if (last[1] > 0) {
    notes.push(`At or above ${formatEndpointValue(last[0], unit)}, suitability stays ${last[1]}.`);
  }

  return {
    optimum,
    tolerance,
    endpointNote: notes.length > 0 ? notes.join(' ') : null,
  };
}

/**
 * Supplementary readable source labels and qualitative water-appearance notes
 * written for bundled profile v1 (docs/SCIENCE_MODEL.md).
 * Returns null for newer profile versions so labels never drift from updated links.
 */
const V1_PRESENTATION_NOTES: Readonly<Record<string, SpeciesPresentationNotes>> = {
  tilapia_nile: {
    sourceSummary: 'Abd El-Hack et al. (2022); Likongwe et al. (1996); Al-Amoudi (1987); FishBase',
    waterAppearanceNote: 'Thrives in productive green pond water; Forel–Ule color is shown qualitatively only.',
  },
  milkfish: {
    sourceSummary: 'SEAFDEC/AQD; FAO; Lin (1969); Duenas & Young (1983); FishBase',
    waterAppearanceNote: 'SEAFDEC notes brackish ponds are ready to stock when water turns green; Forel–Ule is not scored.',
  },
  catfish_african: {
    sourceSummary: 'Kasihmuddin (2021); Britz & Hecht (1987); Dawood et al. (2022); FishBase',
    waterAppearanceNote: 'Tolerates turbid freshwater ponds; Forel–Ule and turbidity are not scored.',
  },
  snakehead_striped: {
    sourceSummary: 'Huong (2021); Herlina et al. (2024); Can Tho University studies',
    waterAppearanceNote: 'Freshwater and low-brackish species; Forel–Ule is displayed as qualitative water appearance only.',
  },
  carp_common: {
    sourceSummary: 'Edwards & Twomey (1982, USFWS); Huet (1970); Soller et al. (1965); Askerov (1975)',
    waterAppearanceNote: 'USFWS turbidity curve uses JTU (not measurable by phone camera), so turbidity is not scored.',
  },
};

export function getPresentationNotes(
  speciesId: string,
  profileVersion: number,
): SpeciesPresentationNotes | null {
  if (profileVersion !== BUNDLED_PROFILE_VERSION) {
    return null;
  }
  return V1_PRESENTATION_NOTES[speciesId] ?? null;
}
