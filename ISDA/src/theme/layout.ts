/**
 * Space, touch, shape and elevation — Linaw design system §4.
 */
import { StyleSheet, type ViewStyle } from 'react-native';

/** 4-pt base scale. Use `gap`, not margin stacks. */
export const space = {
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  24: 24,
  32: 32,
  48: 48,
  64: 64,
  /** Screen side gutter. */
  gutter: 20,
} as const;

/**
 * Named internal insets taken from the HTML screens. Only use these by name —
 * never as fresh literals.
 */
export const inset = {
  /** Gap between paired buttons, banner icon/text, score bar/score lane. */
  tight: 10,
  /** Compact species row vertical padding; GPS chip horizontal padding. */
  rowCompact: 14,
  /** Card horizontal padding; button horizontal padding. */
  card: 18,
  /** Card vertical padding when rows bring their own. */
  cardList: 6,
  /** Badge / chip internal gap. */
  chipGap: 6,
  /** Chip horizontal padding (Assumed, RecordBadge). */
  chip: 10,
} as const;

export const touch = {
  /** Nothing interactive below this. */
  min: 44,
  /** Primary actions, stepper buttons. */
  primary: 56,
  /** Segments inside the segmented control. */
  segment: 48,
  /** Non-interactive chip / badge height. */
  chip: 32,
} as const;

export const radius = {
  chip: 8,
  /** Actions and fields. */
  control: 14,
  /** Concentric: control (14) − inset (4). */
  segment: 10,
  card: 22,
  full: 999,
} as const;

/** Continuous corners everywhere (iOS; ignored on Android). */
export const shape = {
  continuous: { borderCurve: 'continuous' } as ViewStyle,
} as const;

export const hairline = StyleSheet.hairlineWidth;
/** Outlined chip / field / pill border. */
export const outline = 1.5;

/** One level in-page. Cards never take a shadow. */
export const elevation = {
  segment: { boxShadow: '0 1px 3px rgba(0,0,0,0.12)' } as ViewStyle,
  floatControl: { boxShadow: '0 2px 10px rgba(0,0,0,0.14)' } as ViewStyle,
  sheet: { boxShadow: '0 -6px 24px rgba(0,0,0,0.12)' } as ViewStyle,
} as const;

/** Species row lanes (fixed widths so columns align across rows). */
export const lanes = {
  rank: 12,
  glyph: 28,
  score: 36,
  unit: 40,
} as const;

/** Camera chrome geometry (docs/screens/index.html, 03 — Camera). */
export const camera = {
  /** Square framing reticle. */
  reticle: 290,
  /** Corner bracket arm length and stroke; bracket corner uses radius.control. */
  bracket: 44,
  bracketStroke: 3,
  /** Shutter ring and inner disc. */
  shutter: 80,
  shutterRing: 4,
  shutterInner: 62,
} as const;
