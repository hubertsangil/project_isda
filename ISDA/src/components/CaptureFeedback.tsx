/**
 * Capture feedback (DESIGN_SYSTEM v1.0 §9, the rare "delight" tier): what a
 * successful photo looks like, on Reanimated layout animations.
 *
 * - `ShutterFlash`: a white flash over the viewfinder as the shutter fires.
 * - `CapturedPhoto`: on review, the photo lands (springs up from 94%) and a
 *   lime "Photo captured" badge pops onto it. The words carry the state; the
 *   motion and the success haptic only confirm it.
 *
 * Under Reduce Motion the photo and badge fade in without scaling; the flash
 * stays (it's only opacity) but softer.
 */

import React, { useEffect } from 'react';
import { Image, StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type EntryExitAnimationFunction,
} from 'react-native-reanimated';
import { createStyles, elevation, fixedColors, motion, radius, shape, space, useTheme } from '../theme';
import { EASE_OUT } from './PressableScale';
import { Icon } from './Icon';
import { Text } from './Text';

/** Fade in while springing up from `from` scale, after `delay` ms. */
function landIn(delay: number, from: number): EntryExitAnimationFunction {
  return () => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ scale: from }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, { duration: motion.capture.fade })),
        transform: [{ scale: withDelay(delay, withSpring(1, motion.capture.land)) }],
      },
    };
  };
}

const PHOTO_IN = landIn(0, motion.capture.photoFrom);
const BADGE_IN = landIn(motion.capture.badgeDelay, motion.capture.badgeFrom);
const PHOTO_IN_REDUCED = FadeIn.duration(motion.capture.fade);
const BADGE_IN_REDUCED = FadeIn.duration(motion.capture.fade).delay(motion.capture.badgeDelay);

/** White flash over the viewfinder. Bump `trigger` at each shutter press. */
export function ShutterFlash({ trigger }: { trigger: number }) {
  const { reduceMotion } = useTheme();
  const o = useSharedValue(0);
  useEffect(() => {
    if (trigger === 0) return;
    const peak = reduceMotion ? motion.capture.flashPeak / 2 : motion.capture.flashPeak;
    o.set(
      withSequence(
        withTiming(peak, { duration: motion.capture.flashIn }),
        withTiming(0, { duration: motion.capture.flashOut, easing: EASE_OUT }),
      ),
    );
  }, [trigger, reduceMotion, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.get() }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, flash.white, style]} />;
}

const flash = StyleSheet.create({ white: { backgroundColor: fixedColors.white } });

/** The photo on review: it lands, then the "Photo captured" badge pops onto its corner. */
export function CapturedPhoto({
  uri,
  style,
  accessibilityLabel,
}: {
  uri: string;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel: string;
}) {
  const s = useStyles();
  const { reduceMotion } = useTheme();
  return (
    <Animated.View entering={reduceMotion ? PHOTO_IN_REDUCED : PHOTO_IN}>
      <Image source={{ uri }} style={style} resizeMode="cover" accessibilityLabel={accessibilityLabel} />
      <View style={s.badgeSlot} pointerEvents="none">
        <Animated.View
          entering={reduceMotion ? BADGE_IN_REDUCED : BADGE_IN}
          style={[s.badge, elevation.floatControl]}
          accessibilityRole="text"
          accessibilityLiveRegion="polite"
          accessibilityLabel="Photo captured"
        >
          <Icon name="check" size={18} color="onSignal" strokeWidth={2.6} />
          <Text variant="subhead" weight="600" color="onSignal">
            Photo captured
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const useStyles = createStyles(t => ({
  badgeSlot: { position: 'absolute', top: space[12], left: space[12] },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingVertical: space[8],
    paddingHorizontal: space[12],
    borderRadius: radius.full,
    backgroundColor: t.colors.signal,
    ...shape.continuous,
  },
}));
