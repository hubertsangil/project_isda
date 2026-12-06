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
