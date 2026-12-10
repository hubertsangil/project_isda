/**
 * Species identity — Linaw design system v1.0 §2.4 and §11.
 *
 * Each of the five baseline species has a tile tint and an illustration. These
 * are identity colours, like the suitability colours are data colours: they
 * never appear on chrome (buttons, tabs, bars).
 *
 * This is the only copy of the art. FishIllustration draws it still;
 * docs/brand/lottie bends it into the swimming Lotties (rebuild them after a
 * change here); docs/brand/species writes SVG copies.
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

/** Straight-line gradient between two points, in the fish's own units. */
export interface FishGradient {
  from: readonly [number, number];
  to: readonly [number, number];
  /** [offset 0..1, colour] */
  stops: readonly (readonly [number, string])[];
}

export interface FishPart {
  name: string;
  d: string;
  fill: FishGradient;
  /** A few strokes over it, in the fish's `lineColor`. */
  lines?: string;
}

/**
 * Chunky shapes facing right around (0, 0): about 190 long, the tail's joint
 * near x −66. Paths use absolute M, L, C and Z only, so docs/brand/lottie can
 * bend them. Drawn in this order, then the mouth.
 */
export interface FishArt {
  tail: FishPart;
  fins: readonly FishPart[];
  body: string;
  bodyFill: FishGradient;
  /** The darker upper half; its top edge is the body's. */
  back: string;
  backFill: FishGradient;
  /** What you know the fish by: bars, a side stripe, spots, chevrons or scales. */
  marks: { d: string; color: string; opacity: number; /** Strokes this wide instead of fills. */ stroke?: number };
  lineColor: string;
  barbels?: { d: string; color: string; width: number };
  /** The fin on its side, drawn around `at` so it can flap. */
  side: { at: readonly [number, number]; d: string; fill: FishGradient; lines: string };
  eye: { at: readonly [number, number]; r: number };
  /** Eyelid colour (the back's, near the eye). */
  lid: string;
  mouth: { at: readonly [number, number]; color: string };
}

/** The box a still fish is drawn in, and how the art sits in it. */
export const FISH_GRID = { width: 240, height: 120, scale: 0.88, x: 130, y: 61 } as const;

/** A circle as four curves. */
export const circlePath = (x: number, y: number, rx: number, ry = rx): string => {
  const a = rx * 0.5523;
  const b = ry * 0.5523;
  const n = (v: number) => Math.round(v * 100) / 100;
  return (
    `M${n(x - rx)} ${n(y)}C${n(x - rx)} ${n(y - b)} ${n(x - a)} ${n(y - ry)} ${n(x)} ${n(y - ry)}` +
    `C${n(x + a)} ${n(y - ry)} ${n(x + rx)} ${n(y - b)} ${n(x + rx)} ${n(y)}` +
    `C${n(x + rx)} ${n(y + b)} ${n(x + a)} ${n(y + ry)} ${n(x)} ${n(y + ry)}` +
    `C${n(x - a)} ${n(y + ry)} ${n(x - rx)} ${n(y + b)} ${n(x - rx)} ${n(y)}Z`
  );
};

const down = (y0: number, y1: number, ...colors: string[]): FishGradient => ({
  from: [0, y0],
  to: [0, y1],
  stops: colors.map((c, i) => [i / (colors.length - 1), c] as const),
});
const along = (x0: number, x1: number, a: string, b: string): FishGradient => ({
  from: [x0, 0],
  to: [x1, 0],
  stops: [[0, a], [1, b]],
});

/** The side fin is the same leaf on every fish. */
const sideFin = (at: readonly [number, number], root: string, tip: string): FishArt['side'] => ({
  at,
  d: 'M4 -8C-8 -14 -32 -10 -36 4C-38 18 -16 20 -4 14C6 10 10 -2 4 -8Z',
  fill: along(4, -36, root, tip),
  lines: 'M-9 0C-15 0 -21 1 -26 3M-9 7C-14 8 -18 9 -22 10',
});

