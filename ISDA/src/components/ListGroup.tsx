import React from 'react';
import { ActivityIndicator, Pressable, Switch, View } from 'react-native';
import { createStyles, withTap, elevation, hairline, radius, shape, space, touch, useTheme, type ColorRoles } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

/**
 * Grouped list (11 — Settings): an optional caps label, a rounded white `card`
 * group on the paper `bg` page (one soft shadow in light mode, v1.0), rows of at
 * least 56 pt with hairlines between them, and an optional footnote. Rows
 * highlight on press (no scale, motion §frequency).
 */
export function ListGroup({
  label,
  footer,
  footerAlign = 'left',
  children,
}: {
  label?: string;
  footer?: string;
  footerAlign?: 'left' | 'center';
  children: React.ReactNode;
}) {
  const s = useStyles();
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={s.wrap}>
      {label ? (
        <Text variant="caption" color="slate" weight="600" accessibilityRole="header" style={s.pad}>
          {label}
        </Text>
      ) : null}
      <View style={s.group}>
        <View style={s.clip}>
          {rows.map((row, i) =>
            React.isValidElement<ListRowProps>(row) && row.type === ListRow
              ? React.cloneElement(row, { separator: i < rows.length - 1 })
              : row,
          )}
        </View>
      </View>
      {footer ? (
        <Text variant="subhead" weight="400" color="slate" align={footerAlign} style={s.pad}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

export interface ListRowProps {
  title: string;
  /** Trailing value in callout slate, e.g. "Batangas · 84 MB". */
  value?: string;
  /** Shows a trailing chevron: the row opens something. */
  chevron?: boolean;
  /** Centred action row, e.g. "Sign out" (accent) or "Delete account" (destructive). */
  action?: 'accent' | 'destructive';
  onPress?: () => void;
  /**
   * Trailing switch (11 — Settings, "Back up survey records"). On uses the accent
   * (an active state); off is the platform track. `busy` swaps it for a spinner
   * while the change waits on the network, so it can't be flipped twice. The
   * whole row flips it, and screen readers hear one switch, not a label and a
   * separate control.
   */
  toggle?: { value: boolean; onValueChange: (value: boolean) => void; disabled?: boolean; busy?: boolean };
  /**
   * One choice of several (Settings → Appearance). A Lagoon check marks the
   * chosen row and its lane stays reserved on the others, so titles line up.
   * Read as a radio button, checked or not.
   */
  selected?: boolean;
  accessibilityHint?: string;
  /** Set by ListGroup. */
  separator?: boolean;
}

export function ListRow({
  title,
  value,
  chevron,
  action,
  onPress,
  toggle,
  selected,
  accessibilityHint,
  separator,
}: ListRowProps) {
  const s = useStyles();
  const { colors } = useTheme();
  const color: keyof ColorRoles = action === 'destructive' ? 'destructive' : action ? 'accent' : 'ink';
  const choice = selected !== undefined;
  const content = (
    <>
      <Text
        variant="body"
        color={color}
        weight={action || selected ? '500' : undefined}
        align={action ? 'center' : undefined}
        style={s.title}
      >
        {title}
      </Text>
      {value ? (
        <Text variant="callout" color="slate" tabular align="right" style={s.value}>
          {value}
        </Text>
      ) : null}
      {chevron ? <Icon name="chevronRight" size={20} color="slate" /> : null}
      {choice ? (
        <View style={s.checkSlot}>{selected ? <Icon name="check" size={22} color="accent" strokeWidth={2.6} /> : null}</View>
      ) : null}
      {toggle?.busy ? (
        <View style={s.switchSlot}>
          <ActivityIndicator />
        </View>
      ) : toggle ? (
        // The row is the control for assistive tech; the switch is its picture.
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Switch
            value={toggle.value}
            disabled={toggle.disabled}
            onValueChange={toggle.onValueChange}
            trackColor={{ true: colors.accent }}
          />
        </View>
      ) : null}
    </>
  );
  const rowStyle = [s.row, action ? s.centered : null, separator ? s.separator : null];

  if (toggle) {
    const locked = !!toggle.disabled || !!toggle.busy;
    return (
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={toggle.busy ? `${title}, updating` : title}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ checked: toggle.value, disabled: locked, busy: !!toggle.busy }}
        disabled={locked}
        onPress={withTap(() => toggle.onValueChange(!toggle.value))}
        style={({ pressed }) => [rowStyle, pressed ? s.pressed : null]}
      >
        {content}
      </Pressable>
    );
  }

  if (!onPress) {
    // Title and value read as one element: "Last backup, 9 Dec 2026".
    return (
      <View style={rowStyle} accessible accessibilityLabel={value ? `${title}, ${value}` : title}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole={choice ? 'radio' : 'button'}
      accessibilityLabel={value ? `${title}, ${value}` : title}
      accessibilityHint={accessibilityHint}
      accessibilityState={choice ? { checked: !!selected } : undefined}
      onPress={withTap(onPress)}
      style={({ pressed }) => [rowStyle, pressed ? s.pressed : null]}
    >
      {content}
    </Pressable>
  );
}

const useStyles = createStyles(t => ({
  wrap: { gap: space[8] },
  pad: { paddingHorizontal: space[16] },
  group: {
    borderRadius: radius.card,
    backgroundColor: t.colors.card,
    ...shape.continuous,
    ...(t.scheme === 'light' ? elevation.card : null),
  },
  /** Clips the pressed highlight to the corners (the shadow lives on `group`). */
  clip: { borderRadius: radius.card, overflow: 'hidden', ...shape.continuous },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    minHeight: touch.primary,
    paddingVertical: space[4],
    paddingHorizontal: space[16],
  },
  centered: { justifyContent: 'center' },
  separator: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
  pressed: { backgroundColor: t.colors.pressed },
  title: { flex: 1 },
  /** Long values ("1 area · 24 MB" at 200% text) wrap instead of pushing the title out. */
  value: { flexShrink: 1, maxWidth: '55%' },
  /** The check's lane, kept on unchecked rows so the choices line up. */
  checkSlot: { width: space[24], alignItems: 'center' },
  // Same footprint as a platform switch, so the row doesn't jump while busy.
  switchSlot: { minWidth: touch.min, minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
}));
