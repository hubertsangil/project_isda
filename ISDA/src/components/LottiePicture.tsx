/**
 * A looping Lottie drawn by Skia's own player (Skottie), so it needs no other
 * native library. The files in src/assets/lottie are smooth gradients;
 * the grain is laid over them here, once per frame, which is far cheaper than
 * noise images masked to every shape (DESIGN_SYSTEM §11).
 *
 * It plays only while its screen is the one in front: a tab or a screen left
 * underneath holds its frame instead of redrawing unseen. Under Reduce Motion,
 * or without `playing`, it holds `stillFrame`.
 */
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, Group, Skia, Skottie } from '@shopify/react-native-skia';
import { NavigationContext } from '@react-navigation/native';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { lotties, type LottieName } from '../assets/lottie';
import { useTheme } from '../theme';
import { Grain } from './Grain';

/** A stall (the app coming back, a slow frame) moves the loop on by at most this many ms. */
const MAX_STEP = 64;

/** True while the screen this is on is in front; always true outside a navigator. */
function useScreenInFront(): boolean {
  const navigation = useContext(NavigationContext);
  const [inFront, setInFront] = useState(() => navigation?.isFocused() ?? true);
  useEffect(() => {
    if (!navigation) return;
    setInFront(navigation.isFocused());
    const offFocus = navigation.addListener('focus', () => setInFront(true));
    const offBlur = navigation.addListener('blur', () => setInFront(false));
    return () => {
      offFocus();
      offBlur();
    };
  }, [navigation]);
  return inFront;
}

interface Props {
  name: LottieName;
  /** Size of the canvas; whatever the placed picture draws outside it is cut off. */
  width: number;
  height: number;
  /** How the file's own units map onto the canvas. */
  scale: number;
  x?: number;
  y?: number;
  playing?: boolean;
  stillFrame?: number;
  style?: StyleProp<ViewStyle>;
}

export function LottiePicture({ name, width, height, scale, x = 0, y = 0, playing = true, stillFrame = 0, style }: Props) {
  const { reduceMotion } = useTheme();
  const inFront = useScreenInFront();
  const moves = playing && !reduceMotion;
  const runs = moves && inFront;
  // One player each: it keeps the frame it was last moved to, so two pictures can't share it.
  const source = lotties[name]();
  const animation = useMemo(() => Skia.Skottie.Make(JSON.stringify(source)), [source]);
  const { fr, op } = source;
  const position = useSharedValue(stillFrame);
  // Whole frames only: the canvas redraws at the file's 30 fps, not the screen's 60 or 120.
  const frame = useSharedValue(stillFrame);

  const clock = useFrameCallback(({ timeSincePreviousFrame }) => {
    'worklet';
    const ms = Math.min(timeSincePreviousFrame ?? 0, MAX_STEP);
    position.set((position.get() + (ms * fr) / 1000) % op);
    frame.set(Math.floor(position.get()));
  }, false);

  useEffect(() => {
    clock.setActive(runs);
  }, [clock, runs]);

  useEffect(() => {
    if (moves) return;
    position.set(stillFrame);
    frame.set(stillFrame);
  }, [moves, position, frame, stillFrame]);

  return (
    <Canvas style={[{ width, height }, style]}>
      <Group transform={[{ translateX: x }, { translateY: y }, { scale }]}>
        <Skottie animation={animation} frame={frame} />
      </Group>
      <Grain />
    </Canvas>
  );
}
