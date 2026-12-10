import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, Group, LinearGradient, Path, vec } from '@shopify/react-native-skia'; // design-exception: illustrations have gradients (§11)
import {
  FISH_GRID,
  createStyles,
  fishArtFor,
  fishShapes,
  isSpeciesId,
  radius,
  shape as shapes,
  speciesTintFor,
  useTheme,
  type FishShape,
} from '../theme';
import { Grain } from './Grain';
import { LottiePicture } from './LottiePicture';
import { FISH_LOTTIE } from './lottieLayout';

function Shape({ s }: { s: FishShape }) {
  const { fill, at } = s;
  return (
    <Path
      path={s.d}
      transform={at ? [{ translateX: at[0] }, { translateY: at[1] }] : undefined}
      opacity={s.opacity}
      {...(s.stroke
        ? { style: 'stroke' as const, color: s.stroke, strokeWidth: s.strokeWidth, strokeCap: 'round' as const, strokeJoin: 'round' as const }
        : typeof fill === 'string'
          ? { color: fill }
          : null)}
    >
      {fill && typeof fill !== 'string' ? (
        <LinearGradient // design-exception: illustrations have gradients (§11)
          start={vec(...fill.from)}
          end={vec(...fill.to)}
          colors={fill.stops.map(stop => stop[1])}
          positions={fill.stops.map(stop => stop[0])}
        />
      ) : null}
    </Path>
  );
}

interface Props {
  /** Species profile id (unknown ids draw a neutral fish). */
  species: string;
  /** Rendered width; the height is half of it (240 × 120 grid). */
  width: number;
  /**
   * The fish does its routine (a Lottie; each species has its own). Use on a
   * fish's page only — never in lists, where data must stay still.
   */
  animated?: boolean;
  /** Facing left instead of right, for a fish to the right of its words. */
  flip?: boolean;
  /** Set when the picture carries meaning on its own; otherwise it's decorative. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** A species' fish, from the art in src/theme/species.ts. */
export function FishIllustration({ species, width, animated = false, flip = false, accessibilityLabel, style }: Props) {
  const height = width / 2;
  const k = width / FISH_GRID.width;
  const frame = { width, height };
  const a11y = accessibilityLabel
    ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel }
    : { accessible: false, importantForAccessibility: 'no-hide-descendants' as const };
  const [padX, padY] = [FISH_LOTTIE.padX * k, FISH_LOTTIE.padY * k];

  return (
    <View style={[frame, flip ? styles.flip : null, style]} {...a11y}>
      {animated && isSpeciesId(species) ? (
        <LottiePicture
          name={species}
          width={width + padX * 2}
          height={height + padY * 2}
          scale={k}
          stillFrame={FISH_LOTTIE.stillFrame}
          style={[styles.lottie, { left: -padX, top: -padY }]}
        />
      ) : (
        <Canvas style={frame}>
          <Group transform={[{ scale: k }, { translateX: FISH_GRID.x }, { translateY: FISH_GRID.y }, { scale: FISH_GRID.scale }]}>
            {fishShapes(fishArtFor(species)).map((s, i) => (
              <Shape key={i} s={s} />
            ))}
          </Group>
          <Grain />
        </Canvas>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ lottie: { position: 'absolute' }, flip: { transform: [{ scaleX: -1 }] } });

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
      {/* Wider than the tile: the art leaves room around the fish that a small tile can't spare. */}
      <FishIllustration species={species} width={size * 1.24} />
    </View>
  );
}

const useTileStyles = createStyles(() => ({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0, ...shapes.continuous },
}));
