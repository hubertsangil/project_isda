import React from 'react';
import { View } from 'react-native';
import { createStyles, inset, radius, shape, space } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

const NOT_MEASURED = [
  'Dissolved oxygen',
  'pH, chemicals and contaminants',
  'Lab turbidity (NTU) — cloudiness is relative',
];

/** "What Linaw can't measure" (01 — Welcome; Settings → About). Says the limits up front. */
export function CantMeasureCard({ showTitle = true }: { showTitle?: boolean }) {
  const s = useStyles();
  return (
    <View style={s.card}>
      {showTitle ? (
        <Text variant="callout" weight="600">
          What Linaw can’t measure
        </Text>
      ) : null}
      {NOT_MEASURED.map(item => (
        <View key={item} style={s.item}>
          <Icon name="notMeasured" size={18} color="slate" strokeWidth={1.6} />
          <Text variant="callout" style={s.itemText}>
            {item}
          </Text>
        </View>
      ))}
      <Text variant="callout" weight="600">
        A guide, not a lab test.
      </Text>
    </View>
  );
}

const useStyles = createStyles(t => ({
  card: {
    gap: space[12],
    padding: inset.card,
    borderRadius: radius.card,
    backgroundColor: t.colors.surface,
    ...shape.continuous,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: inset.tight },
  itemText: { flex: 1 },
}));
