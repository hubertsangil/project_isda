import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { createStyles, fixedColors, inset, motion, radius, shape, space, touch, useTheme } from '../theme';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'plain' | 'destructive';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  /** In flight: keeps full colour, shows spinner + busyLabel, ignores taps. */
  busy?: boolean;
  busyLabel?: string;
  /** Hug content instead of filling the row (e.g. "Edit conditions" in the Results bar). */
  fit?: boolean;
  icon?: IconName;
  /** `onDark`: white label for plain buttons on the dark camera material. */
  tone?: 'default' | 'onDark';
  style?: StyleProp<ViewStyle>;
}

/**
 * 56 pt, radius 14, Headline label. One primary per screen, at the bottom.
 * Press: scale 0.97 / 120 ms (opacity under Reduce Motion).
 */
export function Button({
  label,
  variant = 'primary',
  busy = false,
  busyLabel = 'Saving…',
  fit = false,
  icon,
  tone = 'default',
  disabled,
  style,
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: ButtonProps) {
  const s = useStyles();
  const { colors, reduceMotion } = useTheme();
  const press = useRef(new Animated.Value(0)).current;

  const animate = (to: number) =>
    Animated.timing(press, { toValue: to, duration: motion.press.duration, useNativeDriver: true }).start();

  const fg =
    variant === 'primary' ? 'onAccent' : variant === 'destructive' ? 'destructive' : 'accent';
  const tint = tone === 'onDark' && variant === 'plain' ? fixedColors.white : undefined;

  const pressedStyle = reduceMotion
    ? { opacity: press.interpolate({ inputRange: [0, 1], outputRange: [1, motion.press.reducedOpacity] }) }
    : { transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, motion.press.scale] }) }] };

  return (
    <Animated.View style={[fit ? s.fit : s.fill, pressedStyle, disabled && !busy ? s.disabled : null, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={busy ? busyLabel : label}
        accessibilityState={{ disabled: !!disabled, busy }}
        disabled={disabled}
        onPress={busy ? undefined : onPress}
        onPressIn={e => {
          if (!busy) animate(1);
          onPressIn?.(e);
        }}
        onPressOut={e => {
          animate(0);
          onPressOut?.(e);
        }}
        style={[s.base, s[variant]]}
        {...rest}
      >
        {busy ? (
          <View style={s.row}>
            <ActivityIndicator color={tint ?? colors[fg]} />
            <Text variant="headline" color={fg} tint={tint}>
              {busyLabel}
            </Text>
          </View>
        ) : (
          <View style={s.row}>
            {icon ? <Icon name={icon} size={20} color={fg} tint={tint} strokeWidth={2.2} /> : null}
            <Text variant="headline" color={fg} tint={tint} numberOfLines={2} align="center">
              {label}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const useStyles = createStyles(t => ({
  fill: { alignSelf: 'stretch' },
  fit: { alignSelf: 'auto', flexShrink: 0 },
  disabled: { opacity: 0.4 },
  base: {
    minHeight: touch.primary,
    paddingHorizontal: inset.card,
    paddingVertical: space[8],
    borderRadius: radius.control,
    ...shape.continuous,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  primary: { backgroundColor: t.colors.accent },
  secondary: { backgroundColor: t.colors.surface },
  plain: { backgroundColor: 'transparent' },
  destructive: { backgroundColor: 'transparent' },
}));
