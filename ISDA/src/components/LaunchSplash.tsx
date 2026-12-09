/**
 * The launch hand-off (DESIGN_SYSTEM §14, §9). The native launch screen shows
 * the Linaw mark, still, on the icon's Lagoon field; this overlay starts as
 * that exact picture, so nothing jumps when React Native takes over, and then
 * brings it to life while the app gets ready: the wave in the lens rolls and
 * bobs, the fish glides, and "Linaw" rises in under the mark. Once the app is
 * ready (and at least one roll has played) the mark swells and the overlay
 * fades, revealing the app.
 *
 * Under Reduce Motion the mark holds still, the wordmark fades in, and the
 * overlay only fades out.
 */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { fixedColors, launch, motion, useTheme } from '../theme';
import { EYE, FISH, MARK, WAVE_PERIOD, WAVE_STROKE, WORDMARK, WORDMARK_BOX, wavePath } from './brandMark';

const SINE = Easing.inOut(Easing.sin);
const ROLLING_WAVE = wavePath(1);
const t = motion.launch;

interface Props {
  /** The app has what it needs to show its first screen. */
  ready: boolean;
  /** The overlay has gone: unmount it. */
  onDone: () => void;
}

export function LaunchSplash({ ready, onDone }: Props) {
  const { reduceMotion } = useTheme();
  const { width, height } = useWindowDimensions();
  const roll = useSharedValue(0);
  const bob = useSharedValue(0);
  const glide = useSharedValue(0);
  const word = useSharedValue(0);
  const swell = useSharedValue(1);
  const shown = useSharedValue(1);
  const [leaving, setLeaving] = useState(false);
  const started = useRef(Date.now());

  useEffect(() => {
    if (reduceMotion) {
      word.set(withTiming(1, { duration: motion.crossfade.duration }));
      return;
    }
    roll.set(withRepeat(withTiming(1, { duration: t.wave, easing: Easing.linear }), -1, false));
    bob.set(withRepeat(withTiming(1, { duration: t.wave / 2, easing: SINE }), -1, true));
    glide.set(
      withSequence(
        withTiming(1, { duration: t.swim / 2, easing: SINE }),
        withRepeat(withTiming(-1, { duration: t.swim, easing: SINE }), -1, true),
      ),
    );
    word.set(withDelay(t.wordDelay, withTiming(1, { duration: t.word, easing: Easing.out(Easing.cubic) })));
    return () => {
      cancelAnimation(roll);
      cancelAnimation(bob);
      cancelAnimation(glide);
    };
  }, [reduceMotion, roll, bob, glide, word]);

  // Leave once ready and one roll has played, or at the latest after `max`.
  useEffect(() => {
    if (leaving) return;
    const elapsed = Date.now() - started.current;
    const wait = ready ? Math.max(t.min - elapsed, 0) : Math.max(t.max - elapsed, 0);
    const timer = setTimeout(() => setLeaving(true), wait);
    return () => clearTimeout(timer);
  }, [ready, leaving]);

  useEffect(() => {
    if (!leaving) return;
    if (!reduceMotion) swell.set(withTiming(t.exitScale, { duration: t.exit, easing: Easing.in(Easing.cubic) }));
    shown.set(withTiming(0, { duration: t.exit, easing: Easing.in(Easing.quad) }));
    const timer = setTimeout(onDone, t.exit);
    return () => clearTimeout(timer);
  }, [leaving, reduceMotion, swell, shown, onDone]);

  // The mark at its native size in the middle of the screen, in icon units.
  const cx = width / 2;
  const cy = height / 2;
  const unit = launch.mark / (MARK.r * 2);
  const markTransform = useDerivedValue(() => [
    { translateX: cx },
    { translateY: cy },
    { scale: unit * swell.get() },
    { translateX: -MARK.cx },
    { translateY: -MARK.cy },
  ]);
  const waveTransform = useDerivedValue(() => [
    { translateX: -roll.get() * WAVE_PERIOD },
    { translateY: (bob.get() - 0.5) * 2 * t.bob },
  ]);
  const fishTransform = useDerivedValue(() => [{ translateX: glide.get() * t.glide * 2 }]);

  // The wordmark under the mark, its cap height `launch.word`.
  const wordUnit = launch.word / WORDMARK_BOX.cap;
  const wordWidth = (WORDMARK_BOX.right - WORDMARK_BOX.left) * wordUnit;
  const baseline = cy + launch.mark / 2 + launch.gap + launch.word;
  const wordTransform = useDerivedValue(() => [
    { translateX: cx - wordWidth / 2 - WORDMARK_BOX.left * wordUnit },
    { translateY: baseline + (1 - word.get()) * t.rise },
    { scale: wordUnit },
  ]);
  const wordOpacity = useDerivedValue(() => word.get());

  const fade = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const disc = `M${MARK.cx - MARK.r} ${MARK.cy}a${MARK.r} ${MARK.r} 0 1 0 ${MARK.r * 2} 0a${MARK.r} ${MARK.r} 0 1 0 ${-MARK.r * 2} 0Z`;

  return (
    <Animated.View
      style={[styles.fill, fade]}
      pointerEvents={leaving ? 'none' : 'auto'}
      accessible
      accessibilityLabel="Opening Linaw"
      accessibilityViewIsModal
      testID="launch-splash"
    >
      <Canvas style={styles.fill}>
        <Group transform={markTransform}>
          <Circle cx={MARK.cx} cy={MARK.cy} r={MARK.r} color={fixedColors.white} />
          <Group clip={disc}>
            <Group transform={waveTransform}>
              <Path path={ROLLING_WAVE} style="stroke" strokeWidth={WAVE_STROKE} color={fixedColors.brandField} />
            </Group>
          </Group>
          <Group transform={fishTransform}>
            <Path path={FISH} color={fixedColors.brandField} />
            <Circle cx={EYE.cx} cy={EYE.cy} r={EYE.r} color={fixedColors.white} />
          </Group>
        </Group>
        <Group transform={wordTransform} opacity={wordOpacity}>
          <Path path={WORDMARK} color={fixedColors.white} />
        </Group>
      </Canvas>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: fixedColors.brandField },
});
