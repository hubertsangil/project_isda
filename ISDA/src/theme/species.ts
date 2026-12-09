/**
 * Species identity — Linaw design system v1.0 §2.4.
 *
 * Each of the five baseline species has a tile tint and a flat vector
 * illustration. These are identity colours, like the suitability colours are
 * data colours: they never appear on chrome (buttons, tabs, bars).
 *
 * The art is drawn on a 240 × 120 grid, head to the left, in layers so the
 * caudal fin can sway around `pivot` (FishIllustration animates it):
 *   fins (behind the body) → tail → body + skin (clipped to the body) → face.
 * SVG copies for docs live in docs/brand/species/ (build-species.mjs).
 */

export type SpeciesId =
  | 'tilapia_nile'
  | 'milkfish'
  | 'catfish_african'
  | 'snakehead_striped'
  | 'carp_common';

export const SPECIES_IDS: readonly SpeciesId[] = [
  'tilapia_nile',
  'milkfish',
  'catfish_african',
  'snakehead_striped',
  'carp_common',
];

export const isSpeciesId = (id: string): id is SpeciesId => (SPECIES_IDS as readonly string[]).includes(id);

/** Tile tints behind each illustration (light / dark). */
export const speciesTints: Record<SpeciesId | 'generic', { light: string; dark: string }> = {
  tilapia_nile: { light: '#DCE8EE', dark: '#182A33' },
  milkfish: { light: '#D9ECEA', dark: '#16302D' },
  catfish_african: { light: '#E8E2D4', dark: '#2A261D' },
  snakehead_striped: { light: '#E2E6D0', dark: '#23291A' },
  carp_common: { light: '#F3E4C6', dark: '#33291A' },
  generic: { light: '#E3EEF7', dark: '#102A3C' },
};

export interface FishShape {
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  /** Clip this shape to another path (e.g. fin rays to their fin). */
  clip?: string;
}

export interface FishArt {
  /** Fins behind the body (dorsal, anal, pelvic). */
  fins: FishShape[];
  /** Caudal fin, on its own layer so it can sway. */
  tail: FishShape[];
  /** Where the tail joins the body, on the 240 × 120 grid. */
  pivot: readonly [number, number];
  /** Body silhouette; `skin` is clipped to it. */
  body: string;
  bodyFill: string;
  /** Back, belly and markings, clipped to the body. */
  skin: FishShape[];
  /** On top: gill line, pectoral fin, eye, mouth, barbels. */
  face: FishShape[];
}

export const FISH_GRID = { width: 240, height: 120 } as const;

/** A circle as a path, so every shape is one primitive. */
const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;

const eye = (cx: number, cy: number, r: number, white: string, pupil: string, iris?: string): FishShape[] => [
  { d: circle(cx, cy, r), fill: white },
  ...(iris ? [{ d: circle(cx - 0.4, cy, r * 0.66), fill: iris }] : []),
  { d: circle(cx - 0.5, cy, r * (iris ? 0.38 : 0.6)), fill: pupil },
  { d: circle(cx - r * 0.3, cy - r * 0.28, Math.max(1, r * 0.2)), fill: '#FFFFFF' },
];

/** Carp scales: ")" arcs in offset rows. */
function scaleArcs(): string {
  const out: string[] = [];
  [40, 50, 60, 70, 80, 90].forEach((y, row) => {
    for (let x = 76 + (row % 2) * 6; x <= 184; x += 12) {
      out.push(`M${x} ${y - 5}C${x + 5} ${y - 4} ${x + 5} ${y + 4} ${x} ${y + 5}`);
    }
  });
  return out.join('');
}

/** Snakehead bands: forward-pointing chevrons. */
function chevrons(xs: number[]): string {
  return xs.map(x => `M${x} 40L${x + 9} 40L${x - 1} 62L${x + 9} 86L${x} 86L${x - 10} 62Z`).join('');
}

const TILAPIA_DORSAL = 'M58 34C66 18 92 10 124 9C150 8 170 14 184 30C190 38 188 46 182 50L120 42Z';
const TILAPIA_PECTORAL = 'M58 66C66 58 84 56 100 60C94 68 80 74 62 72Z';
const MILKFISH_PECTORAL = 'M48 70C60 65 76 67 88 74C76 78 60 77 48 73Z';

