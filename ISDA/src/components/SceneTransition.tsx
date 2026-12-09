/**
 * SceneTransition — enter and exit motion when one route swaps what it shows
 * (DESIGN_SYSTEM v1.0 §9): the assessment's phases, and signing in or out.
 *
 * Reanimated layout animations on the UI thread. When `sceneKey` changes, the
 * new scene fades in rising `motion.scene.rise` over `motion.scene.duration`;
 * the old one fades out faster (`motion.scene.exit`) from a native snapshot,
 * so React has already unmounted it. Under Reduce Motion both are plain fades.
 * The first scene appears without motion.
 *
 * `exit={false}` drops the old scene at once: use it for a scene whose native
 * views must go immediately (the camera), or for whole navigators.
 */

import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { createStyles, motion, useTheme } from '../theme';
import { EASE_OUT } from './PressableScale';

const SCENE_IN = FadeInDown.duration(motion.scene.duration)
  .easing(EASE_OUT)
  .withInitialValues({ opacity: 0, transform: [{ translateY: motion.scene.rise }] });
const SCENE_IN_REDUCED = FadeIn.duration(motion.scene.duration).easing(EASE_OUT);
const SCENE_OUT = FadeOut.duration(motion.scene.exit).easing(EASE_OUT);

export function SceneTransition({
  sceneKey,
  children,
  exit = true,
}: {
  sceneKey: string;
  children: React.ReactNode;
  exit?: boolean;
}) {
  const s = useStyles();
  const { reduceMotion } = useTheme();
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  return (
    <View style={s.stage}>
      <Animated.View
        key={sceneKey}
        entering={mounted.current ? (reduceMotion ? SCENE_IN_REDUCED : SCENE_IN) : undefined}
        exiting={exit ? SCENE_OUT : undefined}
        style={[StyleSheet.absoluteFill, s.stage]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const useStyles = createStyles(t => ({
  stage: { flex: 1, backgroundColor: t.colors.bg },
}));
