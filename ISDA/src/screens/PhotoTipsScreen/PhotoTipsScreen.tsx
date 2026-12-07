/**
 * PhotoTipsScreen - 04 Photo tips (docs/screens/index.html), presented as a
 * native form sheet. Four habits that make the reading trustworthy.
 */

import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, Text, type IconName } from '../../components';
import { createStyles, inset, radius, shape, space } from '../../theme';

const TIPS: { icon: IconName; title: string; detail: string }[] = [
  { icon: 'sun', title: 'Sun behind you', detail: 'Keep your shadow out of the frame.' },
  { icon: 'tilt', title: 'Tilt down about 40°', detail: 'Not straight down, not at the horizon.' },
  { icon: 'frame', title: 'Only water in the frame', detail: 'No sky, shore, plants or shade.' },
  { icon: 'standBack', title: 'Stand back from the edge', detail: 'The bottom shouldn’t show through.' },
];

export const PhotoTipsScreen = ({ onDone }: { onDone: () => void }): React.ReactElement => {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={s.sheet} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space[16] }]}>
      <View style={s.heading}>
        <Text variant="title2" accessibilityRole="header">
          Take a good water photo
        </Text>
        <Text variant="callout" color="slate">
          Four habits that make the reading trustworthy.
        </Text>
      </View>

      <View style={s.tips}>
        {TIPS.map(tip => (
          <View key={tip.title} style={s.tip}>
            <View style={s.tipIcon}>
              <Icon name={tip.icon} size={24} />
            </View>
            <View style={s.tipText}>
              <Text variant="headline">{tip.title}</Text>
              <Text variant="callout" color="slate">
                {tip.detail}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={s.footer}>
        <Button label="Got it" onPress={onDone} />
        <Text variant="footnote" color="slate" align="center">
          Tap Photo tips to see this again.
        </Text>
      </View>
    </ScrollView>
  );
};

const useStyles = createStyles(t => ({
  sheet: { backgroundColor: t.colors.bg },
  content: { gap: space[16] + space[4], paddingHorizontal: space[24], paddingTop: space[24] },
  heading: { gap: inset.chipGap },
  tips: { gap: inset.card },
  tip: { flexDirection: 'row', gap: inset.rowCompact },
  tipIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    backgroundColor: t.colors.surface,
    ...shape.continuous,
  },
  tipText: { flex: 1, gap: 2 },
  footer: { gap: inset.tight, paddingTop: space[4] },
}));
