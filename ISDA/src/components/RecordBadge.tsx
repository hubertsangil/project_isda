import React from 'react';
import { View } from 'react-native';
import { createStyles, inset, radius, space, touch } from '../theme';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';

export type RecordState = 'local' | 'backedUp' | 'pending' | 'failed';

const STATES: Record<RecordState, { icon: IconName; label: string }> = {
  local: { icon: 'phone', label: 'Saved on this phone' },
  backedUp: { icon: 'cloudCheck', label: 'Backed up' },
  pending: { icon: 'clock', label: 'Will back up when connected' },
  failed: { icon: 'warning', label: 'Backup failed · safe on phone' },
};

/** A record's state in words, for a row that reads as one element. */
export const recordLabel = (state: RecordState) => STATES[state].label;

/** Where a record lives. Distinct icon per state — never colour alone. Not interactive. */
export function RecordBadge({ state }: { state: RecordState }) {
  const s = useStyles();
  const { icon, label } = STATES[state];
  const failed = state === 'failed';
  return (
    <View style={[s.badge, failed ? s.failed : s.normal]} accessible accessibilityLabel={label}>
      <Icon name={icon} size={16} color={failed ? 'errorFg' : 'ink'} strokeWidth={2} />
      <Text variant="subhead" color={failed ? 'errorFg' : 'ink'} style={s.label}>
        {label}
      </Text>
    </View>
  );
}

const useStyles = createStyles(t => ({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: inset.chipGap,
    minHeight: touch.chip,
    maxWidth: '100%',
    paddingHorizontal: inset.chip,
    paddingVertical: space[4],
    borderRadius: radius.full,
  },
  label: { flexShrink: 1 },
  normal: { backgroundColor: t.colors.surface },
  failed: { backgroundColor: t.colors.errorBg },
}));
