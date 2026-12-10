import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inset, materials, space, useTextScale, useTheme } from '../theme';

export type MaterialKind = 'bar' | 'float' | 'dark';

interface Props extends ViewProps {
  kind?: MaterialKind;
  /** Pad for the bottom safe area (bars pinned to the bottom). */
  bottomInset?: boolean;
  /** Increase Contrast: 1 pt ink top edge. */
  edge?: boolean;
}

/**
 * Chrome that content scrolls under. No hairline above/below — the material separates.
 *
 *   bar    near-solid paper: bottom action bars
 *   float  near-solid white (`card` in dark): map chrome, History's export bar
 *   dark   the camera material
 *
 * FALLBACK: blur isn't installed (bare RN), so `bar` and `float` are 94% fills
 * rather than glass. Under Reduce Transparency, or with `edge` (Increase
 * Contrast), every kind is solid: `bg`, `card`, or the solid dark material.
 * Swap in a BlurView here once @react-native-community/blur is added.
 */
export function Material({ kind = 'bar', bottomInset = false, edge = false, style, ...rest }: Props) {
  const theme = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const solid = theme.reduceTransparency || edge;
  const solidFill = kind === 'dark' ? materials.darkSolid : kind === 'float' ? colors.card : colors.bg;
  const backgroundColor = solid ? solidFill : theme.materials[kind];

  return (
    <View
      style={[
        { backgroundColor },
        kind === 'bar' ? styles.bar : null,
        bottomInset ? { paddingBottom: Math.max(insets.bottom, space[16]) } : null,
        edge ? [styles.edge, { borderTopColor: colors.ink }] : null,
        style,
      ]}
      {...rest}
    />
  );
}

/**
 * Bottom action bar: optional secondary (fits its label) + the one primary (fills).
 * At large text sizes they stack, primary at the bottom.
 * Usage: <ActionBar secondary={<Button variant="secondary" fit …/>} primary={<Button …/>} />
 */
export function ActionBar({
  primary,
  secondary,
  above,
}: {
  primary: React.ReactNode;
  secondary?: React.ReactNode;
  /** Status shown above the buttons (e.g. a GPS chip on Confirm conditions). */
  above?: React.ReactNode;
}) {
  const { large } = useTextScale();
  return (
    <Material kind="bar" bottomInset>
      {above}
      <View style={large ? styles.stacked : styles.actions}>
        {secondary}
        <View style={large ? null : styles.primary}>{primary}</View>
      </View>
    </Material>
  );
}

const styles = StyleSheet.create({
  bar: { paddingTop: space[12], paddingHorizontal: space.gutter, gap: inset.tight },
  /** Increase Contrast: 1 pt ink top edge. */
  edge: { borderTopWidth: 1 },
  actions: { flexDirection: 'row', gap: inset.tight },
  stacked: { gap: inset.tight },
  primary: { flex: 1 },
});
