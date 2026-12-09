/**
 * FloatingTabBar — Linaw's own tab bar (DESIGN_SYSTEM v1.0 §6): Android, and
 * iOS before 26. It takes the iOS 26 tab bar's layout without the Liquid
 * Glass: a solid capsule floating over the content, inset from the screen
 * edges, five equal tabs with the icon over the label, and Capture as the
 * middle tab. The selected tab is Lagoon with a heavier label, on a lozenge
 * that springs across from the last tab, so it never rests on colour alone.
 */

import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Icon, PressableScale, Text, type IconName } from '../../components';
import { createStyles, elevation, haptics, hairline, nav, radius, shape, useTheme } from '../../theme';
import { BUTTON_NAV_MIN_INSET, floatingBarBottom } from './tabBar';

/** Tab labels and icons. Capture's label is its accessibility label; the disc shows no words. */
export const TAB_META: Record<string, { label: string; icon: IconName }> = {
  Home: { label: 'Home', icon: 'home' },
  Map: { label: 'Map', icon: 'map' },
  Capture: { label: 'Start assessment', icon: 'camera' },
  History: { label: 'History', icon: 'history' },
  Fish: { label: 'Fish', icon: 'fish' },
};

/** Tab labels stop growing at 120% so the bar keeps its height (the system bars do the same). */
const LABEL_SCALE = 1.2;

/** Visible label for the capture tab; its accessibility label stays "Start assessment". */
const CAPTURE_TITLE = 'Capture';

function TabItem({
  label,
  title,
  icon,
  focused,
  action,
  onPress,
}: {
  label: string;
  title: string;
  icon: IconName;
  focused: boolean;
  /** Capture: an action, never selected. */
  action?: boolean;
  onPress: () => void;
}) {
  const s = useStyles();
  const { colors } = useTheme();
  const tint = focused ? colors.accent : colors.navInactive;
  return (
    <PressableScale
      scaleTo={0.92}
      outerStyle={s.itemSlot}
      accessibilityRole={action ? 'button' : 'tab'}
      accessibilityLabel={label}
      accessibilityHint={action ? 'Opens the camera' : undefined}
      accessibilityState={action ? undefined : { selected: focused }}
      onPress={onPress}
      style={s.item}
      testID={action ? 'tab-capture' : `tab-${label}`}
    >
      <Icon name={icon} size={24} tint={tint} strokeWidth={focused ? 2.4 : 1.9} />
      <Text variant="label" weight={focused ? '700' : '500'} tint={tint} numberOfLines={1} maxFontSizeMultiplier={LABEL_SCALE}>
        {title}
      </Text>
    </PressableScale>
  );
}

/**
 * The selection lozenge: one view that springs to the selected tab, as the
 * iOS bar's does (`withSpring`, damping 0.8, so it settles with a touch of
 * give). Under Reduce Motion it moves without the spring. Hidden until the
 * bar has measured itself, and when no tab is selected.
 */
function SelectionLozenge({ index, count, width }: { index: number; count: number; width: number }) {
  const s = useStyles();
  const { reduceMotion } = useTheme();
  const slot = width > 0 ? (width - nav.inset * 2) / count : 0;
  const x = useSharedValue(index * slot);
  const placed = useSharedValue(0);
  useEffect(() => {
    if (slot === 0 || index < 0) return;
    if (placed.get() === 0 || reduceMotion) {
      x.set(index * slot);
      placed.set(1);
    } else {
      x.set(withSpring(index * slot, LOZENGE_SPRING));
    }
  }, [index, slot, reduceMotion, x, placed]);
  const style = useAnimatedStyle(() => ({
    opacity: placed.get(),
    transform: [{ translateX: x.get() }],
  }));
  if (slot === 0 || index < 0) return null;
  return <Animated.View pointerEvents="none" style={[s.lozenge, { width: slot }, style]} />;
}

const LOZENGE_SPRING = { duration: 400, dampingRatio: 0.8 };

export function FloatingTabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const s = useStyles();
  const [width, setWidth] = useState(0);
  const selected = state.routes[state.index]?.name === 'Capture' ? -1 : state.index;
  return (
    <>
      {insets.bottom >= BUTTON_NAV_MIN_INSET ? (
        // Paper behind the 3-button bar, so the map and scrolled rows don't
        // run under the back, home and recents buttons.
        <View pointerEvents="none" style={[s.systemBarGround, { height: insets.bottom }]} />
      ) : null}
      <View pointerEvents="box-none" style={[s.wrap, { bottom: floatingBarBottom(insets.bottom) }]}>
        <View style={s.bar} accessibilityRole="tablist" onLayout={e => setWidth(e.nativeEvent.layout.width)}>
          <SelectionLozenge index={selected} count={state.routes.length} width={width} />
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const meta = TAB_META[route.name] ?? { label: route.name, icon: 'home' as IconName };
            const isCapture = route.name === 'Capture';
            const title = isCapture ? CAPTURE_TITLE : descriptors[route.key]?.options.title ?? meta.label;
            const onPress = () => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (isCapture) {
                // Capture's listener opens the assessment; same impact as a tab switch.
                haptics.navigate();
                return;
              }
              if (!focused && !event.defaultPrevented) {
                haptics.navigate();
                navigation.navigate(route.name, route.params);
              }
            };
            return (
              <TabItem
                key={route.key}
                label={isCapture ? meta.label : title}
                title={title}
                icon={meta.icon}
                focused={focused && !isCapture}
                action={isCapture}
                onPress={onPress}
              />
            );
          })}
        </View>
      </View>
    </>
  );
}

/** Widest the bar gets (tablets, landscape): it stays a bar, not a strip. */
const MAX_BAR_WIDTH = 520;

const useStyles = createStyles(t => ({
  wrap: { position: 'absolute', left: nav.side, right: nav.side, alignItems: 'center' },
  systemBarGround: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: t.colors.bg },
  bar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    alignSelf: 'stretch',
    maxWidth: MAX_BAR_WIDTH,
    width: '100%',
    height: nav.height,
    padding: nav.inset,
    borderRadius: radius.full,
    backgroundColor: t.colors.navBar,
    borderWidth: hairline,
    borderColor: t.colors.navEdge,
    ...shape.continuous,
    ...elevation.float,
  },
  lozenge: {
    position: 'absolute',
    top: nav.inset,
    bottom: nav.inset,
    left: nav.inset,
    borderRadius: radius.full,
    backgroundColor: t.colors.navIndicator,
    ...shape.continuous,
  },
  itemSlot: { flex: 1 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
}));
