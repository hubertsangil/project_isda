/**
 * MainNavigator - signed-in app (docs/screens/index.html; states-navigation):
 * tabs Capture · Map · History · Species · Settings, with the assessment as a
 * full-screen modal above them and Photo tips / What Linaw can't measure /
 * Your data and privacy as native form sheets.
 */

import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createBottomTabNavigator, type BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import type { CompositeScreenProps } from '@react-navigation/native';
import { AssessmentFlowScreen } from '../../screens/AssessmentFlow/AssessmentFlowScreen';
import { SpeciesScreen } from '../../screens/SpeciesScreen/SpeciesScreen';
import { HistoryScreen } from '../../screens/SurveyHistoryScreen/HistoryScreen';
import { SurveyDetailScreen } from '../../screens/SurveyHistoryScreen/SurveyDetailScreen';
import { CaptureHomeScreen } from '../../screens/CaptureHomeScreen/CaptureHomeScreen';
import { PhotoTipsScreen } from '../../screens/PhotoTipsScreen/PhotoTipsScreen';
import { SettingsScreen } from '../../screens/SettingsScreen/SettingsScreen';
import { CantMeasureScreen } from '../../screens/SettingsScreen/CantMeasureScreen';
import { PrivacyScreen } from '../../screens/SettingsScreen/PrivacyScreen';
import { AuthScreen } from '../../screens/AuthScreen/AuthScreen';
import { EmptyState, Icon, Text, type IconName } from '../../components';
import { createStyles, radius, space, useTheme } from '../../theme';
import { useAuthState } from '../auth/AuthProvider';

export type MainTabParamList = {
  Capture: undefined;
  Map: undefined;
  History: undefined;
  Species: undefined;
  Settings: undefined;
};

export type AppStackParamList = {
  Tabs: undefined;
  Assessment: undefined;
  PhotoTips: undefined;
  CantMeasure: undefined;
  Privacy: undefined;
  SignInAgain: undefined;
  SurveyDetail: { surveyId: string };
};

type TabProps<T extends keyof MainTabParamList> = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, T>,
  NativeStackScreenProps<AppStackParamList>
>;

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<AppStackParamList>();

function NotBuiltYet({ title, message, icon }: { title: string; message: string; icon: IconName }) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.screen, { paddingTop: insets.top + space[8] }]}>
      <View style={s.header}>
        <Text variant="largeTitle" accessibilityRole="header">
          {title}
        </Text>
      </View>
      <View style={s.center}>
        <EmptyState icon={icon} title="Not built yet" message={message} />
      </View>
    </View>
  );
}

const MapTab = () => (
  <NotBuiltYet title="Map" icon="map" message="Your surveys on an offline map arrive in a later build." />
);
/** The signed-in account's saved surveys; a row pushes Survey detail. */
const HistoryTab = ({ navigation }: TabProps<'History'>) => (
  <HistoryScreen
    onOpen={surveyId => navigation.navigate('SurveyDetail', { surveyId })}
    onStartAssessment={() => navigation.navigate('Assessment')}
  />
);

const CaptureTab = ({ navigation }: TabProps<'Capture'>) => (
  <CaptureHomeScreen
    onStart={() => navigation.navigate('Assessment')}
    onPhotoTips={() => navigation.navigate('PhotoTips')}
  />
);

const SettingsTab = ({ navigation }: TabProps<'Settings'>) => (
  <SettingsScreen
    onSignInAgain={() => navigation.navigate('SignInAgain')}
    onPhotoTips={() => navigation.navigate('PhotoTips')}
    onCantMeasure={() => navigation.navigate('CantMeasure')}
    onPrivacy={() => navigation.navigate('Privacy')}
  />
);

const TAB_ICONS: Record<keyof MainTabParamList, IconName> = {
  Capture: 'camera',
  Map: 'map',
  History: 'clock',
  Species: 'species',
  Settings: 'settings',
};

type TabSlot = { focused: boolean; color: string };

