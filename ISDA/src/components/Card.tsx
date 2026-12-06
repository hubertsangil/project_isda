import React from 'react';
import { View, type ViewProps } from 'react-native';
import { createStyles, hairline, inset, radius, shape, space } from '../theme';

interface Props extends ViewProps {
  /** `surface` (default): grouped fill, no border. `plain`: bg fill + hairline border. */
  tone?: 'surface' | 'plain';
  /** `list`: rows bring their own padding (6/18). `content`: 16 all round. */
  padding?: 'list' | 'content';
}

/** Radius 22, continuous corners, never a shadow. */
export function Card({ tone = 'surface', padding = 'content', style, ...rest }: Props) {
  const s = useStyles();
  return <View style={[s.base, s[tone], s[padding], style]} {...rest} />;
}

const useStyles = createStyles(t => ({
  base: { borderRadius: radius.card, ...shape.continuous },
  surface: { backgroundColor: t.colors.surface },
  plain: { backgroundColor: t.colors.bg, borderWidth: hairline, borderColor: t.colors.hairline },
  list: { paddingVertical: inset.cardList, paddingHorizontal: inset.card },
  content: { padding: space[16], gap: space[12] },
}));