/** Deep body, three broad bars, long spiny fin. */
const tilapia: FishArt = {
  body: 'M78 8C76 -20 48 -44 12 -43C-20 -42 -42 -20 -66 -12C-70 -5 -70 7 -66 13C-42 20 -20 43 14 43C48 43 78 32 78 8Z',
  bodyFill: down(-44, 44, '#4E9C9B', '#A5D6C5', '#FBF6E3'),
  back: 'M76.5 -1C70 -24 45 -44 12 -43C-20 -42 -42 -20 -66 -12C-68 -8 -69 -4 -69 -1C-40 -5 -20 -16 12 -16C40 -16 58 -8 76.5 -1Z',
  backFill: down(-44, 0, '#2F7F86', '#63AEA9'),
  marks: {
    d: 'M14 -43C4 -43 -1 -42 -4 -41C-9 -22 -8 -2 -3 12C0 19 8 18 9 11C6 -6 8 -24 14 -43ZM-18 -36C-24 -33 -28 -30 -32 -27C-35 -14 -34 -2 -30 8C-27 14 -20 12 -20 6C-22 -8 -22 -22 -18 -36ZM-43 -20C-47 -18 -51 -16 -54 -15C-56 -8 -55 -2 -53 4C-50 9 -45 7 -45 2C-46 -6 -46 -12 -43 -20Z',
    color: '#1F6670',
    opacity: 0.55,
  },
  fins: [
    { name: 'Dorsal fin', d: 'M42 -32C38 -58 8 -70 -18 -66C-44 -63 -58 -46 -50 -30C-46 -18 -30 -18 -10 -26C10 -32 30 -30 42 -32Z', fill: down(-68, -24, '#FF9A5E', '#D9473F'), lines: 'M18 -54C18 -50 17 -47 15 -44M-5 -58C-5 -54 -6 -49 -8 -44M-28 -56C-28 -50 -29 -44 -32 -38' },
    { name: 'Anal fin', d: 'M2 34C-4 54 -24 66 -38 58C-50 50 -50 30 -44 18C-30 16 -10 26 2 34Z', fill: down(20, 62, '#D9473F', '#FF9A5E'), lines: 'M-16 40C-18 45 -21 48 -24 50M-31 34C-33 39 -35 43 -38 46' },
    { name: 'Belly fin', d: 'M38 34C40 48 34 64 22 66C10 66 10 50 16 38C22 32 32 30 38 34Z', fill: down(34, 66, '#D9473F', '#FF9A5E') },
  ],
  tail: { name: 'Tail', d: 'M-60 -10C-72 -18 -84 -38 -100 -37C-114 -35 -110 -14 -106 0C-110 14 -114 36 -100 38C-84 39 -72 20 -60 11Z', fill: along(-60, -110, '#D9473F', '#FF9A5E'), lines: 'M-78 -10C-84 -15 -90 -20 -97 -25M-80 1C-86 1 -92 1 -98 1M-78 12C-84 17 -90 21 -97 26' },
  lineColor: '#B5323A',
  side: sideFin([10, 14], '#E8574A', '#FFA468'),
  eye: { at: [45, -9], r: 16.5 },
  lid: '#3B8C90',
  mouth: { at: [68, 14], color: '#1B5A63' },
};

/** Slim and silver, one tall fin, a deep fork in the tail. */
const milkfish: FishArt = {
  body: 'M82 4C74 -18 44 -32 8 -31C-22 -30 -46 -13 -68 -7C-71 -3 -71 5 -68 9C-46 14 -22 32 8 32C44 32 74 24 82 4Z',
  bodyFill: down(-32, 32, '#7DBBE2', '#D3EAF5', '#FFFFFF'),
  back: 'M80.5 0C71 -20 43 -32 8 -31C-22 -30 -46 -13 -68 -7C-70 -4 -70.5 -2 -70.5 0C-44 -2 -20 -9 10 -9C40 -9 60 -5 80.5 0Z',
  backFill: down(-32, 0, '#1F63A6', '#5AA6DC'),
  marks: { d: 'M20 5C-6 2 -38 1 -60 1C-64 2 -64 6 -60 7C-38 9 -6 12 20 12C26 11 26 6 20 5Z', color: '#8CC4E6', opacity: 0.7 },
  fins: [
    { name: 'Dorsal fin', d: 'M28 -24C20 -44 4 -66 -10 -67C-21 -66 -14 -46 -24 -21C-10 -16 16 -18 28 -24Z', fill: down(-66, -22, '#6FC3EE', '#2C74B8'), lines: 'M-6 -54C-5 -48 -6 -41 -8 -35M6 -44C6 -40 6 -37 5 -33' },
    { name: 'Anal fin', d: 'M-28 18C-30 34 -42 46 -51 43C-58 38 -54 22 -52 9C-42 9 -34 13 -28 18Z', fill: down(14, 44, '#2C74B8', '#6FC3EE') },
    { name: 'Belly fin', d: 'M14 27C14 40 6 54 -6 53C-15 51 -11 36 -7 26C0 22 10 23 14 27Z', fill: down(26, 54, '#2C74B8', '#6FC3EE') },
  ],
  tail: { name: 'Tail', d: 'M-60 -8C-74 -18 -86 -44 -105 -51C-117 -53 -112 -28 -93 1C-112 30 -117 55 -105 53C-86 46 -74 20 -60 10Z', fill: along(-60, -110, '#2C74B8', '#6FC3EE'), lines: 'M-77 -12C-84 -21 -91 -30 -100 -38M-77 14C-84 23 -91 32 -100 40' },
  lineColor: '#174F86',
  side: sideFin([18, 13], '#3C8BCB', '#8AD0F2'),
  eye: { at: [49, -5], r: 15.5 },
  lid: '#3A83C2',
  mouth: { at: [68, 12], color: '#1D4E7C' },
};

