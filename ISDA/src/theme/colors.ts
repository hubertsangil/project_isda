/**
 * Colour tokens — Linaw design system v1.0 §2 ("Lagoon + lime").
 * Source of truth: docs/DESIGN_SYSTEM.md. Never use these hex values directly
 * in components; go through useTheme().
 *
 * Roles, each with one job:
 *   ground  bg (warm paper) · card (raised white) · surface (sunken fills)
 *   text    ink · slate (never lighter than slate)
 *   action  primary (ink fill, the one primary button) · accent (Lagoon: links,
 *           plain buttons, selection, focus)
 *   signal  lime: the capture action, the active tab, progress. Never text on
 *           a light ground; it sits on ink, brand or the camera only.
 *   brand   Lagoon surface for the capture hero; white text on it.
 */

export type ColorScheme = 'light' | 'dark';

export interface ColorRoles {
  /** Page ground (warm paper). */
  bg: string;
  /** Raised surface: cards, list groups, fields, sheets. */
  card: string;
  /** Sunken fill: chips, tracks, secondary buttons, skeletons, icon wells. */
  surface: string;
  /** Fill of the selected segment on the surface track. */
  raised: string;
  ink: string;
  slate: string;
  hairline: string;
  /** Lagoon: interactive text, selection, focus. */
  accent: string;
  accentSoft: string;
  onAccent: string;
  /** Primary button fill (ink in light, near-white in dark). */
  primary: string;
  onPrimary: string;
  /** Lime: capture, active tab, progress. Never text on a light ground. */
  signal: string;
  onSignal: string;
  /** Lagoon surface for the capture hero and onboarding art. */
  brand: string;
  onBrand: string;
  /** Secondary text on the brand surface. */
  onBrandSecondary: string;
  warningBg: string;
  warningFg: string;
  errorBg: string;
  errorFg: string;
  destructive: string;
  /** Press highlight for rows (background, never scale). */
  pressed: string;
  /** Floating nav bar (Android, iOS before 26): the iOS 26 tab bar's layout on a solid surface, no glass. */
  navBar: string;
  /** Unselected tab icon and label. The selected tab is `accent`. */
  navInactive: string;
  /** The selection lozenge behind the selected tab's icon and label. */
  navIndicator: string;
  /** Hairline around the bar, so it holds its edge on the paper and over the map. */
  navEdge: string;
}

export const lightColors: ColorRoles = {
  bg: '#F4F3EE',
  card: '#FFFFFF',
  surface: '#EBEAE3',
  raised: '#FFFFFF',
  ink: '#0F1E1C',
  slate: '#45514F',
  hairline: '#DDDCD4',
  // A shade deeper than the brand Lagoon (#005A9C): on the warm paper ground
  // the brand hue is 6.4:1, and interactive text keeps the 7:1 bar (7.1:1 here).
  accent: '#00548F',
  accentSoft: '#E3EEF7',
  onAccent: '#FFFFFF',
  primary: '#0F1E1C',
  onPrimary: '#FFFFFF',
  signal: '#CBEA5B',
  onSignal: '#0F1E1C',
  brand: '#005A9C',
  onBrand: '#FFFFFF',
  onBrandSecondary: '#D3E5F4',
  warningBg: '#FFF1D2',
  warningFg: '#5C3D00',
  errorBg: '#FBE9DD',
  errorFg: '#8A3B00',
  destructive: '#B3261E',
  pressed: '#ECEBE4',
  navBar: '#FFFFFF',
  navInactive: '#0F1E1C',
  navIndicator: '#F4F3EE', // paper: Lagoon on it 7.1:1
  navEdge: '#DDDCD4',
};