const tilapia: FishArt = {
  fins: [
    { d: TILAPIA_DORSAL, fill: '#7C8B8E' },
    {
      d: 'M70 34L72 2M84 32L87 2M98 30L101 2M112 30L114 2M126 30L127 2M140 30L141 2',
      stroke: '#5F7275',
      strokeWidth: 1.6,
      clip: TILAPIA_DORSAL,
    },
    { d: 'M128 90C144 100 164 104 178 98C184 92 184 84 182 78L140 84Z', fill: '#7C8B8E' },
    { d: 'M68 92C70 102 78 110 88 112C86 104 84 98 82 92Z', fill: '#C96A55' },
  ],
  tail: [
    { d: 'M184 50C198 38 220 34 232 40C236 54 236 68 232 82C220 88 198 84 184 72Z', fill: '#8B9A9C' },
    {
      d: 'M198 44C200 56 200 66 198 78M208 40C210 54 210 68 208 82M218 38C220 54 220 68 218 84',
      stroke: '#4A585B',
      strokeWidth: 2.2,
    },
    { d: 'M231 41C235 54 235 68 231 81', stroke: '#C96A55', strokeWidth: 3 },
  ],
  pivot: [188, 61],
  body: 'M18 62C22 44 44 28 78 24C118 19 160 30 190 50L190 72C160 92 118 101 78 98C46 95 24 80 18 62Z',
  bodyFill: '#9AA9A6',
  skin: [
    { d: 'M0 0H240V54C190 50 130 42 70 44C44 45 26 50 0 58Z', fill: '#5F7275' },
    { d: 'M0 120H240V74C190 80 130 88 70 84C44 82 26 76 0 70Z', fill: '#DCE1DA' },
    { d: 'M94 18h8v86h-8ZM114 18h8v86h-8ZM134 20h8v80h-8ZM154 26h8v70h-8Z', fill: '#3E4C50', opacity: 0.16 },
  ],
  face: [
    { d: 'M50 36C60 50 60 76 50 90', stroke: '#4A585B', strokeWidth: 2 },
    { d: TILAPIA_PECTORAL, fill: '#B9C4C1' },
    { d: 'M62 68L98 60M62 71L94 66', stroke: '#8A9A98', strokeWidth: 1.2, clip: TILAPIA_PECTORAL },
    ...eye(38, 50, 7, '#F5F7F2', '#18211F'),
    { d: 'M19 63C22 66 26 66 29 64', stroke: '#3E4C50', strokeWidth: 2 },
  ],
};

const milkfish: FishArt = {
  fins: [
    { d: 'M92 40C100 28 108 18 116 12C116 22 120 32 130 40Z', fill: '#7D9BAA' },
    { d: 'M112 82C118 92 126 97 134 97C131 90 128 85 125 81Z', fill: '#9DB4BF' },
    { d: 'M148 76C155 85 163 90 171 90C168 83 165 78 162 73Z', fill: '#9DB4BF' },
  ],
  tail: [
    { d: 'M184 54C198 44 218 26 238 14C231 32 222 47 214 60C222 73 231 88 238 106C218 94 198 76 184 66Z', fill: '#87A3B0' },
    { d: 'M196 50C208 40 222 28 236 18M196 70C208 80 222 92 236 102', stroke: '#5E8194', strokeWidth: 2.4 },
  ],
  pivot: [188, 60],
  body: 'M12 60C20 46 48 37 86 36C128 35 164 45 188 54L188 66C164 75 128 85 86 84C48 83 20 74 12 60Z',
  bodyFill: '#B6C8D0',
  skin: [
    { d: 'M0 0H240V52C190 48 130 44 80 46C50 47 26 52 0 58Z', fill: '#3F6E86' },
    { d: 'M0 120H240V68C190 72 130 80 80 76C50 74 26 68 0 64Z', fill: '#EEF2F1' },
    { d: 'M40 57C90 55 150 57 188 59L188 62C150 62 90 62 40 61Z', fill: '#D6E2E7' },
  ],
  face: [
    { d: 'M44 42C52 52 52 70 44 80', stroke: '#7D9BAA', strokeWidth: 2 },
    { d: MILKFISH_PECTORAL, fill: '#CFDCE2' },
    { d: 'M52 71L86 73M52 73L82 77', stroke: '#9DB4BF', strokeWidth: 1.2, clip: MILKFISH_PECTORAL },
    ...eye(32, 54, 7.5, '#F5F8F8', '#16222A'),
    { d: 'M13 60C16 62 19 62 22 61', stroke: '#2F5568', strokeWidth: 2 },
  ],
};

