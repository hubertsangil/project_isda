import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inset, materials, space, useTheme } from '../theme';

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
 * FALLBACK: blur isn't installed (bare RN), so this renders solid: `bg` for
 * bar/float, the dark material colour (solid under Reduce Transparency) for dark.
 * Swap in a BlurView here once @react-native-community/blur is added.
 */
export function Material({ kind = 'bar', bottomInset = false, edge = false, style, ...rest }: Props) {
  const { colors, reduceTransparency } = useTheme();
  const insets = useSafeAreaInsets();

  const backgroundColor =
    kind === 'dark' ? (reduceTransparency ? materials.darkSolid : materials.light.dark) : colors.bg;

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
  return (
    <Material kind="bar" bottomInset>
      {above}
      <View style={styles.actions}>
        {secondary}
        <View style={styles.primary}>{primary}</View>
      </View>
    </Material>
  );
}

const styles = StyleSheet.create({
  bar: { paddingTop: space[12], paddingHorizontal: space.gutter, gap: inset.tight },
  /** Increase Contrast: 1 pt ink top edge. */
  edge: { borderTopWidth: 1 },
  actions: { flexDirection: 'row', gap: inset.tight },
  primary: { flex: 1 },
});
