import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, Circle, Group, Path, RoundedRect } from '@shopify/react-native-skia';
import { fixedColors, useTheme } from '../theme';
import { FishIllustration } from './FishIllustration';

/**
 * Brand illustrations (DESIGN_SYSTEM v1.0 §2.5), drawn with Skia from flat
 * shapes: no gradients, no photos. They sit on the Lagoon `brand` surface and
 * use only fixedColors (water, foam, sun, reed), so they read the same in
 * light and dark. Decorative: hidden from screen readers.
 */

/** A band of water whose top edge is a gentle wave, from `top` down to `bottom`. */
export function wavePath(
  width: number,
  top: number,
  bottom: number,
  amplitude: number,
  length: number,
  phase = 0,
  x0 = 0,
): string {
  let x = x0 - phase;
  let d = `M${x} ${bottom} L${x} ${top}`;
  let up = true;
  while (x < width + length) {
    const half = length / 2;
    d += ` Q${x + half / 2} ${up ? top - amplitude : top + amplitude} ${x + half} ${top}`;
    x += half;
    up = !up;
  }
  return `${d} L${x} ${bottom} Z`;
}

/** A rounded rectangle as path data, for clipping what's drawn on a screen to its corners. */
export function roundedRectPath(x: number, y: number, w: number, h: number, r: number): string {
  return (
    `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} ` +
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} ` +
    `A${r} ${r} 0 0 1 ${x + r} ${y} Z`
  );
}

/** Short foam strokes on a wave crest. */
const foam = (x: number, y: number, w: number) => `M${x} ${y} q${w / 4} -3 ${w / 2} 0 t${w / 2} 0`;

interface SceneProps {
  width: number;
  height: number;
  /** A fish in the water (species id); omit for water only. */
  fish?: string;
  /** Idle swim for the fish (onboarding only; static under Reduce Motion). */
  animated?: boolean;
  /** Where the water starts, as a share of the height. Default 0.45. */
  waterline?: number;
  /** Sun in the top right. Default on. */
  sun?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Sun, reeds and layered water, with an optional fish swimming in it. */
export function WaterScene({ width, height, fish, animated = false, waterline = 0.45, sun = true, style }: SceneProps) {
  const top = height * waterline;
  const fishWidth = Math.min(width * 0.56, 300);
  const reedX = width * 0.86;
  return (
    <View
      style={[{ width, height }, style]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Canvas style={{ width, height }}>
        {sun ? <Circle cx={width * 0.8} cy={height * 0.2} r={Math.min(width, height) * 0.09} color={fixedColors.sun} /> : null}
        <Group>
          <Path path={`M${reedX} ${top + 6} q-4 -38 -14 -62`} style="stroke" strokeWidth={3} strokeCap="round" color={fixedColors.reed} />
          <Path path={`M${reedX + 8} ${top + 6} q2 -44 10 -70`} style="stroke" strokeWidth={3} strokeCap="round" color={fixedColors.reed} />
          <Path path={`M${reedX + 16} ${top + 6} q6 -26 18 -40`} style="stroke" strokeWidth={3} strokeCap="round" color={fixedColors.reed} />
        </Group>
        <Path path={wavePath(width, top, height, 5, 120, 10)} color={fixedColors.waterLight} />
        <Path path={wavePath(width, top + 14, height, 6, 150, 50)} color={fixedColors.waterMid} />
        <Path path={wavePath(width, top + 34, height, 7, 180, 20)} color={fixedColors.waterDeep} />
        <Path path={foam(width * 0.12, top + 2, 36)} style="stroke" strokeWidth={2} strokeCap="round" color={fixedColors.waterFoam} />
        <Path path={foam(width * 0.52, top + 16, 44)} style="stroke" strokeWidth={2} strokeCap="round" color={fixedColors.waterFoam} />
      </Canvas>
      {fish ? (
        <FishIllustration
          species={fish}
          width={fishWidth}
          animated={animated}
          style={[styles.fish, { left: (width - fishWidth) * 0.42, top: top + (height - top - fishWidth / 2) * 0.62 }]}
        />
      ) : null}
    </View>
  );
}

/** A phone held over the water, its screen showing the camera reticle and the lime shutter. */
export function PhoneScene({ width, height, style }: { width: number; height: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const phoneH = height * 0.86;
  const phoneW = phoneH * 0.5;
  const px = (width - phoneW) / 2;
  const py = height * 0.04;
  const bezel = phoneW * 0.06;
  const sx = px + bezel;
  const sy = py + bezel;
  const sw = phoneW - bezel * 2;
  const sh = phoneH - bezel * 2;
  const screenR = phoneW * 0.11;
  const screen = roundedRectPath(sx, sy, sw, sh, screenR);
  // Reticle: four corner brackets in the middle of the screen.
  const r = sw * 0.62;
  const rx = sx + (sw - r) / 2;
  const ry = sy + sh * 0.3;
  const arm = r * 0.26;
  const brackets = [
    `M${rx} ${ry + arm} V${ry} H${rx + arm}`,
    `M${rx + r - arm} ${ry} H${rx + r} V${ry + arm}`,
    `M${rx + r} ${ry + r - arm} V${ry + r} H${rx + r - arm}`,
    `M${rx + arm} ${ry + r} H${rx} V${ry + r - arm}`,
  ];
  return (
    <View
      style={[{ width, height }, style]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Canvas style={{ width, height }}>
        <Path path={wavePath(width, height * 0.62, height, 6, 140, 30)} color={fixedColors.waterMid} />
        <Path path={wavePath(width, height * 0.74, height, 7, 170, 0)} color={fixedColors.waterDeep} />
        <Group transform={[{ rotate: -0.12 }]} origin={{ x: width / 2, y: height / 2 }}>
          <RoundedRect x={px} y={py} width={phoneW} height={phoneH} r={phoneW * 0.16} color={fixedColors.ink} />
          {/* Everything on the phone's screen stays inside the screen's corners, never over the bezel. */}
          <Group clip={screen}>
            <RoundedRect x={sx} y={sy} width={sw} height={sh} r={screenR} color={fixedColors.waterMid} />
            <Path path={wavePath(sx + sw, sy + sh * 0.18, sy + sh, 4, sw * 0.5, 0, sx)} color={fixedColors.waterLight} opacity={0.5} />
            {brackets.map(d => (
              <Path key={d} path={d} style="stroke" strokeWidth={3} strokeCap="round" strokeJoin="round" color={fixedColors.white} />
            ))}
            <Circle cx={sx + sw / 2} cy={sy + sh * 0.86} r={sw * 0.13} color={colors.signal} />
            <Circle cx={sx + sw / 2} cy={sy + sh * 0.86} r={sw * 0.13} style="stroke" strokeWidth={2} color={fixedColors.white} />
          </Group>
        </Group>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  fish: { position: 'absolute' },
});
