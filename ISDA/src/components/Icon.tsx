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
  chevronDown: ['M5 9l7 7 7-7'],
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
  // Tab bar icons, from docs/screens/index.html (26 grid scaled to 24).
  species: [
    'M2.8 12c2.4-4.1 6.5-5.5 10.2-4.4c2.2.6 4.1 2.2 5.5 4.4c-1.5 2.2-3.3 3.8-5.5 4.4C9.3 17.5 5.2 16.1 2.8 12z',
    'M18.5 12l3.2-3.2v6.4z',
    'M6.9 11.2v.2',
  ],
  map: ['M3.2 6.5l5.6-2.3 6.4 2.3 5.6-2.3v13.4l-5.6 2.3-6.4-2.3-5.6 2.3z', 'M8.8 4.2v13.4M15.2 6.5v13.4'],
  settings: [
    'M3.7 7.8h9.2M17.5 7.8h2.8M3.7 16.2h2.8M11.1 16.2h9.2',
    'M15.2 5.5a2.3 2.3 0 1 0 0 4.6a2.3 2.3 0 1 0 0-4.6z',
    'M8.8 13.9a2.3 2.3 0 1 0 0 4.6a2.3 2.3 0 1 0 0-4.6z',
  ],
  // 02 — Capture: offline badge and the empty-state camera over water.
  wifiOff: ['M3 9a13.5 13.5 0 0 1 18 0', 'M6.5 12.9a8.4 8.4 0 0 1 11 0', 'M9.9 16.7a3.3 3.3 0 0 1 4.2 0', 'M3.8 3.8l16.4 16.4'],
  cameraWater: [
    'M4.4 8.2a1.6 1.6 0 0 1 1.6-1.6h2.2l1.4-1.9h4.8l1.4 1.9h2.2a1.6 1.6 0 0 1 1.6 1.6v6a1.6 1.6 0 0 1-1.6 1.6H6a1.6 1.6 0 0 1-1.6-1.6z',
    'M12 8.5a2.7 2.7 0 1 0 0 5.4a2.7 2.7 0 1 0 0-5.4z',
    'M3.3 19.1c1.6 0 1.6-1.1 3.3-1.1s1.6 1.1 3.3 1.1 1.6-1.1 3.3-1.1 1.6 1.1 3.3 1.1 1.6-1.1 3.3-1.1',
  ],
  // 01 — Welcome: "What Linaw can't measure".
  notMeasured: ['M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z', 'M6.7 17.3L17.3 6.7'],
  // 04 — Photo tips.
  sun: [
    'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z',
    'M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  ],
  tilt: ['M4.8 6.6L10.9 1.5L19.2 11.4L13.1 16.6z', 'M3 20.5h18'],
  frame: [
    'M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3',
    'M7 13c1.7 0 1.7-1.2 3.3-1.2S12 13 13.7 13s1.7-1.2 3.3-1.2',
  ],
  standBack: ['M14 6l-6 6 6 6', 'M8 12h12', 'M4 4v16'],
  // 09 — Map: legend, saved areas (download), export (share).
  legend: [
    'M5 4.4a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2z',
    'M5 10.4a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2z',
    'M5 16.4a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2z',
    'M9.5 6H19M9.5 12H19M9.5 18H19',
  ],
  download: ['M12 3.5v11', 'M7.5 10L12 14.5L16.5 10', 'M4.5 19.5h15'],
  share: ['M12 14.5V3.5', 'M7.5 8L12 3.5L16.5 8', 'M8 11H6a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 18 11h-2'],
  // v1.0 — navigation (Home · Map · History · Fish) and screen icons.
  home: ['M3.5 10.8L12 3.8l8.5 7', 'M5.8 9.2v10a1.3 1.3 0 0 0 1.3 1.3H10v-5.8h4v5.8h2.9a1.3 1.3 0 0 0 1.3-1.3v-10'],
  history: ['M4 12a8 8 0 1 0 2.4-5.7', 'M3.6 3.8v4h4', 'M12 8v4.3l2.9 1.8'],
  fish: [
    'M2.6 12c2.5-4.1 6.7-5.5 10.4-4.4c2.2.6 4 2.1 5.4 4.4c-1.4 2.3-3.2 3.8-5.4 4.4C9.3 17.5 5.1 16.1 2.6 12z',
    'M18.4 12l3-3.1v6.2z',
    'M7.2 11v.3',
  ],
  arrowRight: ['M5 12h14', 'M13 6l6 6-6 6'],
  arrowLeft: ['M19 12H5', 'M11 6l-6 6 6 6'],
  thermometer: ['M10 14.3V5.2a2 2 0 0 1 4 0v9.1a4 4 0 1 1-4 0z', 'M12 9.5v7.2'],
  droplet: ['M12 3.6c3.4 4.1 6 7.2 6 10.2a6 6 0 0 1-12 0c0-3 2.6-6.1 6-10.2z', 'M9.3 14.4a2.8 2.8 0 0 0 2.4 2.6'],
  waves: [
    'M3 7.5c1.5 0 1.5-1.2 3-1.2s1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2',
    'M3 12.5c1.5 0 1.5-1.2 3-1.2s1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2',
    'M3 17.5c1.5 0 1.5-1.2 3-1.2s1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2',
  ],
  cloud: ['M7 18.5h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 6.9 9.7a4.4 4.4 0 0 0 .1 8.8z'],
  cloudOff: ['M7 18.5h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 6.9 9.7a4.4 4.4 0 0 0 .1 8.8z', 'M4 4l16 16'],
  user: ['M12 12.2a4 4 0 1 0 0-8a4 4 0 1 0 0 8z', 'M4.6 20.5a7.4 7.4 0 0 1 14.8 0'],
  shield: ['M12 3.2l7.2 2.9v5.6c0 4.5-3 8-7.2 9.3c-4.2-1.3-7.2-4.8-7.2-9.3V6.1z', 'M9 12l2.1 2.1L15.2 10'],
  book: ['M4.8 5.6A1.6 1.6 0 0 1 6.4 4h12.8v13.6H6.4a1.6 1.6 0 0 0-1.6 1.6z', 'M4.8 19.2a1.6 1.6 0 0 0 1.6 1.6h12.8v-3.2', 'M9 8.5h6'],
  trash: ['M4.5 7h15', 'M9.5 7V4.6h5V7', 'M6.6 7l1 13h8.8l1-13', 'M10.2 10.8v5.4M13.8 10.8v5.4'],
  pencil: ['M15.4 4.6l4 4L8.8 19.2H4.8v-4z', 'M13 7l4 4'],
  signOut: ['M14 4.5H6.6a1.1 1.1 0 0 0-1.1 1.1v12.8a1.1 1.1 0 0 0 1.1 1.1H14', 'M10.5 12h10', 'M17 8.5l3.5 3.5-3.5 3.5'],
  image: ['M5.6 4.5h12.8a1.6 1.6 0 0 1 1.6 1.6v11.8a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 17.9V6.1a1.6 1.6 0 0 1 1.6-1.6z', 'M4 15.5l4.5-4.5 4 4 2.4-2.4L20 17.6', 'M15.4 7.6a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8z'],
  calendar: ['M6 5.5h12a1.5 1.5 0 0 1 1.5 1.5v11.5A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 6 5.5z', 'M4.5 10h15', 'M8.5 3.5v4M15.5 3.5v4'],
  locate: ['M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10z', 'M12 2.8V7M12 17v4.2M2.8 12H7M17 12h4.2'],
  layers: ['M12 4l8.5 4.5L12 13 3.5 8.5z', 'M3.5 12.8L12 17.3l8.5-4.5', 'M3.5 16.6L12 21.1l8.5-4.5'],
  /** The Map's default area. */
  star: ['M12 3.6l2.6 5.3 5.8.85-4.2 4.1 1 5.8L12 16.9l-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z'],
  search: ['M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z', 'M15.4 15.4L20 20'],
  note: ['M6.5 3.8h8.2l3.8 3.8v12.6H6.5z', 'M14.7 3.8v3.8h3.8', 'M9.3 12h5.4M9.3 15.6h5.4'],
  refresh: ['M19.4 12a7.4 7.4 0 1 1-2.2-5.3', 'M19.4 4.4v4.2h-4.2'],
  sliders: ['M4 7.5h9.2M17.8 7.5h2.2M4 16.5h2.2M10.8 16.5H20', 'M15.5 5.2a2.3 2.3 0 1 0 0 4.6a2.3 2.3 0 1 0 0-4.6z', 'M8.5 14.2a2.3 2.3 0 1 0 0 4.6a2.3 2.3 0 1 0 0-4.6z'],
  lock: ['M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5z', 'M8 10.5V8a4 4 0 0 1 8 0v2.5'],
  scale: ['M12 4v16', 'M5 7.5h14', 'M5 7.5L2.6 13a2.6 2.6 0 0 0 4.8 0z', 'M19 7.5L16.6 13a2.6 2.6 0 0 0 4.8 0z', 'M8.5 20h7'],
  // v1.0 — "How Linaw works" (the guide) and onboarding.
  help: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M9.6 9.5a2.5 2.5 0 0 1 4.9.7c0 1.7-2.5 2.2-2.5 3.8', 'M12 17.1v.2'],
  ruler: ['M3.5 15.5L15.5 3.5l5 5-12 12z', 'M7 12l1.8 1.8M10 9l1.8 1.8M13 6l1.8 1.8'],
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
