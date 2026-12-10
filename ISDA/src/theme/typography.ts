/**
 * Type ramp — Linaw design system §3.
 * Linaw Rounded: Google Sans Flex with rounded stroke ends, bundled in 400, 400
 * italic, 500, 600 and 700 (docs/brand/fonts). Another weight or italic needs a new cut.
 * letterSpacing is in points: em × size.
 */
import type { TextStyle } from 'react-native';

/** The iOS family name, and the name MainApplication.kt registers on Android. */
export const fontFamily = 'Linaw Rounded';

/** React Navigation's fonts: native header titles, back buttons and the iOS tab bar. */
export const navigationFonts = {
  regular: { fontFamily, fontWeight: '400' },
  medium: { fontFamily, fontWeight: '500' },
  bold: { fontFamily, fontWeight: '600' },
  heavy: { fontFamily, fontWeight: '700' },
} as const;

const track = (em: number, size: number) => Math.round(em * size * 100) / 100;

const style = (
  fontSize: number,
  lineHeight: number,
  fontWeight: TextStyle['fontWeight'],
  trackingEm = 0,
  extra: TextStyle = {},
): TextStyle => ({
  fontFamily,
  fontSize,
  lineHeight,
  fontWeight,
  letterSpacing: track(trackingEm, fontSize),
  ...extra,
});

export const typography = {
  /**
   * Hero headline: Home and onboarding only, one per screen (v1.0). Capped at
   * 150% font scale (DISPLAY_FONT_SCALE) so it never pushes the action off screen.
   */
  display: style(40, 44, '700', -0.03),
  largeTitle: style(34, 40, '700', -0.022),
  title1: style(28, 34, '700', -0.02),
  title2: style(22, 28, '600', -0.017),
  title3: style(20, 28, '600', -0.014),
  headline: style(18, 24, '600'),
  body: style(18, 26, '400'),
  callout: style(16, 22, '400'),
  subhead: style(15, 20, '500'),
  /** Small print only — used in the HTML screens, not yet in the spec ramp table. */
  footnote: style(14, 20, '400'),
  caption: style(13, 18, '700', 0.06, { textTransform: 'uppercase' }),
  /**
   * Plain (not caps) 13 pt labels drawn in docs/screens/index.html: tab bar
   * labels (500, 600 when active) and the water-colour scale ends. Not in the
   * spec ramp table yet (DESIGN_SYSTEM §11).
   */
  label: style(13, 18, '500'),
} as const satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof typography;

export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] };

/** Dynamic Type / font scale ceiling (WCAG 1.4.4: 200%). */
export const MAX_FONT_SCALE = 2;
/** The display variant stops growing at 150%; the body copy under it still scales to 200%. */
export const DISPLAY_FONT_SCALE = 1.5;
