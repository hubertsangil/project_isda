/**
 * Pure presentation helpers for SpeciesScreen (#94).
 *
 * Derives human-readable optimum and tolerance ranges directly from the stored
 * SQLite v2 suitability curve points so the UI can never disagree with scoring.
 */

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

export function summarizeCurve(points: readonly CurvePoint[], unit: string): CurveSummary {
  if (points.length === 0) {
    return { optimum: null, tolerance: `— ${unit}`, endpointNote: null };
  }

  const optimal = points.filter(([, si]) => si === 1);
  let optimum: string | null = null;
  if (optimal.length >= 2) {
    optimum = `${optimal[0][0]}–${optimal[optimal.length - 1][0]} ${unit}`;
  } else if (optimal.length === 1) {
    optimum = `${optimal[0][0]} ${unit}`;
  }

  const first = points[0];
  const last = points[points.length - 1];
  const tolerance = `${first[0]}–${last[0]} ${unit}`;

  const notes: string[] = [];
  if (first[1] > 0 && first[1] < 1) {
    notes.push(`At ${first[0]} ${unit}, suitability is ${first[1]} (partial tolerance).`);
  }
  if (last[1] > 0 && last[1] < 1) {
    notes.push(`At ${last[0]} ${unit}, suitability is ${last[1]} (partial tolerance).`);
  }

  return {
    optimum,
    tolerance,
    endpointNote: notes.length > 0 ? notes.join(' ') : null,
  };
}

/**
 * Supplementary readable source labels and qualitative water-appearance notes
 * from docs/SCIENCE_MODEL.md. Numeric thresholds always come from SQLite.
 */
export const SPECIES_PRESENTATION_NOTES: Readonly<Record<string, SpeciesPresentationNotes>> = {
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