/** Long and low, whiskers, fins that run most of its length. */
const catfish: FishArt = {
  body: 'M84 10C84 -12 66 -28 40 -29C2 -30 -40 -16 -68 -10C-72 -4 -72 6 -68 12C-40 19 -4 33 34 33C62 33 84 28 84 10Z',
  bodyFill: down(-30, 33, '#8C83B4', '#C4B9D6', '#FBEFEA'),
  back: 'M83.5 5C80 -16 64 -28 40 -29C2 -30 -40 -16 -68 -10C-70 -7 -70.5 -3 -70.5 0C-40 -3 -6 -7 34 -5C54 -4 70 0 83.5 5Z',
  backFill: down(-30, 4, '#4C4573', '#8A80B2'),
  marks: { d: circlePath(12, -14, 6, 4.5) + circlePath(-8, -12, 4.5, 3.5) + circlePath(-25, -10, 5.5, 4) + circlePath(-44, -7, 4, 3) + circlePath(26, -20, 4, 3), color: '#352E5B', opacity: 0.6 },
  fins: [
    { name: 'Dorsal fin', d: 'M28 -22C22 -44 -2 -50 -24 -47C-48 -44 -66 -34 -68 -19C-68 -8 -54 -8 -36 -12C-14 -17 10 -18 28 -22Z', fill: down(-48, -16, '#F09AA8', '#A94C7B'), lines: 'M4 -38C4 -35 3 -32 1 -29M-18 -39C-18 -35 -19 -32 -21 -28M-40 -34C-40 -31 -41 -28 -44 -24' },
    { name: 'Anal fin', d: 'M4 24C-2 44 -24 51 -43 47C-60 43 -68 30 -66 14C-50 8 -20 14 4 24Z', fill: down(16, 50, '#A94C7B', '#F09AA8'), lines: 'M-14 32C-15 36 -17 38 -20 40M-38 28C-39 33 -42 36 -45 38' },
    { name: 'Belly fin', d: 'M36 28C38 42 32 55 21 55C10 54 12 39 16 29C22 24 32 25 36 28Z', fill: down(28, 55, '#A94C7B', '#F09AA8') },
  ],
  tail: { name: 'Tail', d: 'M-59 -9C-71 -25 -89 -32 -102 -22C-113 -11 -113 13 -102 24C-89 33 -71 27 -59 11Z', fill: along(-60, -110, '#A94C7B', '#F09AA8'), lines: 'M-78 -9C-84 -12 -90 -14 -96 -15M-80 1C-87 1 -93 1 -99 1M-78 11C-84 14 -90 16 -96 17' },
  lineColor: '#7F3462',
  barbels: { d: 'M78 -3C86 -8 94 -17 97 -28M82 13C91 18 97 28 97 40M73 22C79 31 80 41 75 50', color: '#7B70AE', width: 5 },
  side: sideFin([20, 15], '#B9598A', '#F7A9B2'),
  eye: { at: [51, -9], r: 14.5 },
  lid: '#675E93',
  mouth: { at: [71, 14], color: '#3D3564' },
};

