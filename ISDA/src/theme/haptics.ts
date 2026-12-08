/**
 * Haptics — Linaw design system §9.
 *
 * NO-OP until a haptics library is installed (bare RN; expo-haptics is not
 * available). Components already call these at the right moments, so wiring
 * a library here (e.g. react-native-haptic-feedback) turns them all on.
 * Haptics never carry meaning alone. Never fire on scroll, typing or loops.
 */

let enabled = true;

/** Settings → Haptics toggle. */
export function setHapticsEnabled(value: boolean) {
  enabled = value;
}

type Impl = (event: HapticEvent) => void;
export type HapticEvent = 'selection' | 'light' | 'success' | 'warning' | 'error';

let impl: Impl = () => {};

/** Install a platform implementation once a haptics library is added. */
export function setHapticsImpl(next: Impl) {
  impl = next;
}

const fire = (event: HapticEvent) => {
  if (enabled) impl(event);
};

export const haptics = {
  /** Stepper step; segment or pill selected. */
  selection: () => fire('selection'),
  /** Capture pressed in the tab bar; GPS reaches ≤ 20 m (once per assessment). */
  light: () => fire('light'),
  /** Survey saved: the flow reaches its results. */
  success: () => fire('success'),
  /** Photo rejected (glare, dark, GPS or decode). */
  warning: () => fire('warning'),
  /** Save failed. */
  error: () => fire('error'),
};
