import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { createStyles, withTap, inset, motion, radius, shape, space, touch, useAnnouncement, useTextScale, useTheme } from '../theme';
import { Text } from './Text';
import { Icon } from './Icon';

interface Props {
  tone: 'warning' | 'error';
  title: string;
  detail?: string;
  /** e.g. { label: 'Try again', onPress } on a failed save. */
  action?: { label: string; onPress: () => void };
}

/**
 * Inline status banner. Warning: "Not saved yet" (persistent until saved).
 * Error: "Couldn't save. Nothing was lost." + Try again.
 * At large text sizes the action sits under the words.
 * Enters with fade + 8 pt rise, 200 ms (fade only under Reduce Motion).
 */
export function Banner({ tone, title, detail, action }: Props) {
  const s = useStyles();
  const { reduceMotion } = useTheme();
  const { large } = useTextScale();
  const t = useRef(new Animated.Value(0)).current;
  const fg = tone === 'warning' ? 'warningFg' : 'errorFg';
  // VoiceOver hears the banner when it appears, not only when swiped onto.
  useAnnouncement(detail ? `${title} ${detail}` : title);

  useEffect(() => {
    Animated.timing(t, {
      toValue: 1,
      duration: motion.banner.duration,
      easing: motion.banner.easing,
      useNativeDriver: true,
    }).start();
  }, [t]);

  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [motion.banner.rise, 0] });

  return (
    <Animated.View
      accessibilityRole="alert"
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
      style={[
        s.banner,
        tone === 'warning' ? s.warning : s.error,
        { opacity: t, transform: reduceMotion ? [] : [{ translateY }] },
      ]}
    >
      <Icon name={tone === 'warning' ? 'warning' : 'info'} size={22} color={fg} strokeWidth={2} />
      {/* Title and detail read as one sentence; the action stays its own button. */}
      <View style={large ? s.bodyLarge : s.body}>
        <View style={[s.text, large ? null : s.fill]} accessible>
          <Text variant="headline" color={fg}>
            {title}
          </Text>
          {detail ? (
            <Text variant="body" color={fg}>
              {detail}
            </Text>
          ) : null}
        </View>
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={withTap(action.onPress)}
            hitSlop={space[8]}
            style={({ pressed }) => [s.action, pressed ? s.actionPressed : null]}
          >
            <Text variant="headline" color={fg}>
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

const useStyles = createStyles(t => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: inset.tight,
    padding: space[16],
    borderRadius: radius.control,
    ...shape.continuous,
  },
  warning: { backgroundColor: t.colors.warningBg },
  error: { backgroundColor: t.colors.errorBg },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: inset.tight },
  bodyLarge: { flex: 1, alignItems: 'flex-start', gap: space[4] },
  text: { gap: space[4] },
  fill: { flex: 1 },
  action: { minHeight: touch.min, justifyContent: 'center', paddingHorizontal: space[4] },
  actionPressed: { opacity: 0.6 },
}));
