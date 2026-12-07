/**
 * Colour tokens — Linaw design system §2.
 * Source of truth: docs/DESIGN_SYSTEM.md (Paper file "ISDA Design System").
 * Never use these hex values directly in components; go through useTheme().
 */

export type ColorScheme = 'light' | 'dark';

export interface ColorRoles {
  bg: string;
  surface: string;
  /** Fill of the selected segment on the surface track. */
  raised: string;
  ink: string;
  slate: string;
  hairline: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  warningBg: string;
  warningFg: string;
  errorBg: string;
  errorFg: string;
  destructive: string;
  /** Press highlight for rows (background, never scale). */
  pressed: string;
}

export const lightColors: ColorRoles = {
  bg: '#FFFFFF',
  surface: '#F5F5F7',
  raised: '#FFFFFF',
  ink: '#1D1D1F',
  slate: '#424245',
  hairline: '#D2D2D7',
  accent: '#005A9C',
  accentSoft: '#E8F1F9',
  onAccent: '#FFFFFF',
  warningBg: '#FFF4DC',
  warningFg: '#5C3D00',
  errorBg: '#FBEDE3',
  errorFg: '#8A3B00',
  destructive: '#B3261E',
  pressed: '#F5F5F7',
};

export const darkColors: ColorRoles = {
  bg: '#000000',
  surface: '#1C1C1E',
  raised: '#3A3A3C',
  ink: '#F5F5F7',
  slate: '#C7C7CC',
  hairline: '#38383A',
  accent: '#4DA3E8',
  accentSoft: '#0E2A40',
  onAccent: '#000000',
  warningBg: '#3A2A00',
  warningFg: '#FFD878',
  // PROVISIONAL: spec §11 item 3 — dark error/destructive "to add". Contrast-matched to light pairs.
  errorBg: '#3D1F0A',
  errorFg: '#FFB38A',
  destructive: '#FF6961',
  pressed: '#1C1C1E',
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
 * Data colours for the Welcome scale strip (01 — Welcome); never on chrome.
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
} as const;

/**
 * Materials (§4). Blur is not installed yet, so these are used as solid-ish
 * fallbacks by <Material>. Dark-theme bar/float values are PROVISIONAL.
 */
export const materials = {
  light: {
    bar: 'rgba(255,255,255,0.78)',
    float: 'rgba(255,255,255,0.84)',
    dark: 'rgba(0,0,0,0.42)',
  },
  dark: {
    bar: 'rgba(28,28,30,0.78)',
    float: 'rgba(28,28,30,0.84)',
    dark: 'rgba(0,0,0,0.42)',
  },
  /** Reduce Transparency fallback for the dark material. */
  darkSolid: 'rgba(0,0,0,0.82)',
} as const;

export const colorsFor = (scheme: ColorScheme): ColorRoles =>
  scheme === 'dark' ? darkColors : lightColors;
