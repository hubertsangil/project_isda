import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

function useA11yFlag(
  read: () => Promise<boolean>,
  event: 'reduceMotionChanged' | 'reduceTransparencyChanged',
): boolean {
  const [value, setValue] = useState(false);
  useEffect(() => {
    let alive = true;
    read()
      .then(v => alive && setValue(v))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(event, (...args: unknown[]) => setValue(args[0] === true));
    return () => {
      alive = false;
      sub.remove();
    };
  }, [read, event]);
  return value;
}

const readReduceMotion = () => AccessibilityInfo.isReduceMotionEnabled();
const readReduceTransparency = () =>
  Platform.OS === 'ios' ? AccessibilityInfo.isReduceTransparencyEnabled() : Promise.resolve(false);

/** Reduce Motion: spatial motion becomes crossfades. */
export const useReduceMotionFlag = () => useA11yFlag(readReduceMotion, 'reduceMotionChanged');
/** Reduce Transparency: materials become solid (iOS). */
export const useReduceTransparencyFlag = () =>
  useA11yFlag(readReduceTransparency, 'reduceTransparencyChanged');

/**
 * Speaks a status message when it appears or changes. Android reads live
 * regions (`accessibilityLiveRegion`) on its own; iOS VoiceOver doesn't, so an
 * error banner or a permission notice would otherwise go unheard until the
 * person happened to swipe onto it.
 */
export function useAnnouncement(message: string | null | undefined): void {
  useEffect(() => {
    if (!message || Platform.OS !== 'ios') return;
    AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}