/** A long hunter: dark chevrons, a wide mouth, fins the length of its back and belly. */
const snakehead: FishArt = {
  body: 'M86 9C80 -12 60 -28 32 -29C-6 -30 -42 -18 -68 -12C-72 -5 -72 7 -68 13C-42 20 -4 32 34 32C64 32 86 28 86 9Z',
  bodyFill: down(-30, 32, '#7FA857', '#C9D88C', '#FFF4CF'),
  back: 'M84 4C76 -15 58 -28 32 -29C-6 -30 -42 -18 -68 -12C-70 -8 -70.5 -4 -70.5 0C-42 -3 -6 -7 32 -6C54 -5 70 0 84 4Z',
  backFill: down(-30, 2, '#36613A', '#7BA655'),
  marks: { d: 'M16 -18C5 -8 5 10 16 20M-7 -17C-17 -7 -17 8 -7 17M-30 -13C-38 -5 -38 7 -30 14M-51 -8C-56 -3 -56 5 -51 10', color: '#234A2E', opacity: 0.75, stroke: 8 },
  fins: [
    { name: 'Dorsal fin', d: 'M30 -22C26 -44 2 -51 -22 -49C-48 -47 -68 -38 -70 -21C-70 -10 -56 -10 -38 -14C-16 -19 12 -19 30 -22Z', fill: down(-50, -18, '#FFC55A', '#D0762B'), lines: 'M8 -40C8 -37 7 -34 5 -31M-15 -42C-15 -38 -16 -34 -18 -31M-38 -38C-38 -34 -40 -31 -42 -27M-57 -29C-58 -27 -59 -25 -60 -23' },
    { name: 'Anal fin', d: 'M0 25C-6 44 -26 51 -44 47C-62 44 -70 31 -68 15C-52 10 -24 16 0 25Z', fill: down(18, 50, '#D0762B', '#FFC55A'), lines: 'M-18 33C-19 37 -21 39 -24 41M-41 30C-42 34 -45 37 -48 39' },
    { name: 'Belly fin', d: 'M34 28C36 41 30 53 20 53C10 52 12 38 15 29C21 25 30 25 34 28Z', fill: down(28, 53, '#D0762B', '#FFC55A') },
  ],
  tail: { name: 'Tail', d: 'M-59 -11C-71 -28 -90 -34 -103 -23C-113 -12 -113 14 -103 25C-90 35 -71 29 -59 12Z', fill: along(-60, -110, '#D0762B', '#FFC55A'), lines: 'M-78 -10C-84 -13 -90 -15 -97 -16M-80 1C-87 1 -93 1 -100 1M-78 12C-84 15 -90 17 -97 18' },
  lineColor: '#A2531E',
  side: sideFin([32, 16], '#DD8632', '#FFD077'),
  eye: { at: [50, -10], r: 14 },
  lid: '#558546',
  mouth: { at: [72, 14], color: '#234A2E' },
};

/** Round and golden, big scales, a tall fin that slopes away, two short whiskers. */
const carp: FishArt = {
  body: 'M80 12C76 -16 50 -42 10 -42C-22 -41 -44 -19 -67 -12C-71 -5 -71 7 -67 13C-44 20 -22 42 12 42C46 42 80 34 80 12Z',
  bodyFill: down(-42, 42, '#F2A23A', '#FFCF74', '#FFF6D8'),
  back: 'M78 2C70 -22 46 -42 10 -42C-22 -41 -44 -19 -67 -12C-69 -8 -69.5 -4 -69.5 -1C-40 -5 -20 -17 12 -17C40 -17 60 -8 78 2Z',
  backFill: down(-42, 0, '#C2571F', '#F0993A'),
  marks: { d: 'M12 -8C18 -4 18 4 12 8M-6 -18C0 -14 0 -6 -6 -2M-6 4C0 8 0 16 -6 20M-24 -10C-18 -6 -18 2 -24 6M-40 -5C-35 -2 -35 5 -40 8M-24 14C-20 16 -19 21 -23 24', color: '#B8561F', opacity: 0.6, stroke: 4 },
  fins: [
    { name: 'Dorsal fin', d: 'M34 -32C34 -52 20 -70 6 -67C-8 -60 -30 -54 -49 -43C-60 -36 -57 -19 -46 -19C-28 -22 2 -33 34 -32Z', fill: down(-68, -24, '#FF8450', '#CC3A2B'), lines: 'M14 -54C14 -49 13 -45 11 -41M-9 -50C-9 -46 -10 -42 -12 -38M-32 -41C-32 -38 -34 -34 -36 -31' },
    { name: 'Anal fin', d: 'M-8 32C-10 48 -24 60 -36 56C-48 50 -47 32 -43 18C-32 18 -18 24 -8 32Z', fill: down(20, 58, '#CC3A2B', '#FF8450'), lines: 'M-21 38C-23 43 -25 46 -28 48' },
    { name: 'Belly fin', d: 'M36 35C38 49 32 63 21 64C10 63 10 49 15 38C21 32 31 31 36 35Z', fill: down(34, 64, '#CC3A2B', '#FF8450') },
  ],
  tail: { name: 'Tail', d: 'M-60 -10C-72 -20 -84 -44 -102 -46C-116 -46 -112 -22 -98 1C-112 24 -116 48 -102 48C-84 46 -72 22 -60 11Z', fill: along(-60, -110, '#CC3A2B', '#FF8450'), lines: 'M-77 -11C-84 -19 -90 -26 -98 -32M-77 13C-84 21 -90 28 -98 34' },
  lineColor: '#A0271F',
  barbels: { d: 'M74 22C79 27 80 33 77 39M65 24C69 29 69 35 65 40', color: '#C2571F', width: 4 },
  side: sideFin([12, 16], '#DC4A35', '#FF9760'),
  eye: { at: [46, -8], r: 15.5 },
  lid: '#D9752B',
  mouth: { at: [68, 15], color: '#8A3A16' },
};