const catfish: FishArt = {
  fins: [
    { d: 'M72 47C100 35 160 35 194 46C199 50 199 55 196 58L72 52Z', fill: '#646857' },
    { d: 'M106 82C140 94 176 92 196 76L196 68L106 78Z', fill: '#646857' },
    { d: 'M96 84C100 92 106 96 112 96C110 90 108 86 106 83Z', fill: '#5E6252' },
  ],
  tail: [{ d: 'M194 52C208 43 226 45 233 60C228 76 210 82 194 74Z', fill: '#5A5E4F' }],
  pivot: [198, 63],
  body: 'M18 66C20 55 31 47 50 45C82 41 142 44 198 56L198 70C142 82 82 87 50 85C31 83 18 76 18 66Z',
  bodyFill: '#6C705F',
  skin: [
    { d: 'M0 0H240V56C190 50 130 46 80 47C52 48 30 52 0 60Z', fill: '#3E4339' },
    { d: 'M0 120H240V70C190 76 130 84 80 82C52 81 30 76 0 72Z', fill: '#D3CDB9' },
    {
      d: [
        ellipse(88, 60, 6, 3.4),
        ellipse(110, 66, 5, 3),
        ellipse(128, 58, 7, 3.6),
        ellipse(148, 65, 5.6, 3.2),
        ellipse(166, 59, 6, 3.2),
        ellipse(122, 73, 4.6, 2.6),
        ellipse(142, 74, 5, 2.6),
        ellipse(180, 65, 4.6, 2.8),
        ellipse(72, 67, 4.4, 2.6),
      ].join(''),
      fill: '#4B4F41',
      opacity: 0.55,
    },
  ],
  face: [
    { d: 'M56 50C62 58 62 74 56 82', stroke: '#4B4F41', strokeWidth: 2 },
    { d: 'M56 76C66 79 74 85 77 92C68 91 60 87 54 81Z', fill: '#5E6252' },
    ...eye(36, 57, 4.6, '#EDEBE2', '#141714'),
    { d: 'M18 68C22 70 28 71 33 70', stroke: '#2C2F27', strokeWidth: 2 },
    {
      d: 'M25 57C27 49 33 44 42 41M21 66C28 76 44 82 66 84M23 71C28 81 38 88 52 92M28 72C33 79 41 83 52 85',
      stroke: '#3A3E34',
      strokeWidth: 2.2,
    },
  ],
};

const snakehead: FishArt = {
  fins: [
    { d: 'M62 44C90 32 160 32 192 44C197 48 197 53 194 57L62 49Z', fill: '#574A30' },
    { d: 'M98 80C130 93 170 92 194 75L194 70L98 77Z', fill: '#574A30' },
    { d: 'M82 82C86 90 92 94 98 94C96 88 94 85 92 82Z', fill: '#6A5B3C' },
  ],
  tail: [
    { d: 'M192 50C207 42 228 45 235 62C229 79 208 83 192 76Z', fill: '#4D412A' },
    { d: 'M200 54C212 52 222 54 230 58M200 63C212 63 222 63 232 63M200 72C212 74 222 72 230 68', stroke: '#3B3220', strokeWidth: 1.6 },
  ],
  pivot: [196, 63],
  body: 'M16 64C18 52 30 44 52 42C90 39 150 44 196 54L196 72C150 82 90 85 52 83C30 82 16 75 16 64Z',
  bodyFill: '#6F5F3F',
  skin: [
    { d: 'M0 0H240V54C190 50 130 46 80 46C52 46 30 50 0 58Z', fill: '#3B3424' },
    { d: 'M0 120H240V72C190 78 130 85 80 82C52 80 30 76 0 70Z', fill: '#E4DAC0' },
    { d: chevrons([80, 102, 124, 146, 168, 190]), fill: '#2B2517', opacity: 0.6 },
  ],
  face: [
    { d: 'M52 46C60 56 60 72 52 80', stroke: '#3B3424', strokeWidth: 2 },
    { d: 'M54 66C66 61 80 65 85 73C75 80 62 79 54 72Z', fill: '#7A6844' },
    ...eye(32, 54, 5.4, '#F3EBD3', '#1A1510', '#B5562B'),
    { d: 'M17 65C22 69 30 70 36 67', stroke: '#2A2418', strokeWidth: 2.2 },
  ],
};

