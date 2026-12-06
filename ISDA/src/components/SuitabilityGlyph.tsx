import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Circle, Group, Path, RoundedRect } from '@shopify/react-native-skia';
import { fixedColors, lanes, suitability, type SuitabilityClass } from '../theme';

const TRIANGLE = 'M13 3.2L24.2 23H1.8z';

interface Props {
  cls: SuitabilityClass;
  /** 26 in detailed rows, 24 in compact rows. Always centred in the 28 glyph lane. */
  size?: 26 | 24;
}

/**
 * Shape + colour for a suitability class (never colour alone). Geometry follows
 * the SF Symbols named in the spec and is exempt from the radius scale.
 */
export function SuitabilityGlyph({ cls, size = 26 }: Props) {
  const { color, label } = suitability[cls];
  const k = size / 26; // all glyphs are drawn on a 26 grid
  const white = fixedColors.white;

  return (
    <View
      style={styles.lane}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
    >
      <Canvas style={{ width: size, height: size }}>
        <Group transform={[{ scale: k }]}>
          {cls === 'highly' && (
            <>
              <Circle cx={13} cy={13} r={13} color={color} />
              <Path
                path="M8.6 13.4L11.7 16.5L17.4 9.9"
                style="stroke"
                strokeWidth={2.2}
                strokeCap="round"
                strokeJoin="round"
                color={white}
              />
            </>
          )}
          {cls === 'moderately' && (
            <>
              <Circle cx={13} cy={13} r={11.4} style="stroke" strokeWidth={2.4} color={color} />
              <Path path="M13 1.6a11.4 11.4 0 0 1 0 22.8z" color={color} />
            </>
          )}
          {cls === 'marginally' && (
            <>
              <Path path={TRIANGLE} color={color} />
              {/* Same path stroked with a round join gives the rounded corners. */}
              <Path path={TRIANGLE} style="stroke" strokeWidth={2} strokeJoin="round" color={color} />
            </>
          )}
          {cls === 'unsuitable' && (
            <>
              <RoundedRect x={1} y={1} width={24} height={24} r={5.4} color={color} />
              <Path
                path="M9.2 9.2l7.6 7.6M16.8 9.2l-7.6 7.6"
                style="stroke"
                strokeWidth={2.2}
                strokeCap="round"
                color={white}
              />
            </>
          )}
        </Group>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  lane: { width: lanes.glyph, height: lanes.glyph, alignItems: 'center', justifyContent: 'center' },
});
