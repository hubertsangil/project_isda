/**
 * Tab bar platform switch and the space tab screens leave for it
 * (DESIGN_SYSTEM v1.0 §6 Navigation).
 *
 * - iOS 26 and later: the system tab bar, which is Liquid Glass. Capture is a
 *   tab that never gets selected: tapping it opens the assessment. On iOS 27
 *   and later it lifts out of the bar as the prominent button.
 * - Android, and iOS before 26 (where the system bar is a flat strip): Linaw's
 *   own FloatingTabBar, a dark pill with the capture button in the middle.
 */

import React from 'react';
import { Platform, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { createStyles, nav, space } from '../../theme';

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
    // A view's native safe area at the bottom of a tab includes the glass tab bar.
    return (
      <SafeAreaView edges={['bottom']} pointerEvents="box-none" style={[s.anchor, style]}>
        {children}
      </SafeAreaView>
    );
  }
  return (
    <View pointerEvents="box-none" style={[s.anchor, { paddingBottom: floatingBarSpace(insets.bottom) + space[12] }, style]}>
      {children}
    </View>
  );
}

const useStyles = createStyles(() => ({
  anchor: { position: 'absolute', left: 0, right: 0, bottom: 0 },
}));
