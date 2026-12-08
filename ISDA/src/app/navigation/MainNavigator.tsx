/**
 * MainNavigator — the signed-in app (DESIGN_SYSTEM v1.0 §6 Navigation).
 *
 * Tabs: Home · Map · [Capture] · History · Fish. Capture is never a page: its
 * tab opens the assessment as a full-screen modal above the tabs. The bar is
 * the system's Liquid Glass tab bar on iOS 26+ (Capture prominent on iOS 27+)
 * and Linaw's FloatingTabBar elsewhere (see tabBar.tsx).
 *
 * Settings, a fish's page and a survey push over the tabs; the guide and the
 * assessment are full-screen modals; Photo tips, What Linaw can't measure,
 * Your data and privacy and the map preview are form sheets.
 */

import React from 'react';
import { View } from 'react-native';
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { useNavigation, type NavigationProp, type NavigatorScreenParams } from '@react-navigation/native';
import { AssessmentFlowScreen } from '../../screens/AssessmentFlow/AssessmentFlowScreen';
import { SpeciesScreen } from '../../screens/SpeciesScreen/SpeciesScreen';
import { FishDetailScreen } from '../../screens/SpeciesScreen/FishDetailScreen';
import { HistoryScreen } from '../../screens/SurveyHistoryScreen/HistoryScreen';
import { SurveyDetailScreen } from '../../screens/SurveyHistoryScreen/SurveyDetailScreen';
import { HomeScreen } from '../../screens/HomeScreen/HomeScreen';
import { OnboardingScreen } from '../../screens/OnboardingScreen/OnboardingScreen';
import { PhotoTipsScreen } from '../../screens/PhotoTipsScreen/PhotoTipsScreen';
import { SettingsScreen } from '../../screens/SettingsScreen/SettingsScreen';
import { CantMeasureScreen } from '../../screens/SettingsScreen/CantMeasureScreen';
import { PrivacyScreen } from '../../screens/SettingsScreen/PrivacyScreen';
import { AuthScreen } from '../../screens/AuthScreen/AuthScreen';
import { MapScreen } from '../../screens/MapScreen/MapScreen';
import { MapPreviewScreen } from '../../screens/MapScreen/MapPreviewScreen';
import { OfflineAreasScreen } from '../../screens/MapScreen/OfflineAreasScreen';
import { useSavedAreasSummary } from '../../screens/MapScreen/useSavedAreasSummary';
import type { SurveyMapPoint } from '../../services/map/surveyMapPoints';
import { createStyles, haptics, radius, useTheme } from '../../theme';
import { useAuthState } from '../auth/AuthProvider';
import { FloatingTabBar, TAB_META } from './FloatingTabBar';
import { PROMINENT_CAPTURE, USE_NATIVE_TABS } from './tabBar';

export type MainTabParamList = {
  Home: undefined;
  Map: undefined;
  /** Never shown: pressing it opens Assessment. */
  Capture: undefined;
  History: undefined;
  Fish: undefined;
};

export type AppStackParamList = {
  Tabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Assessment: undefined;
  Settings: undefined;
  FishDetail: { speciesId: string };
  /** "How Linaw works": the onboarding guide, reopened from Home or Settings. */
  Guide: undefined;
  PhotoTips: undefined;
  CantMeasure: undefined;
  Privacy: undefined;
  SignInAgain: undefined;
  SurveyDetail: { surveyId: string };
  MapPreview: { point: SurveyMapPoint };
  SavedAreas: undefined;
};

/** Navigation from any screen in the signed-in app: a tab name switches tabs, a stack name opens over them. */
export type AppNavigation = NavigationProp<AppStackParamList & MainTabParamList>;
export const useAppNavigation = () => useNavigation<AppNavigation>();

const Stack = createNativeStackNavigator<AppStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const NativeTab = createNativeBottomTabNavigator<MainTabParamList>();

/* ---------- Tab screens (no props, so either tab navigator can host them) ---------- */

