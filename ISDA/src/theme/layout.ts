/**
 * Space, touch, shape and elevation — Linaw design system v1.0 §4.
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
 * Named internal insets. Only use these by name — never as fresh literals.
 */
export const inset = {
  /** Gap between paired buttons, banner icon/text, score bar/score lane. */
  tight: 10,
  /** Compact species row vertical padding; GPS chip horizontal padding. */
  rowCompact: 14,
  /** Card inner padding; button horizontal padding. */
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
  /** Segments inside the segmented control; filter chips. */
  segment: 48,
  /** Non-interactive chip / badge height. */
  chip: 32,
} as const;

/**
 * Shape lock (v1.0): label chip 8 · thumbnail and segment 12 · control 16 ·
 * card 24 · hero 32 · full (buttons, chips, badges, bars, the nav bar).
 * Nested corners are concentric: inner = outer − inset.
 */
export const radius = {
  /** Outlined data labels (Assumed). Reads as a label, not a button. */
  chip: 8,
  /** Thumbnails, swatches, icon wells. */
  thumb: 12,
  /** Fields, steppers, the segmented track. */
  control: 16,
  /** Concentric: control (16) − inset (4). */
  segment: 12,
  card: 24,
  /** Capture hero, species tiles, sheets, photo heroes. */
  hero: 32,
  full: 999,
} as const;

/** Continuous corners everywhere (iOS; ignored on Android). */
export const shape = {
  continuous: { borderCurve: 'continuous' } as ViewStyle,
} as const;

export const hairline = StyleSheet.hairlineWidth;
/** Outlined chip / field / pill border. */
export const outline = 1.5;

/**
 * Elevation. Cards lift off the paper ground with one soft shadow (light mode
 * only; in dark mode the card is lighter than the ground). Floating chrome goes
 * deeper. Bigger surface, deeper shadow.
 */
export const elevation = {
  card: { boxShadow: '0 1px 2px rgba(15,30,28,0.06), 0 6px 20px rgba(15,30,28,0.05)' } as ViewStyle,
  segment: { boxShadow: '0 1px 3px rgba(15,30,28,0.14)' } as ViewStyle,
  floatControl: { boxShadow: '0 2px 10px rgba(15,30,28,0.16)' } as ViewStyle,
  /** Floating nav bar and the capture button. */
  float: { boxShadow: '0 10px 28px rgba(15,30,28,0.24), 0 2px 6px rgba(15,30,28,0.12)' } as ViewStyle,
  sheet: { boxShadow: '0 -6px 24px rgba(15,30,28,0.12)' } as ViewStyle,
  none: {} as ViewStyle,
} as const;

/** Species row lanes (fixed widths so columns align across rows). */
export const lanes = {
  rank: 12,
  glyph: 28,
  score: 36,
  unit: 40,
  /** Fish illustration thumbnail in result rows. */
  fish: 56,
} as const;

/** Floating nav bar geometry (Android custom bar; iOS uses the system tab bar). */
export const nav = {
  height: 68,
  /** The lime capture button inside the bar. */
  capture: 58,
  /** Side margin from the screen edge. */
  side: 16,
  /** Gap between the bar and the bottom safe area. */
  lift: 8,
  /** Active tab indicator pill behind the icon. */
  indicatorWidth: 52,
  indicatorHeight: 30,
} as const;

/** Camera chrome geometry (03 — Camera). */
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
