import React from 'react';
import { View } from 'react-native';
import { inset, space } from '../theme';
import { Text } from './Text';

interface Props {
  children: string;
  /** First section on a screen sits closer to the header. */
  first?: boolean;
}

/** Uppercase grouped-list label ("THIS WEEK", "BACKUP"): Caption 600 slate. */
export function SectionLabel({ children, first = false }: Props) {
  return (
    <View
      style={{
        paddingHorizontal: space.gutter,
        paddingTop: first ? inset.rowCompact : space.gutter,
        paddingBottom: inset.chipGap,
      }}
    >
      <Text variant="caption" color="slate" weight="600" accessibilityRole="header">
        {children}
      </Text>
    </View>
  );
}