function HomeTab() {
  const nav = useAppNavigation();
  return (
    <HomeScreen
      onStart={() => nav.navigate('Assessment')}
      onPhotoTips={() => nav.navigate('PhotoTips')}
      onGuide={() => nav.navigate('Guide')}
      onSettings={() => nav.navigate('Settings')}
      onOpenSurvey={surveyId => nav.navigate('SurveyDetail', { surveyId })}
      onSeeHistory={() => nav.navigate('History')}
      onOpenFish={speciesId => nav.navigate('FishDetail', { speciesId })}
      onSeeFish={() => nav.navigate('Fish')}
    />
  );
}

/** Survey markers; a marker opens the preview sheet. */
function MapTab() {
  const nav = useAppNavigation();
  return (
    <MapScreen
      onOpenPoint={point => nav.navigate('MapPreview', { point })}
      onSavedAreas={() => nav.navigate('SavedAreas')}
    />
  );
}

/** The signed-in account's saved surveys; a row pushes Survey detail. */
function HistoryTab() {
  const nav = useAppNavigation();
  return (
    <HistoryScreen
      onOpen={surveyId => nav.navigate('SurveyDetail', { surveyId })}
      onStartAssessment={() => nav.navigate('Assessment')}
    />
  );
}

function FishTab() {
  const nav = useAppNavigation();
  return <SpeciesScreen onOpen={speciesId => nav.navigate('FishDetail', { speciesId })} />;
}

/** Capture's tab never shows: its press opens the assessment instead. */
function CaptureTab() {
  const s = useStyles();
  return <View style={s.blank} />;
}

/* ---------- Tab navigators ---------- */

const renderFloatingTabBar = (props: BottomTabBarProps) => <FloatingTabBar {...props} />;

/** Android and iOS before 26: Linaw's floating bar. */
function FloatingTabs(): React.ReactElement {
  return (
    <Tab.Navigator
      tabBar={renderFloatingTabBar}
      screenOptions={{
        headerShown: false,
        // Tabs are peers: no slide (motion §frequency).
        animation: 'none',
        lazy: true,
      }}
    >
      <Tab.Screen name="Home" component={HomeTab} options={{ title: TAB_META.Home.label }} />
      <Tab.Screen name="Map" component={MapTab} options={{ title: TAB_META.Map.label }} />
      <Tab.Screen
        name="Capture"
        component={CaptureTab}
        listeners={({ navigation }) => ({
          tabPress: event => {
            event.preventDefault();
            navigation.getParent<NavigationProp<AppStackParamList>>()?.navigate('Assessment');
          },
        })}
      />
      <Tab.Screen name="History" component={HistoryTab} options={{ title: TAB_META.History.label }} />
      <Tab.Screen name="Fish" component={FishTab} options={{ title: TAB_META.Fish.label }} />
    </Tab.Navigator>
  );
}

/** iOS 26+: the system tab bar (Liquid Glass), tinted Lagoon. SF Symbols, filled when active. */
function NativeTabs(): React.ReactElement {
  const { colors } = useTheme();
  const capture = (
    <NativeTab.Screen
      key="Capture"
      name="Capture"
      component={CaptureTab}
      options={{
        title: 'Capture',
        tabBarRole: PROMINENT_CAPTURE ? 'prominent' : undefined,
        tabBarSelectionEnabled: false,
        tabBarIcon: { type: 'sfSymbol', name: 'camera.fill' },
      }}
      listeners={({ navigation }) => ({
        // Selection is off, so the press arrives here instead of switching tabs.
        // Same light tap as the floating bar's capture disc (haptics §10).
        tabPress: () => {
          haptics.light();
          navigation.getParent<NavigationProp<AppStackParamList>>()?.navigate('Assessment');
        },
      })}
    />
  );
  return (
    <NativeTab.Navigator
      screenOptions={{
        headerShown: false,
        lazy: true,
        tabBarActiveTintColor: colors.accent,
      }}
    >
      <NativeTab.Screen
        name="Home"
        component={HomeTab}
        options={{ title: 'Home', lazy: false, tabBarIcon: ({ focused }) => ({ type: 'sfSymbol', name: focused ? 'house.fill' : 'house' }) }}
      />
      <NativeTab.Screen
        name="Map"
        component={MapTab}
        options={{ title: 'Map', tabBarIcon: ({ focused }) => ({ type: 'sfSymbol', name: focused ? 'map.fill' : 'map' }) }}
      />
      {/* In the middle of the bar on iOS 26; iOS 27 draws the prominent tab apart, at the end. */}
      {PROMINENT_CAPTURE ? null : capture}
      <NativeTab.Screen
        name="History"
        component={HistoryTab}
        options={{ title: 'History', tabBarIcon: { type: 'sfSymbol', name: 'clock.arrow.circlepath' } }}
      />
      <NativeTab.Screen
        name="Fish"
        component={FishTab}
        options={{ title: 'Fish', tabBarIcon: ({ focused }) => ({ type: 'sfSymbol', name: focused ? 'fish.fill' : 'fish' }) }}
      />
      {PROMINENT_CAPTURE ? capture : null}
    </NativeTab.Navigator>
  );
}

