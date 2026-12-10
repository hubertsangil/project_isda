import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, useWindowDimensions, type AccessibilityActionEvent, type ViewProps } from 'react-native';
import { MAX_FONT_SCALE } from './typography';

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

/**
 * A screen reader's double tap, for a view that isn't a Pressable (the sheet's
 * grabber). `onAccessibilityTap` exists only on iOS; TalkBack sends the
 * standard `activate` action instead.
 */
export function screenReaderTap(onTap: (() => void) | undefined): ViewProps {
  if (!onTap) return {};
  if (Platform.OS === 'ios') return { onAccessibilityTap: onTap };
  return {
    accessibilityActions: [{ name: 'activate' }],
    onAccessibilityAction: (e: AccessibilityActionEvent) => {
      if (e.nativeEvent.actionName === 'activate') onTap();
    },
  };
}

/** From this text size up, rows that hold two things side by side stack them. */
const LARGE_TEXT = 1.3;

/**
 * The text size in use, 1 to MAX_FONT_SCALE: multiply a fixed text lane by
 * `scale` so its words still fit. `large` means side-by-side content stacks.
 */
export function useTextScale(): { scale: number; large: boolean } {
  const { fontScale } = useWindowDimensions();
  const scale = Math.min(Math.max(fontScale || 1, 1), MAX_FONT_SCALE);
  return { scale, large: scale >= LARGE_TEXT };
}
