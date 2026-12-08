import React, { useRef } from 'react';
import { Animated, Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { createStyles, elevation, fixedColors, motion, radius, touch, useTheme, type ColorRoles } from '../theme';
import { Icon, type IconName } from './Icon';

interface Props {
  icon: IconName;
  /** Always required: the button has no visible words. */
  accessibilityLabel: string;
  onPress: () => void;
  /**
   * - `card` (default): white circle on the paper ground (header actions).
   * - `surface`: sunken circle inside a white card.
   * - `glass`: dark translucent circle over a photo or illustration.
   * - `signal`: lime circle — the capture action only.
   * - `onBrand`: translucent white circle on the Lagoon brand surface (onboarding).
   */
  tone?: 'card' | 'surface' | 'glass' | 'signal' | 'onBrand';
  /** 44 (default) or 56 for a primary icon action. */
  size?: 44 | 56;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

const ICON_COLOR: Record<NonNullable<Props['tone']>, keyof ColorRoles | null> = {
  card: 'ink',
  surface: 'ink',
  glass: null,
  signal: 'onSignal',
  onBrand: null,
};

/** Round icon button. Press scales to 0.94 (opacity under Reduce Motion). */
export function IconButton({
  icon,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  tone = 'card',
  size = touch.min,
  style,
}: Props) {
  const s = useStyles();
  const { reduceMotion, scheme } = useTheme();
  const press = useRef(new Animated.Value(0)).current;
  const animate = (to: number) =>
    Animated.timing(press, { toValue: to, duration: motion.press.duration, useNativeDriver: true }).start();
  const pressed = reduceMotion
    ? { opacity: press.interpolate({ inputRange: [0, 1], outputRange: [1, motion.press.reducedOpacity] }) }
    : { transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }) }] };
  const color = ICON_COLOR[tone];
  return (
    <Animated.View style={[pressed, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        onPressIn={() => animate(1)}
        onPressOut={() => animate(0)}
        hitSlop={size < touch.min ? (touch.min - size) / 2 : undefined}
        style={[
          s.base,
          { width: size, height: size },
          s[tone],
          tone === 'card' && scheme === 'light' ? elevation.card : null,
        ]}
      >
        <Icon
          name={icon}
          size={size >= touch.primary ? 26 : 22}
          color={color ?? 'ink'}
          tint={color ? undefined : fixedColors.white}
          strokeWidth={2.1}
        />
      </Pressable>
    </Animated.View>
  );
}

const useStyles = createStyles(t => ({
  base: { borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: t.colors.card },
  surface: { backgroundColor: t.colors.surface },
  glass: { backgroundColor: t.materials.dark },
  signal: { backgroundColor: t.colors.signal },
  onBrand: { backgroundColor: fixedColors.brandRaised },
}));
