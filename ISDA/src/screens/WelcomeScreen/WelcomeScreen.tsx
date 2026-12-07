/**
 * WelcomeScreen - 01 Welcome (docs/screens/index.html): one screen, not a
 * carousel. States the value and the limits up front, then sign-up or sign-in.
 */

import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionBar, Button, CantMeasureCard, Text } from '../../components';
import { createStyles, forelUleScale, radius, shape, space } from '../../theme';

export const WelcomeScreen = ({
  onGetStarted,
  onSignIn,
}: {
  /** New user: create an account. */
  onGetStarted: () => void;
  /** Returning user: sign in. */
  onSignIn: () => void;
}): React.ReactElement => {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + space[16] }]}>
        <View style={s.scale} accessible accessibilityLabel="Water colour scale, from clear blue to muddy brown">
          <View style={s.strip}>
            {forelUleScale.map(color => (
              <View key={color} style={[s.swatch, { backgroundColor: color }]} />
            ))}
          </View>
          <View style={s.scaleLabels}>
            <Text variant="label" color="slate">
              Clear blue
            </Text>
            <Text variant="label" color="slate">
              Water colour scale
            </Text>
            <Text variant="label" color="slate">
              Muddy brown
            </Text>
          </View>
        </View>

        <View style={s.headline}>
          <Text variant="largeTitle" accessibilityRole="header">
            Photograph your pond. See which fish it suits.
          </Text>
          <Text variant="body" color="slate">
            Linaw reads the water’s colour and cloudiness, then ranks 5 common fish for it.
          </Text>
        </View>

        <CantMeasureCard />
      </ScrollView>

      <ActionBar
        primary={
          <View style={s.actions}>
            {/* 01 Welcome labels the onboarding start "Get started". The one-label rule bans it for starting an assessment, not for creating an account. */}
            <Button label="Get started" onPress={onGetStarted} /* design-exception: wording drawn in 01 Welcome */ />
            <Button variant="plain" label="I already have an account" onPress={onSignIn} />
          </View>
        }
      />
    </View>
  );
};

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  content: { gap: space[24] + space[4], paddingHorizontal: space[24], paddingBottom: space[16] },
  scale: { gap: space[8] },
  strip: { flexDirection: 'row', height: 132, borderRadius: radius.card, overflow: 'hidden', ...shape.continuous },
  swatch: { flex: 1 },
  scaleLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  headline: { gap: space[12] },
  actions: { gap: space[4] },
}));
