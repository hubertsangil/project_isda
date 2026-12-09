/**
 * A pin fanned out from a stack of surveys taken at the same spot (09 · Map).
 *
 * Its frame and tail are one shape (`PinShape`): the tail leaves from the
 * middle of the side facing the spot, never a corner, flares out of the frame
 * like an ordinary pin's tip and bends, thin, to a hub on the spot, where
 * every fanned pin's tail meets. The pin flies out from the spot along its stem on a spring, the stem
 * stretching behind it; folding runs the same way back, faster. Under Reduce
 * Motion it fades in and out in place.
 *
 * Lives inside a MapLibre `Marker` anchored at its view's centre with
 * `fanMarkerOffset(offset)`. The stem draws outside the pin's own box
 * (markers don't clip), so the marker's tap area stays the pin itself.
 */
import React, { useEffect } from 'react';
import { Canvas } from '@shopify/react-native-skia';
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { PinShape, usePinColor } from '../../components/pinParts';
import { pinBodyPath, pinTailPath } from '../../components/pinShape';
import { createStyles, motion, useTheme } from '../../theme';
import { BODY_CENTER, PIN_BOX, stemFrame } from './fanGeometry';

const EASE_IN = Easing.in(Easing.cubic);
const EASE_OUT = Easing.out(Easing.cubic);

interface Props {
  /** From the spot to the pin's body centre, in points. */
  offset: [number, number];
  /** Its place in the fan: each pin leaves a moment after the one before. */
  index: number;
  /** Fly back into the spot (the map folds the fan once this has run). */
  folding: boolean;
  selected: boolean;
  /** The PhotoPin, with `silhouette={false}`: this draws its frame and stem. */
  children: React.ReactNode;
}

export function FannedPin({ offset, index, folding, selected, children }: Props) {
  const s = useStyles();
  const { colors, reduceMotion } = useTheme();
  const color = usePinColor(selected);
  // How far out the pin is (0 at the spot, 1 on the ring) and how visible.
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  const shown = useSharedValue(0);

  useEffect(() => {
    if (folding) {
      if (!reduceMotion) progress.set(withTiming(0, { duration: motion.map.fold, easing: EASE_IN }));
      shown.set(withTiming(0, { duration: reduceMotion ? motion.crossfade.duration : motion.map.fold, easing: EASE_IN }));
      return;
    }
    if (reduceMotion) {
      progress.set(1);
      shown.set(withTiming(1, { duration: motion.crossfade.duration }));
      return;
    }
    const delay = index * motion.map.fanStagger;
    progress.set(withDelay(delay, withSpring(1, motion.map.fan)));
    shown.set(withDelay(delay, withTiming(1, { duration: motion.map.fanFade, easing: EASE_OUT })));
  }, [folding, reduceMotion, index, progress, shown]);

  const [dx, dy] = offset;
  const frame = stemFrame(offset);
  // The body's centre inside the drawing canvas.
  const cx = BODY_CENTER.x - frame.left;
  const cy = BODY_CENTER.y - frame.top;

  const flight = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: shown.get(),
      // The marker sits on the ring; until it gets there, pull it back toward the spot.
      transform: [{ translateX: -(1 - p) * dx }, { translateY: -(1 - p) * dy }],
    };
  });
  // The spot stays put while the pin moves, so inside the moving canvas it sits `progress × offset` behind the body.
  const hubX = useDerivedValue(() => cx - progress.get() * dx);
  const hubY = useDerivedValue(() => cy - progress.get() * dy);
  const stem = useDerivedValue(() => pinTailPath(cx, cy, hubX.get(), hubY.get()));

  return (
    <Animated.View style={[s.box, flight]}>
      <Canvas
        style={[s.canvas, { left: frame.left, top: frame.top, width: frame.width, height: frame.height }]}
        pointerEvents="none"
        testID="fan-stem"
      >
        <PinShape body={pinBodyPath(cx, cy)} stem={stem} color={color} hub={{ cx: hubX, cy: hubY, spotColor: colors.accent }} />
      </Canvas>
      {children}
    </Animated.View>
  );
}

const useStyles = createStyles(() => ({
  box: { width: PIN_BOX.width, height: PIN_BOX.height, overflow: 'visible' },
  canvas: { position: 'absolute' },
}));
