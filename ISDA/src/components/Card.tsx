import React from 'react';
import { View, type ViewProps } from 'react-native';
import { createStyles, elevation, hairline, inset, radius, shape, space, useTheme } from '../theme';

interface Props extends ViewProps {
  /**
   * - `card` (default): white on the paper ground, one soft shadow in light mode.
   * - `surface`: sunken fill, no shadow (nested inside a card, or quiet notes).
   * - `plain`: ground fill + hairline border.
   * - `brand`: Lagoon surface (the capture hero).
   */
  tone?: 'card' | 'surface' | 'plain' | 'brand';
  /** `list`: rows bring their own padding (6/18). `content`: 16 all round. `none`: edge to edge. */
  padding?: 'list' | 'content' | 'none';
  /** `card` 24 (default) or `hero` 32. */
  shape?: 'card' | 'hero';
}

/** Radius 24 (hero 32), continuous corners. */
export function Card({ tone = 'card', padding = 'content', shape: corner = 'card', style, ...rest }: Props) {
  const s = useStyles();
  const { scheme } = useTheme();
  return (
    <View
      style={[
        s.base,
        { borderRadius: radius[corner] },
        s[tone],
        tone === 'card' && scheme === 'light' ? elevation.card : null,
        s[padding],
        style,
      ]}
      {...rest}
    />
  );
}

const useStyles = createStyles(t => ({
  base: { ...shape.continuous },
  card: { backgroundColor: t.colors.card },
  surface: { backgroundColor: t.colors.surface },
  plain: { backgroundColor: t.colors.bg, borderWidth: hairline, borderColor: t.colors.hairline },
  brand: { backgroundColor: t.colors.brand, overflow: 'hidden' },
  list: { paddingVertical: inset.cardList, paddingHorizontal: inset.card },
  content: { padding: space[16], gap: space[12] },
  none: {},
}));
