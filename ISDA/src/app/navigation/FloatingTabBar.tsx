/**
 * FloatingTabBar — Linaw's own tab bar (DESIGN_SYSTEM v1.0 §6): Android, and
 * iOS before 26. A dark pill floating over the content, inset from the screen
 * edges, with the capture action as a lime disc in the middle. The active tab
 * is lime with a soft lime pill behind its icon and a heavier label, so it
 * never rests on colour alone.
 */

import React, { useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Icon, Text, type IconName } from '../../components';
import { createStyles, elevation, haptics, hairline, motion, nav, radius, space, useTheme } from '../../theme';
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

function TabItem({ label, icon, focused, onPress }: { label: string; icon: IconName; focused: boolean; onPress: () => void }) {
  const s = useStyles();
  const { colors } = useTheme();
  const tint = focused ? colors.signal : colors.navInactive;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      style={({ pressed }) => [s.item, pressed && !focused ? s.itemPressed : null]}
      testID={`tab-${label}`}
    >
      <View style={s.indicator}>
        {/*
          The pill is always drawn and only its opacity changes: on Android a
          background added to a rounded view after mount draws square.
        */}
        <View style={[s.indicatorPill, focused ? null : s.indicatorOff]} />
        <Icon name={icon} size={24} tint={tint} strokeWidth={focused ? 2.2 : 1.8} />
      </View>
      <Text variant="label" weight={focused ? '700' : '500'} tint={tint} numberOfLines={1} maxFontSizeMultiplier={LABEL_SCALE}>
        {label}
      </Text>
    </Pressable>
  );
}

/** The lime capture disc. Press: scale 0.94 / 120 ms (opacity under Reduce Motion) and a light tap. */
function CaptureButton({ label, onPress }: { label: string; onPress: () => void }) {
  const s = useStyles();
  const { reduceMotion } = useTheme();
  const press = useRef(new Animated.Value(0)).current;
  const animate = (toValue: number) =>
    Animated.timing(press, { toValue, duration: motion.press.duration, useNativeDriver: true }).start();
  const pressed = reduceMotion
    ? { opacity: press.interpolate({ inputRange: [0, 1], outputRange: [1, motion.press.reducedOpacity] }) }
    : { transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }) }] };
  return (
    <View style={s.captureSlot}>
      <Animated.View style={pressed}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint="Opens the camera"
          onPress={() => {
            haptics.light();
            onPress();
          }}
          onPressIn={() => animate(1)}
          onPressOut={() => animate(0)}
          style={s.capture}
          testID="tab-capture"
        >
          <Icon name="camera" size={28} color="onSignal" strokeWidth={2.2} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function FloatingTabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const s = useStyles();
  return (
    <>
      {insets.bottom >= BUTTON_NAV_MIN_INSET ? (
        // Paper behind the 3-button bar, so the map and scrolled rows don't
        // run under the back, home and recents buttons.
        <View pointerEvents="none" style={[s.systemBarGround, { height: insets.bottom }]} />
      ) : null}
      <View pointerEvents="box-none" style={[s.wrap, { bottom: floatingBarBottom(insets.bottom) }]}>
        <View style={s.bar} accessibilityRole="tablist">
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const meta = TAB_META[route.name] ?? { label: route.name, icon: 'home' as IconName };
            const title = descriptors[route.key]?.options.title ?? meta.label;
            const onPress = () => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
            };
            return route.name === 'Capture' ? (
              <CaptureButton key={route.key} label={meta.label} onPress={onPress} />
            ) : (
              <TabItem key={route.key} label={title} icon={meta.icon} focused={focused} onPress={onPress} />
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
    alignItems: 'center',
    alignSelf: 'stretch',
    maxWidth: MAX_BAR_WIDTH,
    width: '100%',
    height: nav.height,
    paddingHorizontal: space[4],
    borderRadius: radius.full,
    backgroundColor: t.colors.navBar,
    borderWidth: t.scheme === 'dark' ? hairline : 0,
    borderColor: t.colors.navEdge,
    ...elevation.float,
  },
  item: { flex: 1, height: nav.height, alignItems: 'center', justifyContent: 'center', gap: 2 },
  itemPressed: { opacity: 0.7 },
  indicator: {
    width: nav.indicatorWidth,
    height: nav.indicatorHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicatorPill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.full,
    backgroundColor: t.colors.navIndicator,
  },
  indicatorOff: { opacity: 0 },
  captureSlot: { width: nav.capture + space[12], alignItems: 'center', justifyContent: 'center' },
  capture: {
    width: nav.capture,
    height: nav.capture,
    borderRadius: radius.full,
    backgroundColor: t.colors.signal,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
