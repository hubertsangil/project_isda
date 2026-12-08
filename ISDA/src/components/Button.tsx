import React from 'react';
import Animated from 'react-native-reanimated';
import {
  ActivityIndicator,
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  createStyles,
  fixedColors,
  inset,
  radius,
  shape,
  space,
  touch,
  useTheme,
  type ColorRoles,
  withTap,
} from '../theme';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { usePressScale } from './PressableScale';

/**
 * - `primary`: ink fill (near-white in dark). One per screen, at the bottom.
 * - `signal`: lime fill, ink label. The capture action only ("Start assessment").
 * - `secondary`: sunken fill, ink label. Beside or below the primary.
 * - `plain`: Lagoon label, no fill, still a 56 pt target.
 * - `destructive`: destructive label, no fill. Never next to a primary.
 */
export type ButtonVariant = 'primary' | 'signal' | 'secondary' | 'plain' | 'destructive';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  /** In flight: keeps full colour, shows spinner + busyLabel, ignores taps. */
  busy?: boolean;
  busyLabel?: string;
  /** Hug content instead of filling the row (e.g. "Edit conditions" in the Results bar). */
  fit?: boolean;
  /** `compact` (44) for header actions such as "Select"; default 56. */
  size?: 'regular' | 'compact';
  icon?: IconName;
  /**
   * `onDark`: white label for plain buttons on the camera material.
   * `onBrand`: white label for plain buttons on the Lagoon brand surface.
   */
  tone?: 'default' | 'onDark' | 'onBrand';
  style?: StyleProp<ViewStyle>;
}

const FG: Record<ButtonVariant, keyof ColorRoles> = {
  primary: 'onPrimary',
  signal: 'onSignal',
  secondary: 'ink',
  plain: 'accent',
  destructive: 'destructive',
};

/**
 * Pill, 56 pt, Headline label (v1.0). Press: scale 0.97 on the UI thread,
 * springing back on release (opacity under Reduce Motion).
 */
export function Button({
  label,
  variant = 'primary',
  busy = false,
  busyLabel = 'Saving…',
  fit = false,
  size = 'regular',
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
  const { colors } = useTheme();
  const press = usePressScale();

  const fg = FG[variant];
  const tint = variant === 'plain' && tone !== 'default' ? fixedColors.white : undefined;

  return (
    <Animated.View style={[fit ? s.fit : s.fill, press.style, disabled && !busy ? s.disabled : null, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={busy ? busyLabel : label}
        accessibilityState={{ disabled: !!disabled, busy }}
        disabled={disabled}
        pressRetentionOffset={16}
        onPress={busy ? undefined : withTap(onPress ?? undefined)}
        onPressIn={e => {
          if (!busy) press.onPressIn();
          onPressIn?.(e);
        }}
        onPressOut={e => {
          press.onPressOut();
          onPressOut?.(e);
        }}
        style={[s.base, size === 'compact' ? s.compact : s.regular, s[variant]]}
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
            {icon ? <Icon name={icon} size={22} color={fg} tint={tint} strokeWidth={2.2} /> : null}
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
    paddingVertical: space[8],
    borderRadius: radius.full,
    ...shape.continuous,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regular: { minHeight: touch.primary, paddingHorizontal: space[24] },
  compact: { minHeight: touch.min, paddingHorizontal: inset.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  primary: { backgroundColor: t.colors.primary },
  signal: { backgroundColor: t.colors.signal },
  secondary: { backgroundColor: t.colors.surface },
  plain: { backgroundColor: 'transparent' },
  destructive: { backgroundColor: 'transparent' },
}));
