import React from 'react';
import { View } from 'react-native';
import { createStyles, radius, space } from '../theme';
import { Text } from './Text';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

interface Props {
  title?: string;
  message?: string;
  /** Glyph in a 96 pt accent-soft circle above the title (02 — Capture). */
  icon?: IconName;
  actionLabel?: string;
  onAction?: () => void;
}

/** Empty state (§6, 02 — Capture): optional icon, Title 2 + Body slate, centred; then one primary action. */
export function EmptyState({
  title = 'No assessments yet',
  message = 'Your first takes about 2 minutes.',
  icon,
  actionLabel = 'Start assessment',
  onAction,
}: Props) {
  const s = useStyles();
  return (
    <View style={s.wrap}>
      <View style={s.text}>
        {icon ? (
          <View style={s.circle}>
            <Icon name={icon} size={GLYPH} color="accent" strokeWidth={2.2} />
          </View>
        ) : null}
        <Text variant="title2" align="center" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="body" color="slate" align="center">
          {message}
        </Text>
      </View>
      {onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

/** The explanatory icon well: a 44 Lagoon glyph in a 96 `accentSoft` circle. */
const WELL = 96;
const GLYPH = 44;

const useStyles = createStyles(t => ({
  wrap: { gap: space[24], paddingHorizontal: space.gutter, paddingVertical: space[32] },
  text: { alignItems: 'center', gap: space[16] },
  circle: {
    width: WELL,
    height: WELL,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.accentSoft,
  },
}));
