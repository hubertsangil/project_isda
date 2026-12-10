import React from 'react';
import { Pressable, View } from 'react-native';
import { createStyles, haptics, outline, radius, space, touch } from '../theme';
import { Text } from './Text';
import { Icon } from './Icon';

export type Source = 'measured' | 'assumed';

interface Props {
  /** null until the user picks — one must be chosen, no default. */
  value: Source | null;
  onChange: (value: Source) => void;
  /** e.g. "28 °C" → "Use assumed 28 °C". */
  assumedValue: string;
  accessibilityLabel: string;
}

/**
 * "Measured" / "Use assumed …" pills. Selected = tint + border + check + weight
 * (never colour alone). Selects on `onPress`: TalkBack's double tap never
 * sends `onPressIn`.
 */
export function SourceChoice({ value, onChange, assumedValue, accessibilityLabel }: Props) {
  const s = useStyles();
  const options: Array<{ v: Source; label: string }> = [
    { v: 'measured', label: 'Measured' },
    { v: 'assumed', label: `Use assumed ${assumedValue}` },
  ];
  return (
    <View style={s.row} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map(({ v, label }) => {
        const selected = v === value;
        return (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => {
              if (!selected) {
                haptics.tap();
                onChange(v);
              }
            }}
            style={[s.pill, selected ? s.selected : s.unselected]}
          >
            {selected ? <Icon name="check" size={18} color="accent" strokeWidth={2.4} /> : null}
            <Text variant="callout" weight={selected ? '600' : '500'} color={selected ? 'accent' : 'ink'} style={s.label}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = createStyles(t => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space[8] },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: touch.min,
    maxWidth: '100%',
    paddingHorizontal: space[16],
    borderRadius: radius.full,
    borderWidth: outline,
  },
  label: { flexShrink: 1 },
  unselected: { borderColor: t.colors.hairline },
  selected: { borderColor: t.colors.accent, backgroundColor: t.colors.accentSoft },
}));
