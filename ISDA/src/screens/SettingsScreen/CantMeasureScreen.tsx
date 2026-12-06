/**
 * CantMeasureScreen - Settings → About → "What Linaw can't measure", as a form
 * sheet. The same card the Welcome screen shows (01 — Welcome).
 */

import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, CantMeasureCard, Text } from '../../components';
import { createStyles, space } from '../../theme';

export const CantMeasureScreen = ({ onDone }: { onDone: () => void }): React.ReactElement => {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={s.sheet} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space[16] }]}>
      <View style={s.heading}>
        <Text variant="title2" accessibilityRole="header">
          What Linaw can’t measure
        </Text>
        <Text variant="body" color="slate">
          Linaw reads the water’s colour and cloudiness from a photo. Some things that matter to fish need a test kit.
        </Text>
      </View>
      <CantMeasureCard showTitle={false} />
      <Button label="Got it" onPress={onDone} />
    </ScrollView>
  );
};

const useStyles = createStyles(t => ({
  sheet: { backgroundColor: t.colors.bg },
  content: { gap: space[24], paddingHorizontal: space[24], paddingTop: space[24] },
  heading: { gap: space[8] },
}));
