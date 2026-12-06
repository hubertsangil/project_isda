import React from 'react';
import { View } from 'react-native';
import { createStyles, inset, outline, radius, touch } from '../theme';
import { Text } from './Text';

/** Shown on any reading that used a default. Ink outline (a label, not a button). */
export function AssumedChip({ value }: { value?: string }) {
  const s = useStyles();
  return (
    <View style={s.chip} accessible accessibilityLabel={value ? `Assumed, ${value}` : 'Assumed'}>
      <Text variant="caption">Assumed</Text>
      {value ? (
        <Text variant="subhead" tabular>
          {value}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = createStyles(t => ({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: inset.chipGap,
    minHeight: touch.chip,
    paddingHorizontal: inset.chip,
    borderRadius: radius.chip,
    borderWidth: outline,
    borderColor: t.colors.ink,
  },
}));