export const darkColors: ColorRoles = {
  bg: '#0A1312',
  card: '#152120',
  surface: '#1E2C2A',
  raised: '#2B3B39',
  ink: '#EEF3F0',
  slate: '#B4C2BE',
  hairline: '#273634',
  accent: '#5AAEEA',
  accentSoft: '#102A3C',
  onAccent: '#04121F',
  primary: '#EEF3F0',
  onPrimary: '#0A1312',
  signal: '#CBEA5B',
  onSignal: '#0F1E1C',
  brand: '#0B4E84',
  onBrand: '#FFFFFF',
  onBrandSecondary: '#CFE2F2',
  warningBg: '#3A2A00',
  warningFg: '#FFD878',
  errorBg: '#3D1F0A',
  errorFg: '#FFB38A',
  destructive: '#FF6961',
  pressed: '#1E2C2A',
  navBar: '#1A2827',
  navInactive: '#EEF3F0',
  navIndicator: '#0F1A19', // sunk below the bar: Lagoon on it 7.3:1
  navEdge: '#2E403E',
};

/** Suitability classes — data colours (Okabe-Ito). Same in both themes. Never on chrome. */
export const suitabilityColors = {
  highly: '#009E73',
  moderately: '#0072B2',
  marginally: '#E69F00',
  unsuitable: '#D55E00',
} as const;

/**
 * Forel-Ule water colour scale, FU 1 (clear blue) → FU 21 (muddy brown).
 * Data colours (water appearance swatches); never on chrome.
 */
export const forelUleScale = [
  '#2158BC', '#316DC5', '#327CBB', '#4B80A0', '#568F96', '#6D9298', '#698C86',
  '#759E72', '#7BA654', '#7DAE38', '#94B660', '#9DB55A', '#A5B249', '#A8A53E',
  '#AE9B3B', '#B48F3A', '#B88338', '#A9773A', '#A16C3A', '#96603A', '#8C5434',
] as const;

/** Fixed colours that don't flip with the theme. */
export const fixedColors = {
  white: '#FFFFFF',
  black: '#000000',
  /** Secondary text on the dark (camera) material — not slate. */
  materialDarkSecondary: '#E5E5EA',
  /** Progress track on the dark material. */
  materialDarkTrack: 'rgba(255,255,255,0.30)',
  /** Water and wave tones inside brand illustrations (hero card, onboarding). */
  waterDeep: '#0A4A80',
  waterMid: '#1E73B5',
  waterLight: '#5FA3DA',
  waterFoam: '#A9CDEB',
  /** Ink that doesn't flip with the theme: device frames inside illustrations. */
  ink: '#0F1E1C',
  /** Sun and sand inside illustrations. */
  sun: '#F6C445',
  sand: '#E9D9B4',
  reed: '#5E8B4A',
  /** Scrim under text laid over a photo. */
  photoScrim: 'rgba(10,19,18,0.55)',
  /** On the brand surface: raised panels and round buttons (white, 14%). */
  brandRaised: 'rgba(255,255,255,0.14)',
  /** On the brand surface: the unfilled part of the onboarding progress. */
  brandTrack: 'rgba(255,255,255,0.30)',
  /**
   * The app icon's Lagoon field, the same in light and dark: the launch
   * screen (native and its animated hand-off) matches the icon it opens from.
   */
  brandField: '#005A9C',
} as const;

/**
 * Materials (§4). `bar` and `float` back the bottom action bars and map chrome;
 * `dark` is the camera material. Blur isn't installed on Android, so these are
 * near-solid there; iOS's tab bar is the system's own Liquid Glass.
 */
export const materials = {
  light: {
    bar: 'rgba(244,243,238,0.94)',
    float: 'rgba(255,255,255,0.94)',
    dark: 'rgba(0,0,0,0.42)',
  },
  dark: {
    bar: 'rgba(10,19,18,0.94)',
    float: 'rgba(21,33,32,0.94)',
    dark: 'rgba(0,0,0,0.42)',
  },
  /** Reduce Transparency fallback for the dark material. */
  darkSolid: 'rgba(0,0,0,0.82)',
} as const;

export const colorsFor = (scheme: ColorScheme): ColorRoles =>
  scheme === 'dark' ? darkColors : lightColors;
