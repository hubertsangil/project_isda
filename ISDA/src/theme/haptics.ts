/**
 * Haptics — Linaw design system §10.
 *
 * Components call these at the right moments. index.js installs the native
 * implementation (nativeHaptics.ts, react-native-haptic-feedback); until then,
 * and in tests, the calls are no-ops.
 * Haptics never carry meaning alone. Never fire on scroll, typing or loops.
 */

let enabled = true;

/** Settings → Haptics toggle. */
export function setHapticsEnabled(value: boolean) {
  enabled = value;
}

type Impl = (event: HapticEvent) => void;
export type HapticEvent =
  | 'selection'
  | 'light'
  | 'success'
  | 'warning'
  | 'error';

let impl: Impl = () => {};

/** Install the platform implementation (nativeHaptics.ts) or a test spy. */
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
