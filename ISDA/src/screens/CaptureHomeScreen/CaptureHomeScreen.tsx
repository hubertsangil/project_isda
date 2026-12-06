/**
 * CaptureHomeScreen - 02 Capture (docs/screens/index.html): the Capture tab
 * root. Start assessment opens the camera as a modal above the tabs; Photo
 * tips opens the tips sheet. The offline badge shows only when offline.
 */

import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useNetInfo } from '@react-native-community/netinfo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, EmptyState, Icon, Text } from '../../components';
import { createStyles, inset, radius, space, touch } from '../../theme';
import { getSurveys, initDatabase } from '../../services/database';
import { useAuthState } from '../../app/auth/AuthProvider';

export const CaptureHomeScreen = ({
  onStart,
  onPhotoTips,
}: {
  onStart: () => void;
  onPhotoTips: () => void;
}): React.ReactElement => {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { isConnected } = useNetInfo();
  const auth = useAuthState();
  const ownerId = auth.status === 'signedIn' ? auth.account.userId : null;
  /** null while unknown: show the first-run copy until we know there are surveys. */
  const [surveyCount, setSurveyCount] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (ownerId) {
        initDatabase()
          .then(() => getSurveys(ownerId))
          .then(list => active && setSurveyCount(list.length))
          .catch(() => undefined);
      }
      return () => {
        active = false;
      };
    }, [ownerId]),
  );

  const hasSurveys = (surveyCount ?? 0) > 0;

  return (
    <View style={[s.screen, { paddingTop: insets.top + space[8] }]}>
      <View style={s.header}>
        <Text variant="largeTitle" accessibilityRole="header">
          Capture
        </Text>
        {isConnected === false ? (
          <View style={s.badge} accessibilityRole="text">
            <Icon name="wifiOff" size={16} color="slate" strokeWidth={1.5} />
            <Text variant="subhead">Offline · assessments still work</Text>
          </View>
        ) : null}
      </View>

      <View style={s.empty}>
        <EmptyState
          icon="cameraWater"
          title={hasSurveys ? 'Ready for the next pond' : 'No assessments yet'}
          message={
            hasSurveys
              ? 'Stand where you can see open water. It takes about 2 minutes.'
              : 'Your first one takes about 2 minutes. Stand where you can see open water.'
          }
        />
      </View>

      <View style={s.actions}>
        <Button label="Start assessment" onPress={onStart} />
        <Button variant="plain" label="Photo tips" onPress={onPhotoTips} />
      </View>
    </View>
  );
};

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  header: { gap: inset.tight, paddingHorizontal: space.gutter },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space[8],
    height: touch.chip,
    paddingHorizontal: space[12],
    borderRadius: radius.full,
    backgroundColor: t.colors.surface,
  },
  empty: { flex: 1, justifyContent: 'center', paddingHorizontal: space[16] },
  actions: { gap: space[4], paddingHorizontal: space.gutter, paddingBottom: space[8] },
}));
