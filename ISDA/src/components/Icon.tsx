import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, Group, Path } from '@shopify/react-native-skia';
import { useTheme, type ColorRoles } from '../theme';

/**
 * Stroke icons on a 24 grid (stroke 1.8, round caps/joins), standing in for
 * SF Symbols / Material Symbols. Add new icons here, drawn to the same grid.
 */
const ICONS = {
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  checkCircle: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M8 12.3l2.8 2.8L16.2 9.3'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  chevronLeft: ['M15 5l-7 7 7 7'],
  chevronRight: ['M9 5l7 7-7 7'],
  info: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 11v5.5', 'M12 7.6v.2'],
  warning: [
    'M10.3 4.2L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z',
    'M12 9.5v4.5',
    'M12 17.4v.2',
  ],
  phone: ['M8 2.5h8A2.5 2.5 0 0 1 18.5 5v14a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 19V5A2.5 2.5 0 0 1 8 2.5z', 'M10.5 18.5h3'],
  clock: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 7.5V12l3 2'],
  cloudCheck: ['M7 19h10.5a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 6.4 9.1A5 5 0 0 0 7 19z', 'M9.5 14l2 2 3.5-4'],
  location: [
    'M12 21.5s7-6.2 7-11.5a7 7 0 0 0-14 0c0 5.3 7 11.5 7 11.5z',
    'M12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
  ],
  camera: [
    'M4 8.5A2 2 0 0 1 6 6.5h2.2l1.3-2h5l1.3 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9z',
    'M12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z',
  ],
  folder: [
    'M3.5 6.5A2 2 0 0 1 5.5 4.5h4.2l1.8 2H18.5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-11z',
  ],
  species: [
    'M4 12c2.5-4 6.5-5.5 11.5-4.5c1.5.3 2.8 1.2 4.5 4.5c-1.7 3.3-3 4.2-4.5 4.5C10.5 17.5 6.5 16 4 12z',
    'M4 12l-2-2.5v5L4 12z',
    'M15.5 11.2v.2',
  ],
  settings: [
    'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z',
    'M12 3v2.5M12 18.5V21M4.2 7.5l2.2 1.3M17.6 15.2l2.2 1.3M4.2 16.5l2.2-1.3M17.6 8.8l2.2-1.3',
  ],
} as const;

export type IconName = keyof typeof ICONS;

interface Props {
  name: IconName;
  /** Rendered size in pt. Default 24. */
  size?: number;
  color?: keyof ColorRoles;
  /** Explicit colour from a token; wins over `color`. */
  tint?: string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
}

export function Icon({ name, size = 24, color = 'ink', tint, strokeWidth = 1.8, style }: Props) {
  const { colors } = useTheme();
  const c = tint ?? colors[color];
  return (
    <View
      style={[{ width: size, height: size }, style]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Canvas style={{ width: size, height: size }}>
        <Group transform={[{ scale: size / 24 }]}>
          {ICONS[name].map((d, i) => (
            <Path
              key={i}
              path={d}
              style="stroke"
              strokeWidth={strokeWidth}
              strokeCap="round"
              strokeJoin="round"
              color={c}
            />
          ))}
        </Group>
      </Canvas>
    </View>
  );
}
