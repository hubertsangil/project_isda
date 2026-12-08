import React from 'react';
import { Pressable, View } from 'react-native';
import { createStyles, space, touch, withTap } from '../theme';
import { Text } from './Text';
import { Icon } from './Icon';

interface Props {
  title: string;
  /** e.g. { label: 'See all', onPress } — a plain Lagoon link with a chevron. */
  action?: { label: string; onPress: () => void; accessibilityLabel?: string };
  /** Line under the title, Subhead slate. */
  subtitle?: string;
}

/** Section title (Title 3) with an optional trailing link. Sentence case, no caps. */
export function SectionHeader({ title, action, subtitle }: Props) {
  const s = useStyles();
  return (
    <View style={s.row}>
      <View style={s.titles}>
        <Text variant="title3" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="subhead" weight="400" color="slate">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.accessibilityLabel ?? action.label}
          onPress={withTap(action.onPress)}
          hitSlop={space[8]}
          style={({ pressed }) => [s.action, pressed ? s.pressed : null]}
        >
          <Text variant="callout" weight="600" color="accent">
            {action.label}
          </Text>
          <Icon name="chevronRight" size={18} color="accent" strokeWidth={2.2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = createStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space[12] },
  titles: { flex: 1, gap: 2 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: touch.min },
  pressed: { opacity: 0.6 },
}));
