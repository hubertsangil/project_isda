/**
 * Press feedback on the UI thread (DESIGN_SYSTEM v1.0 §9, Reanimated 4).
 *
 * Press-in scales down in `motion.press.in` ms with a strong ease-out, so the
 * feedback lands with the finger; release springs back with a little overshoot
 * (`motion.press.release`), so the control pops. Under Reduce Motion it dims
 * instead of scaling. Nothing here re-renders React per frame.
 */

import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { motion, useTheme } from '../theme';

/** Strong ease-out for UI (Reanimated's own easing, so it runs as a worklet). */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** Shared press motion: spread `onPressIn`/`onPressOut` on a Pressable and `style` on the view that moves. */
export function usePressScale(scaleTo: number = motion.press.scale) {
  const { reduceMotion } = useTheme();
  const p = useSharedValue(0);
  const style = useAnimatedStyle(() =>
    reduceMotion
      ? { opacity: 1 - (1 - motion.press.reducedOpacity) * Math.max(0, p.get()) }
      : { transform: [{ scale: 1 + (scaleTo - 1) * p.get() }] },
  );
  return {
    style,
    onPressIn: () => p.set(withTiming(1, { duration: motion.press.in, easing: EASE_OUT })),
    onPressOut: () =>
      p.set(
        reduceMotion
          ? withTiming(0, { duration: motion.press.duration, easing: EASE_OUT })
          : withSpring(0, motion.press.release),
      ),
  };
}

export interface PressableScaleProps extends PressableProps {
  /** Scale while held: 0.97 buttons, 0.94 icon buttons, 0.98 large cards. */
  scaleTo?: number;
  /** Style for the moving wrapper (layout: flex, alignSelf, margins). */
  outerStyle?: StyleProp<ViewStyle>;
}

/** A Pressable whose whole visual scales on press. */
export function PressableScale({ scaleTo, outerStyle, onPressIn, onPressOut, disabled, ...rest }: PressableScaleProps) {
  const press = usePressScale(scaleTo);
  return (
    <Animated.View style={[outerStyle, press.style]}>
      <Pressable
        disabled={disabled}
        pressRetentionOffset={16}
        onPressIn={e => {
          press.onPressIn();
          onPressIn?.(e);
        }}
        onPressOut={e => {
          press.onPressOut();
          onPressOut?.(e);
        }}
        {...rest}
      />
    </Animated.View>
  );
}
