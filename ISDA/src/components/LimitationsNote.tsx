import React from 'react';
import { View } from 'react-native';
import { createStyles, inset, radius, shape, space } from '../theme';
import { Text } from './Text';
import { Icon } from './Icon';

interface Props {
  /** `plain` inline under the species list; `surface` card when it stands alone. */
  tone?: 'plain' | 'surface';
  lead?: string;
  notMeasured?: string;
  advice?: string;
}

/**
 * "Say what we can't see." Always inline beside results, never behind a link.
 * Body 18, the not-measured clause in 600.
 */
export function LimitationsNote({
  tone = 'plain',
  lead = 'A screening estimate, not a lab test.',
  notMeasured = 'Oxygen, pH and chemicals weren’t measured.',
  advice = 'Ask your MAO or BFAR officer before stocking.',
}: Props) {
  const s = useStyles();
  return (
    <View style={[s.note, tone === 'surface' ? s.surface : s.plain]}>
      <Icon name="info" size={20} strokeWidth={1.8} style={s.icon} />
      <Text variant="body" style={s.text}>
        {lead}{' '}
        <Text variant="body" weight="600">
          {notMeasured}
        </Text>{' '}
        {advice}
      </Text>
    </View>
  );
}

const useStyles = createStyles(t => ({
  note: { flexDirection: 'row', gap: inset.tight },
  plain: { paddingHorizontal: space.gutter, paddingTop: space.gutter, paddingBottom: space[24] },
  surface: {
    padding: space.gutter,
    borderRadius: radius.card,
    ...shape.continuous,
    backgroundColor: t.colors.surface,
  },
  /** Optically align the 20 pt icon with the 26 pt first line. */
  icon: { marginTop: 3 },
  text: { flex: 1 },
}));