/** For a profile id the app has no art for: the milkfish, greyed. */
const generic: FishArt = {
  ...milkfish,
  bodyFill: down(-32, 32, '#A9BBC5', '#D3DEE4', '#FFFFFF'),
  backFill: down(-32, 0, '#5F7C8C', '#93ABB8'),
  marks: { ...milkfish.marks, opacity: 0 },
  fins: milkfish.fins.map(f => ({ ...f, fill: down(f.fill.from[1], f.fill.to[1], '#8FA6B3', '#6F8998') })),
  tail: { ...milkfish.tail, fill: along(-60, -110, '#6F8998', '#A4B8C3') },
  lineColor: '#54707F',
  side: sideFin([18, 13], '#7E97A5', '#B4C5CE'),
  lid: '#7B95A3',
  mouth: { ...milkfish.mouth, color: '#3F5A69' },
};

/** One thing to draw: a fill or a stroke, moved by `at`. */
export interface FishShape {
  d: string;
  at?: readonly [number, number];
  fill?: string | FishGradient;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

/** The still fish as a flat list, bottom first. */
export function fishShapes(a: FishArt): FishShape[] {
  const part = (p: FishPart): FishShape[] => [
    { d: p.d, fill: p.fill },
    ...(p.lines ? [{ d: p.lines, stroke: a.lineColor, strokeWidth: 3.2 }] : []),
  ];
  const { at: eye, r } = a.eye;
  const pupil = [eye[0] + 2.5, eye[1] + 1] as const;
  return [
    ...part(a.tail),
    ...a.fins.flatMap(part),
    { d: a.body, fill: a.bodyFill },
    { d: a.back, fill: a.backFill },
    ...(a.marks.opacity
      ? [a.marks.stroke
          ? { d: a.marks.d, stroke: a.marks.color, strokeWidth: a.marks.stroke, opacity: a.marks.opacity }
          : { d: a.marks.d, fill: a.marks.color, opacity: a.marks.opacity }]
      : []),
    ...(a.barbels ? [{ d: a.barbels.d, stroke: a.barbels.color, strokeWidth: a.barbels.width }] : []),
    { d: a.side.d, at: a.side.at, fill: a.side.fill },
    { d: a.side.lines, at: a.side.at, stroke: a.lineColor, strokeWidth: 3.2 },
    { d: circlePath(0, 0, r), at: eye, fill: '#FFFFFF' },
    { d: circlePath(0, 0, r * 0.61), at: pupil, fill: FISH_PUPIL },
    { d: circlePath(r * 0.22, -r * 0.24, r * 0.18), at: pupil, fill: '#FFFFFF' },
    { d: FISH_SMILE, at: a.mouth.at, stroke: a.mouth.color, strokeWidth: 3.6 },
  ];
}
export const FISH_PUPIL = '#16233B';
export const FISH_SMILE = 'M8 -1C4 6 -5 8 -13 3';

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
