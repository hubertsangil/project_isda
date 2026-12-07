/**
 * PrivacyScreen - Settings → About → "Your data and privacy", as a form sheet
 * (#97). What Linaw collects, where it is kept, what it can't measure, and
 * what it can't do for a lost phone. Copy is DATA_POLICY §6.1, §6.4 and §6.7
 * (draft, pending team review P-3). Reachable whether or not backup is on.
 */

import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, CantMeasureCard, Text } from '../../components';
import { createStyles, space } from '../../theme';

export const YOUR_DATA_MESSAGE =
  'Linaw saves your surveys on this phone: the photo, its location and time, the values you enter, your notes and the results. You need an account to sign in, so your email is stored with our sign-in provider, Supabase. Nothing else leaves your phone unless you turn on backup or share an export.';

const SECTIONS: { title: string; lines: string[] }[] = [
  {
    title: 'What’s kept where',
    lines: [
      'Email: with Supabase, always, so you can sign in.',
      'Photos: only on the phone that took them. Photos are never backed up.',
      'Locations, times, values, notes and results: on this phone. In the cloud only if you turn on backup. In an export only if you share one.',
      'Linaw sends no analytics and no crash reports.',
    ],
  },
  {
    title: 'Backup is your choice',
    lines: [
      'Backup is off until you turn it on. Assessments work the same either way.',
      'Turning backup off stops new uploads. It doesn’t delete what’s already backed up; Delete cloud backups does that.',
    ],
  },
  {
    title: 'Exports',
    lines: [
      'An export contains the exact locations and notes of the surveys you select. Once you share it, Linaw can’t protect or delete it. Photos aren’t included.',
    ],
  },
  {
    title: 'If you lose your phone',
    lines: [
      'Surveys on a phone are protected by the phone’s lock, not by encryption in Linaw.',
      'Linaw can’t wipe a lost phone. Photos exist only on the phone that took them, so a lost phone loses its photos.',
    ],
  },
  {
    title: 'Deleting your data',
    lines: [
      'Delete a survey to remove it from this phone and, with backup on, from the cloud.',
      'Delete account asks us to delete your account, your email and all your cloud backups. Surveys on your phones stay unless you remove them.',
    ],
  },
];

export const PrivacyScreen = ({ onDone }: { onDone: () => void }): React.ReactElement => {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={s.sheet} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space[16] }]}>
      <View style={s.section}>
        <Text variant="title2" accessibilityRole="header">
          Your data and privacy
        </Text>
        <Text variant="body" color="slate">
          {YOUR_DATA_MESSAGE}
        </Text>
      </View>

      {SECTIONS.map(section => (
        <View key={section.title} style={s.section}>
          <Text variant="headline" accessibilityRole="header">
            {section.title}
          </Text>
          {section.lines.map(line => (
            <Text key={line} variant="body">
              {line}
            </Text>
          ))}
        </View>
      ))}

      <View style={s.section}>
        <Text variant="headline" accessibilityRole="header">
          What Linaw can’t measure
        </Text>
        <Text variant="body">
          Linaw reads the water’s colour and cloudiness from a photo. Its results are estimates for five species, not a
          lab test.
        </Text>
        <CantMeasureCard showTitle={false} />
      </View>

      <Button label="Got it" onPress={onDone} />
    </ScrollView>
  );
};

const useStyles = createStyles(t => ({
  sheet: { backgroundColor: t.colors.bg },
  content: { gap: space[24], paddingHorizontal: space[24], paddingTop: space[24] },
  section: { gap: space[8] },
}));