const Tabs = USE_NATIVE_TABS ? NativeTabs : FloatingTabs;

/* ---------- Stack routes ---------- */

const AssessmentRoute = ({ navigation }: NativeStackScreenProps<AppStackParamList, 'Assessment'>) => (
  <AssessmentFlowScreen onClose={() => navigation.goBack()} onPhotoTips={() => navigation.navigate('PhotoTips')} />
);

const SettingsRoute = ({ navigation }: NativeStackScreenProps<AppStackParamList, 'Settings'>) => (
  <SettingsScreen
    onBack={() => navigation.goBack()}
    onSignInAgain={() => navigation.navigate('SignInAgain')}
    onPhotoTips={() => navigation.navigate('PhotoTips')}
    onGuide={() => navigation.navigate('Guide')}
    onCantMeasure={() => navigation.navigate('CantMeasure')}
    onPrivacy={() => navigation.navigate('Privacy')}
    onSavedAreas={() => navigation.navigate('SavedAreas')}
    savedAreasSummary={useSavedAreasSummary()}
  />
);

const FishDetailRoute = ({ navigation, route }: NativeStackScreenProps<AppStackParamList, 'FishDetail'>) => (
  <FishDetailScreen speciesId={route.params.speciesId} onBack={() => navigation.goBack()} />
);

const GuideRoute = ({ navigation }: NativeStackScreenProps<AppStackParamList, 'Guide'>) => (
  <OnboardingScreen mode="guide" onDone={() => navigation.goBack()} />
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

const MapPreviewRoute = ({ navigation, route }: NativeStackScreenProps<AppStackParamList, 'MapPreview'>) => (
  <MapPreviewScreen
    point={route.params.point}
    onViewSurvey={() => {
      // The sheet closes first, then Survey detail pushes over the tabs.
      navigation.goBack();
      navigation.navigate('SurveyDetail', { surveyId: route.params.point.id });
    }}
  />
);

const SavedAreasRoute = () => <OfflineAreasScreen />;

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
  sheetCornerRadius: radius.hero,
} as const;

export const MainNavigator = (): React.ReactElement => {
  const { colors } = useTheme();
  /** Pushed screens with a system header: paper ground, Lagoon back button, no hairline. */
  const header = {
    headerShown: true,
    headerBackTitle: 'Back',
    headerShadowVisible: false,
    headerStyle: { backgroundColor: colors.bg },
    headerTintColor: colors.accent,
    headerTitleStyle: { color: colors.ink },
  } as const;
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="Tabs" component={Tabs} />
      <Stack.Screen name="Assessment" component={AssessmentRoute} options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="Settings" component={SettingsRoute} />
      <Stack.Screen name="FishDetail" component={FishDetailRoute} />
      <Stack.Screen name="Guide" component={GuideRoute} options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="PhotoTips" component={PhotoTipsRoute} options={SHEET} />
      <Stack.Screen name="CantMeasure" component={CantMeasureRoute} options={SHEET} />
      <Stack.Screen name="Privacy" component={PrivacyRoute} options={SHEET} />
      <Stack.Screen name="SignInAgain" component={SignInAgainRoute} />
      <Stack.Screen name="SurveyDetail" component={SurveyDetailRoute} options={{ ...header, title: 'Survey' }} />
      <Stack.Screen name="MapPreview" component={MapPreviewRoute} options={SHEET} />
      <Stack.Screen name="SavedAreas" component={SavedAreasRoute} options={{ ...header, title: 'Saved areas' }} />
    </Stack.Navigator>
  );
};

const useStyles = createStyles(t => ({
  blank: { flex: 1, backgroundColor: t.colors.bg },
}));
