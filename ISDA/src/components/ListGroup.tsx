import React from 'react';
import { ActivityIndicator, Pressable, Switch, View } from 'react-native';
import { createStyles, elevation, hairline, radius, shape, space, touch, useTheme, type ColorRoles } from '../theme';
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
   * while the change waits on the network, so it can't be flipped twice.
   */
  toggle?: { value: boolean; onValueChange: (value: boolean) => void; disabled?: boolean; busy?: boolean };
  accessibilityHint?: string;
  /** Set by ListGroup. */
  separator?: boolean;
}

export function ListRow({ title, value, chevron, action, onPress, toggle, accessibilityHint, separator }: ListRowProps) {
  const s = useStyles();
  const { colors } = useTheme();
  const color: keyof ColorRoles = action === 'destructive' ? 'destructive' : action ? 'accent' : 'ink';
  const content = (
    <>
      <Text variant="body" color={color} weight={action ? '500' : undefined} align={action ? 'center' : undefined} style={s.title}>
        {title}
      </Text>
      {value ? (
        <Text variant="callout" color="slate" tabular>
          {value}
        </Text>
      ) : null}
      {chevron ? <Icon name="chevronRight" size={20} color="slate" /> : null}
      {toggle?.busy ? (
        <View style={s.switchSlot} accessibilityLabel={`${title}, updating`}>
          <ActivityIndicator />
        </View>
      ) : toggle ? (
        <Switch
          accessibilityLabel={title}
          accessibilityHint={accessibilityHint}
          value={toggle.value}
          disabled={toggle.disabled}
          onValueChange={toggle.onValueChange}
          trackColor={{ true: colors.accent }}
        />
      ) : null}
    </>
  );
  const rowStyle = [s.row, action ? s.centered : null, separator ? s.separator : null];
  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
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
    paddingHorizontal: space[16],
  },
  centered: { justifyContent: 'center' },
  separator: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
  pressed: { backgroundColor: t.colors.pressed },
  title: { flex: 1 },
  // Same footprint as a platform switch, so the row doesn't jump while busy.
  switchSlot: { minWidth: touch.min, minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
}));
