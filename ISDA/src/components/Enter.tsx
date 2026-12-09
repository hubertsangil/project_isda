/**
 * Enter — a section or card appearing as its screen mounts (DESIGN_SYSTEM
 * v1.0 §9, Reanimated layout animation on the UI thread).
 *
 * It fades in rising `motion.enter.rise` pt, `index × motion.enter.stagger` ms
 * after the screen appears (capped at `motion.enter.maxDelay`). It plays once,
 * on mount: a re-render never replays it. Under Reduce Motion it only fades.
 *
 * Never inside a FlatList or other virtualized list: recycled rows would
 * replay it while scrolling. Wrap the list instead.
 */

import React, { useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { motion, useTheme } from '../theme';
import { EASE_OUT } from './PressableScale';

export function Enter({
  index = 0,
  children,
  style,
}: {
  index?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { reduceMotion } = useTheme();
  const entering = useMemo(() => {
    const delay = Math.min(index * motion.enter.stagger, motion.enter.maxDelay);
    return reduceMotion
      ? FadeIn.duration(motion.enter.duration).delay(delay)
      : FadeInDown.duration(motion.enter.duration)
          .delay(delay)
          .easing(EASE_OUT)
          .withInitialValues({ opacity: 0, transform: [{ translateY: motion.enter.rise }] });
  }, [index, reduceMotion]);
  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}

/** Children with fragments unpacked, so each section in a `<>…</>` gets its own slot (and the parent's gap). */
function flatten(children: React.ReactNode, prefix = ''): { key: React.Key; node: React.ReactNode }[] {
  return React.Children.toArray(children).flatMap((child, i) => {
    const key = `${prefix}${React.isValidElement(child) && child.key != null ? child.key : i}`;
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment) {
      return flatten(child.props.children, `${key}/`);
    }
    return [{ key, node: child }];
  });
}

/**
 * Wraps each direct child in an `Enter`, staggered top to bottom from
 * `start`. Fragments are unpacked, so every section is its own slot. Use it
 * as the only child of a screen's ScrollView (or a column with `gap`), so the
 * parent's `gap` still spaces the sections.
 */
export function Stagger({ children, start = 0 }: { children: React.ReactNode; start?: number }) {
  return (
    <>
      {flatten(children).map(({ key, node }, i) => (
        <Enter key={key} index={start + i}>
          {node}
        </Enter>
      ))}
    </>
  );
}