// Made once per tab, outside Tabs, so each tab keeps a stable component.
const tabSlots = new Map<string, { icon: (p: TabSlot) => React.ReactElement; label: (p: TabSlot) => React.ReactElement }>();
function slotsFor(name: keyof MainTabParamList) {
  let slots = tabSlots.get(name);
  if (!slots) {
    const iconName = TAB_ICONS[name];
    slots = {
      icon: ({ focused, color }) => <Icon name={iconName} size={26} tint={color} strokeWidth={focused ? 2 : 1.7} />,
      label: ({ focused, color }) => (
        <Text variant="label" weight={focused ? '600' : '500'} tint={color}>
          {name}
        </Text>
      ),
    };
    tabSlots.set(name, slots);
  }
  return slots;
}

function Tabs(): React.ReactElement {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        // Tabs are peers: no slide (motion §frequency).
        animation: 'none',
        tabBarIcon: slotsFor(route.name).icon,
        tabBarLabel: slotsFor(route.name).label,
        // Accent marks the active tab only; inactive stays slate (no light grey in sunlight).
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.slate,
        // The bar is a material: it separates by itself, so no hairline.
        tabBarStyle: { backgroundColor: colors.bg, borderTopWidth: 0, elevation: 0 },
      })}
    >
      <Tab.Screen name="Capture" component={CaptureTab} />
      <Tab.Screen name="Map" component={MapTab} />
      <Tab.Screen name="History" component={HistoryTab} />
      <Tab.Screen name="Species" component={SpeciesScreen} />
      <Tab.Screen name="Settings" component={SettingsTab} />
    </Tab.Navigator>
  );
}

const AssessmentRoute = ({ navigation }: NativeStackScreenProps<AppStackParamList, 'Assessment'>) => (
  <AssessmentFlowScreen onClose={() => navigation.goBack()} onPhotoTips={() => navigation.navigate('PhotoTips')} />
);

const PhotoTipsRoute = ({ navigation }: NativeStackScreenProps<AppStackParamList, 'PhotoTips'>) => (
  <PhotoTipsScreen onDone={() => navigation.goBack()} />
);

const CantMeasureRoute = ({ navigation }: NativeStackScreenProps<AppStackParamList, 'CantMeasure'>) => (
  <CantMeasureScreen onDone={() => navigation.goBack()} />
);

const PrivacyRoute = ({ navigation }: NativeStackScreenProps<AppStackParamList, 'Privacy'>) => (
  <PrivacyScreen onDone={() => navigation.goBack()} />
);

const SurveyDetailRoute = ({ navigation, route }: NativeStackScreenProps<AppStackParamList, 'SurveyDetail'>) => (
  <SurveyDetailScreen surveyId={route.params.surveyId} onClose={() => navigation.goBack()} />
);

/** DATA_POLICY §1.4: from cloud paused, sign in online to resume backup. */
const SignInAgainRoute = ({ navigation }: NativeStackScreenProps<AppStackParamList, 'SignInAgain'>) => {
  const state = useAuthState();
  const email = state.status === 'signedIn' ? state.account.email : '';
  return <AuthScreen reauthEmail={email} onDone={() => navigation.goBack()} />;
};

const SHEET = {
  presentation: 'formSheet',
  sheetAllowedDetents: 'fitToContents',
  sheetGrabberVisible: true,
  sheetCornerRadius: radius.card,
} as const;

export const MainNavigator = (): React.ReactElement => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Tabs" component={Tabs} />
    <Stack.Screen name="Assessment" component={AssessmentRoute} options={{ presentation: 'fullScreenModal' }} />
    <Stack.Screen name="PhotoTips" component={PhotoTipsRoute} options={SHEET} />
    <Stack.Screen name="CantMeasure" component={CantMeasureRoute} options={SHEET} />
    <Stack.Screen name="Privacy" component={PrivacyRoute} options={SHEET} />
    <Stack.Screen name="SignInAgain" component={SignInAgainRoute} />
    <Stack.Screen
      name="SurveyDetail"
      component={SurveyDetailRoute}
      options={{ headerShown: true, title: 'Survey', headerBackTitle: 'History' }}
    />
  </Stack.Navigator>
);

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  header: { paddingHorizontal: space.gutter },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: space[16] },
}));
