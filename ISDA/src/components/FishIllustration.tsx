import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, Group, Path } from '@shopify/react-native-skia';
import {
  FISH_GRID,
  createStyles,
  fishArtFor,
  motion,
  radius,
  shape as shapes,
  speciesTintFor,
  useTheme,
  type FishArt,
  type FishShape,
} from '../theme';

function Shape({ s }: { s: FishShape }) {
  const node = s.stroke ? (
    <Path
      path={s.d}
      style="stroke"
      color={s.stroke}
      strokeWidth={s.strokeWidth ?? 1}
      strokeCap="round"
      strokeJoin="round"
      opacity={s.opacity}
    />
  ) : (
    <Path path={s.d} color={s.fill} opacity={s.opacity} />
  );
  return s.clip ? <Group clip={s.clip}>{node}</Group> : node;
}

const shapesOf = (list: FishShape[]) => list.map((s, i) => <Shape key={i} s={s} />);

function BodyLayers({ art, withTail }: { art: FishArt; withTail: boolean }) {
  return (
    <>
      {shapesOf(art.fins)}
      {withTail ? shapesOf(art.tail) : null}
      <Path path={art.body} color={art.bodyFill} />
      <Group clip={art.body}>{shapesOf(art.skin)}</Group>
      {shapesOf(art.face)}
    </>
  );
}

interface Props {
  /** Species profile id (unknown ids draw a neutral fish). */
  species: string;
  /** Rendered width; the height is half of it (240 × 120 grid). */
  width: number;
  /**
   * Idle swim: tail sway and a slight body counter-rotation. Use on the species
   * detail hero and onboarding only — never in lists, where data must stay still.
   */
  animated?: boolean;
  /** Facing right instead of left. */
  flip?: boolean;
  /** Set when the picture carries meaning on its own; otherwise it's decorative. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Flat vector fish drawn with Skia from the art in src/theme/species.ts. */
export function FishIllustration({ species, width, animated = false, flip = false, accessibilityLabel, style }: Props) {
  const { reduceMotion } = useTheme();
  const art = fishArtFor(species);
  const height = width / 2;
  const k = width / FISH_GRID.width;
  const swim = animated && !reduceMotion;
  const sway = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!swim) return;
    const step = (toValue: number, quarters: number) =>
      Animated.timing(sway, {
        toValue,
        duration: motion.swim.quarter * quarters,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([step(1, 1), step(-1, 2), step(0, 1)]));
    loop.start();
    return () => loop.stop();
  }, [swim, sway]);

  const a11y = accessibilityLabel
    ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel }
    : { accessible: false, importantForAccessibility: 'no-hide-descendants' as const };

  const frame = { width, height };
  const flipStyle = flip ? { transform: [{ scaleX: -1 }] } : null;

  if (!swim) {
    return (
      <View style={[frame, flipStyle, style]} {...a11y}>
        <Canvas style={frame}>
          <Group transform={[{ scale: k }]}>
            <BodyLayers art={art} withTail />
          </Group>
        </Canvas>
      </View>
    );
  }

  const tailRotate = sway.interpolate({
    inputRange: [-1, 1],
    outputRange: [`-${motion.swim.tailDeg}deg`, `${motion.swim.tailDeg}deg`],
  });
  const bodyRotate = sway.interpolate({
    inputRange: [-1, 1],
    outputRange: [`${motion.swim.bodyDeg}deg`, `-${motion.swim.bodyDeg}deg`],
  });
  const pivot: [number, number, number] = [art.pivot[0] * k, art.pivot[1] * k, 0];

  return (
    <View style={[frame, flipStyle, style]} {...a11y}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: bodyRotate }] }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: pivot, transform: [{ rotate: tailRotate }] }]}>
          <Canvas style={frame}>
            <Group transform={[{ scale: k }]}>{shapesOf(art.tail)}</Group>
          </Canvas>
        </Animated.View>
        <Canvas style={[StyleSheet.absoluteFill, frame]}>
          <Group transform={[{ scale: k }]}>
            <BodyLayers art={art} withTail={false} />
          </Group>
        </Canvas>
      </Animated.View>
    </View>
  );
}

interface TileProps {
  species: string;
  /** Edge length of the square tile. */
  size?: number;
  /** `rounded` (thumbnail radius) or `circle`. */
  shape?: 'rounded' | 'circle';
  style?: StyleProp<ViewStyle>;
}

/** The species' fish on its tint — result rows, survey cards, map previews. */
export function FishTile({ species, size = 56, shape = 'rounded', style }: TileProps) {
  const s = useTileStyles();
  const { scheme } = useTheme();
  return (
    <View
      style={[
        s.tile,
        { width: size, height: size, backgroundColor: speciesTintFor(species, scheme) },
        { borderRadius: shape === 'circle' ? radius.full : radius.thumb },
        style,
      ]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <FishIllustration species={species} width={size * 0.9} />
    </View>
  );
}

const useTileStyles = createStyles(() => ({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0, ...shapes.continuous },
}));
