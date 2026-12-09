/**
 * Tab bar platform switch and the space tab screens leave for it
 * (DESIGN_SYSTEM v1.0 §6 Navigation).
 *
 * - iOS 26 and later: the system tab bar, which is Liquid Glass. Capture is a
 *   tab that never gets selected: tapping it opens the assessment. On iOS 27
 *   and later it lifts out of the bar as the prominent button.
 * - Android, and iOS before 26 (where the system bar is a flat strip): Linaw's
 *   own FloatingTabBar: the iOS 26 layout on a solid capsule, Capture in the middle.
 */

import React, { useEffect, useRef } from 'react';
import { useNavigationState, useRoute } from '@react-navigation/native';
import { Animated, Platform, View, type ScrollViewProps, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
// Reads the tab screen's own native safe area, which includes the glass tab
// bar. react-native-safe-area-context's SafeAreaView reads the app root's
// provider instead, which only knows the home indicator, so controls sat
// under the bar.
import { SafeAreaView as ScreenSafeAreaView } from 'react-native-screens/experimental';
import { createStyles, motion, nav, space, useTheme } from '../../theme';

const IOS_MAJOR = Platform.OS === 'ios' ? parseInt(String(Platform.Version), 10) || 0 : 0;

/** The system's Liquid Glass tab bar (iOS 26+). */
export const USE_NATIVE_TABS = IOS_MAJOR >= 26;

/** iOS 27+ shows the capture tab as a separate prominent button beside the bar. */
export const PROMINENT_CAPTURE = IOS_MAJOR >= 27;

/**
 * Bottom insets at least this tall mean Android's 3-button bar (48 dp); the
 * gesture handle's inset is about 24 dp. Edge to edge, the app draws behind
 * either, so behind the buttons Linaw paints its own ground.
 */
export const BUTTON_NAV_MIN_INSET = 40;

/**
 * Distance from the screen's bottom edge to the floating bar: on the gesture
 * handle's safe-area line (or `nav.lift` without one), and `nav.lift` above
 * the 3-button bar so it doesn't sit on the system bar's edge.
 */
export const floatingBarBottom = (safeBottom: number) =>
  safeBottom >= BUTTON_NAV_MIN_INSET ? safeBottom + nav.lift : Math.max(safeBottom, nav.lift);

/** Height the floating bar takes from the bottom of the screen, gap included. */
export const floatingBarSpace = (safeBottom: number) => floatingBarBottom(safeBottom) + nav.height;

export interface TabScreenInsets {
  /** Padding above a tab screen's first row. */
  top: number;
  /** Padding under its last row, so the last row clears the tab bar. */
  bottom: number;
  /** Spread onto the tab screen's main ScrollView. */
  scroll: Pick<ScrollViewProps, 'contentInsetAdjustmentBehavior' | 'scrollIndicatorInsets'>;
}

/**
 * Insets for a tab screen's main scroll view. Content scrolls under the bar
 * (it floats), so the scroll content pads itself instead of the screen.
 */
export function useTabScreenInsets(): TabScreenInsets {
  const insets = useSafeAreaInsets();
  if (USE_NATIVE_TABS) {
    // UIKit insets the scroll view for the status bar and the glass tab bar.
    return { top: space[8], bottom: space[24], scroll: { contentInsetAdjustmentBehavior: 'automatic' } };
  }
  const bar = floatingBarSpace(insets.bottom);
  return {
    top: insets.top + space[8],
    bottom: bar + space[24],
    scroll: { contentInsetAdjustmentBehavior: 'never', scrollIndicatorInsets: { bottom: bar } },
  };
}

/**
 * Bottom-anchored controls on a full-bleed tab screen (the map), kept above
 * the tab bar. Children lay out in a column from the bottom up.
 */
export function AboveTabBar({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  if (USE_NATIVE_TABS) {
    // The tab screen's native safe area at the bottom includes the glass tab bar.
    return (
      <ScreenSafeAreaView edges={{ bottom: true }} pointerEvents="box-none" style={[s.anchor, s.nativeAnchor, style]}>
        {children}
      </ScreenSafeAreaView>
    );
  }
  return (
    <View pointerEvents="box-none" style={[s.anchor, { paddingBottom: floatingBarSpace(insets.bottom) + space[12] }, style]}>
      {children}
    </View>
  );
}

/**
 * Room for the tab bar at the bottom of something that runs to the screen's
 * bottom edge behind it (the Map's filter sheet): the glass bar's own safe
 * area on iOS 26+, the floating bar and its gap elsewhere.
 */
export function TabBarSpacer({ onLayout }: { onLayout?: ViewProps['onLayout'] }) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  if (USE_NATIVE_TABS) {
    return <ScreenSafeAreaView edges={{ bottom: true }} pointerEvents="none" style={s.spacer} onLayout={onLayout} />;
  }
  return <View pointerEvents="none" style={{ height: floatingBarSpace(insets.bottom) }} onLayout={onLayout} />;
}

/**
 * A native tab's enter: it fades in when it gains focus. The system bar has
 * no transition of its own, and tabs never slide. Hidden while another tab is
 * selected, so coming back starts from clear. Under Reduce Motion it appears at once.
 */
export function FocusFade({ children }: { children: React.ReactNode }) {
  const s = useStyles();
  // The tab bar's selection, not screen focus: a screen pushed over the tabs
  // unfocuses them, and they must stay visible under it (and on swipe back).
  const routeKey = useRoute().key;
  const focused = useNavigationState(state => state.routes[state.index]?.key === routeKey);
  const { reduceMotion } = useTheme();
  const opacity = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    if (!focused || reduceMotion) {
      opacity.setValue(focused ? 1 : 0);
      return;
    }
    const anim = Animated.timing(opacity, { toValue: 1, duration: motion.tab.duration, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [focused, reduceMotion, opacity]);
  return <Animated.View style={[s.fill, { opacity }]}>{children}</Animated.View>;
}

const useStyles = createStyles(() => ({
  fill: { flex: 1 },
  anchor: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  // The screens SafeAreaView defaults to flex: 1; the anchor sizes to its content.
  nativeAnchor: { flex: 0, paddingBottom: space[12] },
  spacer: { flex: 0 },
}));
