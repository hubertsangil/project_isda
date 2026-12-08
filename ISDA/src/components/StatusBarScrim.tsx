import React from 'react';
import { Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createStyles } from '../theme';

interface Props {
  /**
   * 0 → 1 as content arrives under the status bar. Leave it out to show the
   * scrim all the time (screens on the paper ground); pass a scroll-driven
   * value where the screen starts on a tinted hero.
   */
  visible?: Animated.AnimatedInterpolation<number>;
}

/**
 * Paper ground behind the status bar (DESIGN_SYSTEM v1.0 §6 Navigation).
 * Screens without a navigation bar draw edge to edge, so a scrolled row would
 * otherwise run under the clock and battery (C1: the status bar stays
 * legible). Render it last, over the scroll view. It never takes touches.
 */
export function StatusBarScrim({ visible }: Props) {
  const s = useStyles();
  const { top } = useSafeAreaInsets();
  if (top === 0) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[s.scrim, { height: top }, visible ? { opacity: visible } : null]}
    />
  );
}

const useStyles = createStyles(t => ({
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: t.colors.bg },
}));
