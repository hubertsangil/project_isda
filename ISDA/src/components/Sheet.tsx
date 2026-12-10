/**
 * Sheet — Linaw's bottom sheet (DESIGN_SYSTEM v1.0 §6 Navigation, §9 Motion).
 *
 * Edge to edge on every platform: the card spans the full width and runs to
 * the bottom of the screen, behind the home indicator or the system buttons.
 * (iOS 26's system form sheet floats with a gap on each side at partial
 * height, and can't be told not to.) It sizes to its content, up to just under
 * the status bar, and its content scrolls past that.
 *
 * It slides up on a critically damped spring and leaves faster than it came.
 * Drag the grabber down to dismiss: the release projects where a fling would
 * land, so a quick flick closes it. Tap the dimmed backdrop, press Back, or
 * (VoiceOver) scrub to close. Under Reduce Motion it fades instead.
 *
 * Presenting is the caller's job: the navigator shows the route as a
 * transparent modal and calls `close` before the route goes (see SheetRoute
 * in MainNavigator).
 */

import React, { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  createStyles,
  elevation,
  motion,
  projectRelease,
  radius,
  rubberBand,
  screenReaderTap,
  space,
  springConfig,
  touch,
  useTheme,
  withTap,
} from '../theme';

export interface SheetHandle {
  /** Slides the sheet away, then calls `done` (which removes the route). */
  close: (done: () => void) => void;
}

interface Props {
  children: React.ReactNode;
  /** Backdrop tap, grabber fling or accessibility escape. */
  onRequestClose: () => void;
  /** Read when the sheet opens, e.g. "Photo tips". */
  accessibilityLabel?: string;
}

/** Extends the 24 pt grab strip's touch area to the 44 pt minimum. */
const GRAB_SLOP = { bottom: touch.min - space[24] };

/** Below this, a release springs back instead of closing (fraction of the sheet's height). */
const CLOSE_FRACTION = 0.4;

export const Sheet = forwardRef<SheetHandle, Props>(function SheetView(
  { children, onRequestClose, accessibilityLabel },
  ref,
) {
  const s = useStyles();
  const { reduceMotion, materials } = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const heightRef = useRef(0);
  // Off screen until measured, so the first frame never shows it in place.
  const offset = useRef(new Animated.Value(window.height)).current;
  const shown = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);

  const present = useCallback(
    (velocity = 0) => {
      if (reduceMotion) {
        offset.setValue(0);
        Animated.timing(shown, { toValue: 1, duration: motion.crossfade.duration, useNativeDriver: true }).start();
        return;
      }
      shown.setValue(1);
      Animated.spring(offset, {
        toValue: 0,
        velocity,
        useNativeDriver: true,
        ...springConfig(velocity ? motion.sheetRelease : motion.sheetPresent),
      }).start();
    },
    [offset, shown, reduceMotion],
  );

  const dismiss = useCallback(
    (done: () => void, velocity = 0) => {
      if (closing.current) return;
      closing.current = true;
      const leave = reduceMotion
        ? Animated.timing(shown, { toValue: 0, duration: motion.exit.duration, useNativeDriver: true })
        : velocity > 0
          ? Animated.spring(offset, {
              toValue: heightRef.current,
              velocity,
              overshootClamping: true,
              useNativeDriver: true,
              ...springConfig(motion.sheetRelease),
            })
          : Animated.timing(offset, {
              toValue: heightRef.current,
              duration: motion.exit.duration,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            });
      leave.start(() => done());
    },
    [offset, shown, reduceMotion],
  );

  useImperativeHandle(ref, () => ({ close: done => dismiss(done) }), [dismiss]);

  const onLayout = (e: LayoutChangeEvent) => {
    const next = e.nativeEvent.layout.height;
    const first = heightRef.current === 0;
    heightRef.current = next;
    setHeight(next);
    if (first) {
      offset.setValue(reduceMotion ? 0 : next);
      present();
    }
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () => offset.stopAnimation(),
        onPanResponderMove: (_, g) => {
          // Down follows the finger 1:1; up stretches, never a hard stop.
          offset.setValue(g.dy >= 0 ? g.dy : rubberBand(g.dy, heightRef.current));
        },
        onPanResponderRelease: (_, g) => {
          const velocity = g.vy * 1000;
          const landing = projectRelease(Math.max(g.dy, 0), velocity);
          if (landing > heightRef.current * CLOSE_FRACTION) {
            // The route removes itself, which calls `close` from where the finger left it.
            onRequestClose();
          } else {
            present(g.vy);
          }
        },
        onPanResponderTerminate: () => present(),
      }),
    [offset, present, onRequestClose],
  );

  const dim = reduceMotion
    ? shown
    : offset.interpolate({ inputRange: [0, Math.max(height, 1)], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View style={s.fill} accessibilityViewIsModal onAccessibilityEscape={onRequestClose}>
      <Animated.View style={[s.fill, { backgroundColor: materials.dark, opacity: dim }]}>
        <Pressable
          style={s.fill}
          onPress={withTap(onRequestClose)}
          accessibilityRole="button"
          accessibilityLabel="Close"
          importantForAccessibility="no"
          accessibilityElementsHidden
        />
      </Animated.View>
      <Animated.View
        onLayout={onLayout}
        // On Android a labelled container takes TalkBack's touch focus from the Close handle inside it.
        accessibilityLabel={Platform.OS === 'ios' ? accessibilityLabel : undefined}
        style={[
          s.card,
          { maxHeight: window.height - insets.top - space[8] },
          reduceMotion ? { opacity: shown } : { transform: [{ translateY: offset }] },
        ]}
      >
        <View style={s.body}>{children}</View>
        {/* Over the content's own top padding, so it costs no height; opaque so
            scrolled text passes under it. Its touch area reaches 44 pt. */}
        <View
          {...pan.panHandlers}
          style={s.grabZone}
          hitSlop={GRAB_SLOP}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Close"
          accessibilityHint="Drag down or double-tap to close"
          {...screenReaderTap(onRequestClose)}
        >
          <View style={s.grabber} />
        </View>
      </Animated.View>
    </View>
  );
});

/** Paper in light mode; in dark mode the raised card, so the sheet stands off the dimmed screen. */
const sheetGround = (t: { scheme: string; colors: { bg: string; card: string } }) =>
  t.scheme === 'dark' ? t.colors.card : t.colors.bg;

const useStyles = createStyles(t => ({
  fill: StyleSheet.absoluteFill,
  card: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.hero,
    borderTopRightRadius: radius.hero,
    backgroundColor: sheetGround(t),
    overflow: 'hidden',
    ...elevation.sheet,
  },
  grabZone: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: space[24],
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: sheetGround(t),
  },
  grabber: { width: space[32], height: space[4], borderRadius: radius.full, backgroundColor: t.colors.hairline },
  body: { flexShrink: 1 },
}));