const carp: FishArt = {
  fins: [
    { d: 'M84 30L102 6C107 11 112 17 120 21C140 27 160 35 180 46L178 50L84 36Z', fill: '#B5773C' },
    { d: 'M88 30L103 7', stroke: '#8B5A26', strokeWidth: 2.2 },
    { d: 'M148 88L156 102C164 104 172 99 176 91L170 80Z', fill: '#B5773C' },
    { d: 'M98 92C104 102 112 108 119 108C117 100 115 96 113 92Z', fill: '#B5773C' },
  ],
  tail: [
    { d: 'M186 52C200 40 220 26 236 20C230 37 224 50 217 62C224 74 230 87 236 104C220 98 200 84 186 72Z', fill: '#A86A2F' },
    { d: 'M196 52C208 44 220 34 232 26M196 72C208 80 220 90 232 98', stroke: '#8B5A26', strokeWidth: 1.6 },
  ],
  pivot: [190, 62],
  body: 'M20 64C26 46 50 31 86 26C122 21 162 34 190 52L190 72C162 88 122 98 86 96C52 94 26 82 20 64Z',
  bodyFill: '#C99640',
  skin: [
    { d: 'M0 0H240V50C190 46 130 38 80 40C52 42 30 48 0 56Z', fill: '#7B5A22' },
    { d: 'M0 120H240V76C190 82 130 92 80 88C52 86 30 80 0 72Z', fill: '#F2DEA9' },
    { d: scaleArcs(), stroke: '#9C6E27', strokeWidth: 1.4, opacity: 0.55 },
  ],
  face: [
    { d: 'M56 34C66 50 66 80 56 92', stroke: '#8B5A26', strokeWidth: 2.2 },
    { d: 'M54 76C64 74 76 80 83 89C72 91 60 87 54 81Z', fill: '#B5773C' },
    ...eye(40, 52, 6, '#FBF3DE', '#1F160A'),
    { d: 'M20 64C21 68 25 71 30 70', stroke: '#6B4A1A', strokeWidth: 2.2 },
    { d: 'M22 69C20 75 22 80 27 83M27 71C28 77 31 81 36 83', stroke: '#8B5A26', strokeWidth: 2 },
  ],
};

/** Neutral silhouette for a profile id the app doesn't have art for. */
const generic: FishArt = {
  ...milkfish,
  fins: milkfish.fins.map(f => ({ ...f, fill: f.fill ? '#8FA6B3' : undefined })),
  tail: [{ d: milkfish.tail[0].d, fill: '#7E97A5' }],
  bodyFill: '#A9BBC5',
  skin: [
    { d: 'M0 0H240V52C190 48 130 44 80 46C50 47 26 52 0 58Z', fill: '#5F7C8C' },
    { d: 'M0 120H240V68C190 72 130 80 80 76C50 74 26 68 0 64Z', fill: '#DCE5EA' },
  ],
};

export const fishArt: Record<SpeciesId | 'generic', FishArt> = {
  tilapia_nile: tilapia,
  milkfish,
  catfish_african: catfish,
  snakehead_striped: snakehead,
  carp_common: carp,
  generic,
};

export const fishArtFor = (id: string): FishArt => (isSpeciesId(id) ? fishArt[id] : fishArt.generic);
export const speciesTintFor = (id: string, scheme: 'light' | 'dark'): string =>
  (isSpeciesId(id) ? speciesTints[id] : speciesTints.generic)[scheme];
