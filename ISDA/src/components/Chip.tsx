import React from 'react';
import { ScrollView, View } from 'react-native';
import { createStyles, haptics, radius, shape, space, touch } from '../theme';
import { Text } from './Text';
import { PressableScale } from './PressableScale';
import { Icon, type IconName } from './Icon';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  /** Count shown after the label, tabular ("Pond 4"). */
  count?: number;
}

/**
 * Filter chip: pill, 44 pt. Selected = ink fill + check + weight 600 (never
 * colour alone); unselected = white on the paper ground.
 */
export function Chip({ label, selected, onPress, icon, count }: ChipProps) {
  const s = useStyles();
  const fg = selected ? 'onPrimary' : 'ink';
  return (
    <PressableScale
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityLabel={count == null ? label : `${label}, ${count}`}
      accessibilityState={{ selected }}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [s.chip, selected ? s.selected : s.unselected, pressed && !selected ? s.pressed : null]}
    >
      {selected ? (
        <Icon name="check" size={18} color={fg} strokeWidth={2.4} />
      ) : icon ? (
        <Icon name={icon} size={18} color={fg} strokeWidth={2} />
      ) : null}
      <Text variant="callout" weight={selected ? '600' : '500'} color={fg}>
        {label}
      </Text>
      {count != null ? (
        <Text variant="callout" weight="400" color={selected ? 'onPrimary' : 'slate'} tabular>
          {count}
        </Text>
      ) : null}
    </PressableScale>
  );
}

/** A horizontally scrolling row of chips, inset to the screen gutter. */
export function ChipRow({ children, accessibilityLabel }: { children: React.ReactNode; accessibilityLabel?: string }) {
  const s = useStyles();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.row}
      accessibilityLabel={accessibilityLabel}
    >
      <View style={s.inner}>{children}</View>
    </ScrollView>
  );
}

const useStyles = createStyles(t => ({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: touch.min,
    paddingHorizontal: space[16],
    borderRadius: radius.full,
    ...shape.continuous,
  },
  unselected: { backgroundColor: t.colors.card },
  selected: { backgroundColor: t.colors.primary },
  pressed: { backgroundColor: t.colors.pressed },
  row: { paddingHorizontal: space.gutter },
  inner: { flexDirection: 'row', gap: space[8] },
}));
