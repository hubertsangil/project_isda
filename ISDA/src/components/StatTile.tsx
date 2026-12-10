import React from 'react';
import { View } from 'react-native';
import { createStyles, inset, radius, space, useTextScale } from '../theme';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';

interface Props {
  icon: IconName;
  label: string;
  value: string;
  /** A trailing element under the value, e.g. <AssumedChip/>. */
  children?: React.ReactNode;
  /** Readings people copy (coordinates, values) are selectable. */
  selectable?: boolean;
  /** A small swatch instead of the icon (water colour). */
  swatch?: string;
}

/**
 * A labelled value with an icon well: label (Subhead slate) above the value
 * (Headline, tabular). Words lead; the value supports.
 */
export function StatTile({ icon, label, value, children, selectable, swatch }: Props) {
  const s = useStyles();
  return (
    // Labelled only as one element: on Android a labelled container takes TalkBack's touch focus from what's inside.
    <View style={s.tile} accessible={!selectable} accessibilityLabel={selectable ? undefined : `${label}: ${value}`}>
      <View style={s.well}>
        {swatch ? <View style={[s.swatch, { backgroundColor: swatch }]} /> : <Icon name={icon} size={20} strokeWidth={2} />}
      </View>
      <View style={s.text}>
        <Text variant="subhead" weight="400" color="slate">
          {label}
        </Text>
        <Text variant="headline" tabular selectable={selectable}>
          {value}
        </Text>
        {children}
      </View>
    </View>
  );
}

/** Two tiles per row; tiles wrap and keep equal widths. One per row at large text sizes. */
export function StatGrid({ children }: { children: React.ReactNode }) {
  const s = useStyles();
  const { large } = useTextScale();
  return (
    <View style={s.grid}>
      {React.Children.toArray(children)
        .filter(Boolean)
        .map((child, i) => (
          <View key={i} style={[s.cell, large ? s.cellLarge : null]}>
            {child}
          </View>
        ))}
    </View>
  );
}

const WELL = 40;

const useStyles = createStyles(t => ({
  tile: { flexDirection: 'row', alignItems: 'flex-start', gap: inset.tight },
  well: {
    width: WELL,
    height: WELL,
    borderRadius: radius.full,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  swatch: { width: 24, height: 24, borderRadius: radius.full },
  text: { flex: 1, gap: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space[16], columnGap: space[12] },
  cell: { flexBasis: '46%', flexGrow: 1 },
  cellLarge: { flexBasis: '100%' },
}));
