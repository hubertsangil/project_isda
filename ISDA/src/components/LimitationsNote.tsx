import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { createStyles, inset, radius, shape, space, touch, withTap } from '../theme';
import { Text } from './Text';
import { Icon } from './Icon';

interface Props {
  /**
   * `plain` inline under the species list; `surface` card when it stands
   * alone; `compact` an info button with the short lead, which opens the full
   * note in place (a saved survey, where the readings come first).
   */
  tone?: 'plain' | 'surface' | 'compact';
  lead?: string;
  notMeasured?: string;
  advice?: string;
}

/**
 * "Say what we can't see." Inline beside fresh results (body 18, the
 * not-measured clause in 600). On a saved survey, where the readings lead,
 * it's the compact info button: the short lead always shows, one tap opens
 * the rest in place.
 */
export function LimitationsNote({
  tone = 'plain',
  lead = 'A screening estimate, not a lab test.',
  notMeasured = 'Oxygen, pH and chemicals weren’t measured.',
  advice = 'Ask your MAO or BFAR officer before stocking.',
}: Props) {
  const s = useStyles();
  const [open, setOpen] = useState(false);
  if (tone === 'compact') {
    return (
      <View style={s.compact}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={lead}
          accessibilityHint={open ? 'Hides what this can’t measure' : 'Shows what this can’t measure'}
          accessibilityState={{ expanded: open }}
          onPress={withTap(() => setOpen(v => !v))}
          style={({ pressed }) => [s.toggle, pressed ? s.pressed : null]}
        >
          <Icon name="info" size={18} strokeWidth={1.8} color="slate" />
          <Text variant="subhead" color="slate" style={s.text}>
            {lead}
          </Text>
          <Icon name="chevronDown" size={16} color="slate" style={open ? s.flip : undefined} />
        </Pressable>
        {open ? (
          <Text variant="callout" style={s.detail}>
            <Text variant="callout" weight="600">
              {notMeasured}
            </Text>{' '}
            {advice}
          </Text>
        ) : null}
      </View>
    );
  }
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
  compact: { gap: space[4] },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: touch.min,
    paddingHorizontal: space[8],
    marginHorizontal: -space[8],
    borderRadius: radius.control,
    ...shape.continuous,
  },
  pressed: { backgroundColor: t.colors.pressed },
  flip: { transform: [{ rotate: '180deg' }] },
  /** Under the lead's text, past the icon. */
  detail: { paddingLeft: 18 + space[8], paddingBottom: space[8] },
  /** Optically align the 20 pt icon with the 26 pt first line. */
  icon: { marginTop: 3 },
  text: { flex: 1 },
}));
