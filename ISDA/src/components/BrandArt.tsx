import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LottiePicture } from './LottiePicture';
import { PHONE, WATER, placePhone, placeWater } from './lottieLayout';

/**
 * Brand illustrations (DESIGN_SYSTEM v1.0 §11): Lotties with grainy gradients,
 * for the Lagoon `brand` surface. They look the same in light and dark.
 * Decorative: hidden from screen readers.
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

interface SceneProps {
  width: number;
  height: number;
  /** The water rolls and the tilapia swims in and leaps (Home's hero and the guide's first page). Still under Reduce Motion. */
  animated?: boolean;
  /** Where the water starts, as a share of the height. Default 0.45. */
  waterline?: number;
  style?: StyleProp<ViewStyle>;
}

/** Sun, rolling water and a tilapia, all one Lottie. */
export function WaterScene({ width, height, animated = false, waterline = 0.45, style }: SceneProps) {
  const top = height * waterline;
  return (
    <View
      style={[{ width, height }, styles.scene, style]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <LottiePicture
        name="water"
        width={width}
        height={height}
        {...placeWater(width, top)}
        playing={animated}
        stillFrame={WATER.stillFrame}
      />
    </View>
  );
}

/** A phone over the water: it hunts, locks onto a tilapia and takes the photo. Still under Reduce Motion. */
export function PhoneScene({ width, height, style }: { width: number; height: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[{ width, height }, styles.scene, style]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <LottiePicture name="phone" width={width} height={height} {...placePhone(width, height)} stillFrame={PHONE.stillFrame} />
    </View>
  );
}

const styles = StyleSheet.create({ scene: { overflow: 'hidden' } });
