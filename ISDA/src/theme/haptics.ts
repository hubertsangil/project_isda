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
  | 'tap'
  | 'navigate'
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
  /** Any press: buttons, icon buttons, rows, cards, links, map markers. */
  tap: () => fire('tap'),
  /** Tab switched, or Capture pressed in the tab bar. */
  navigate: () => fire('navigate'),
  /** Stepper step (it can repeat while held, so it stays a light tick). */
  selection: () => fire('selection'),
  /** GPS reaches ≤ 20 m (once per assessment). */
  light: () => fire('light'),
  /** Survey saved: the flow reaches its results. */
  success: () => fire('success'),
  /** Photo rejected (glare, dark, GPS or decode). */
  warning: () => fire('warning'),
  /** Save failed. */
  error: () => fire('error'),
};

/**
 * Wraps a press handler so it taps first. Fires on press (release), not press
 * in, so starting a scroll on a row stays silent. Undefined stays undefined,
 * so a control without a handler stays disabled.
 */
export function withTap<A extends unknown[]>(fn: (...args: A) => void): (...args: A) => void;
export function withTap<A extends unknown[]>(fn: ((...args: A) => void) | undefined): ((...args: A) => void) | undefined;
export function withTap<A extends unknown[]>(fn: ((...args: A) => void) | undefined) {
  if (!fn) return undefined;
  return (...args: A) => {
    haptics.tap();
    fn(...args);
  };
}
