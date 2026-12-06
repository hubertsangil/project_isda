import React from 'react';
import { Pressable, View } from 'react-native';
import { createStyles, elevation, haptics, radius, shape, space, touch } from '../theme';
import { Text } from './Text';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  options: ReadonlyArray<SegmentOption<T>>;
  /** null = nothing selected. The water-body control must START at null (D-07). */
  value: T | null;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}

/**
 * Custom 48 pt segmented control (justified exception: native is ~32 pt and
 * can't be empty). Track radius 14, inset 4 → segments radius 10 (concentric).
 */
export function SegmentedControl<T extends string>({ options, value, onChange, accessibilityLabel }: Props<T>) {
  const s = useStyles();
  return (
    <View style={s.track} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map(opt => {
        const selected = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={opt.label}
            onPressIn={() => {
              if (!selected) {
                haptics.selection();
                onChange(opt.value);
              }
            }}
            style={[s.segment, selected ? s.selected : null]}
          >
            <Text
              variant="callout"
              weight={selected ? '600' : '500'}
              color={selected ? 'ink' : 'slate'}
              numberOfLines={2}
              align="center"
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const INSET = space[4];

const useStyles = createStyles(t => ({
  track: {
    flexDirection: 'row',
    padding: INSET,
    gap: INSET,
    borderRadius: radius.control,
    ...shape.continuous,
    backgroundColor: t.colors.surface,
  },
  segment: {
    flex: 1,
    minHeight: touch.segment,
    paddingHorizontal: space[4],
    borderRadius: radius.segment,
    ...shape.continuous,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: t.colors.raised, ...elevation.segment },
}));
