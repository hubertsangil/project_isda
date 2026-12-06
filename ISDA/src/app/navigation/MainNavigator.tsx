/**
 * MainNavigator - Main App Navigation (Post-Auth)
 * Five-tab bottom navigator per PRD §8: Capture, Surveys, Map, Species, Settings.
 * Unimplemented destinations render an explicit "Not implemented yet" state.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { CaptureScreen } from '../../screens/CaptureScreen/CaptureScreen';
import { SettingsScreen } from '../../screens/SettingsScreen/SettingsScreen';
import { AuthScreen } from '../../screens/AuthScreen/AuthScreen';
import { useAuthState } from '../auth/AuthProvider';
import { EmptyState } from '../../components/EmptyState';
import { Icon, type IconName } from '../../components/Icon';
import { useTheme } from '../../theme';

export type MainTabParamList = {
  Capture: undefined;
  Surveys: undefined;
  Map: undefined;
  Species: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator();

function NotImplementedScreen({
  title,
  detail,
  icon,
}: {
  title: string;
  detail: string;
  icon: IconName;
}): React.ReactElement {
  const { colors } = useTheme();
  return (
    <View style={[styles.placeholder, { backgroundColor: colors.bg }]}>
      <View style={styles.iconWrap}>
        <Icon name={icon} size={32} color="slate" />
      </View>
      <EmptyState
        title={`${title} — Not implemented yet`}
        message={detail}
      />
    </View>
  );
}

const SurveysPlaceholder = (): React.ReactElement => (
  <NotImplementedScreen
    title="Surveys"
    detail="Saved survey history and detail views are tracked under REC-01 and REC-02."
    icon="folder"
  />
);

const MapPlaceholder = (): React.ReactElement => (
  <NotImplementedScreen
    title="Map"
    detail="Offline GIS map markers and region caching are tracked under MAP-01–MAP-05."
    icon="location"
  />
);

const SpeciesPlaceholder = (): React.ReactElement => (
  <NotImplementedScreen
    title="Species"
    detail="Offline aquaculture species profiles are tracked under PROF-01."
    icon="species"
  />
);

type SettingsStackParamList = { SettingsHome: undefined; SignInAgain: undefined };
const SettingsStackNav = createNativeStackNavigator<SettingsStackParamList>();

const SettingsHome = ({
  navigation,
}: NativeStackScreenProps<SettingsStackParamList, 'SettingsHome'>): React.ReactElement => (
  <SettingsScreen onSignInAgain={() => navigation.navigate('SignInAgain')} />
);

/** DATA_POLICY §1.4: from cloud paused, sign in online to resume backup. */
const SignInAgain = ({
  navigation,
}: NativeStackScreenProps<SettingsStackParamList, 'SignInAgain'>): React.ReactElement => {
  const state = useAuthState();
  const email = state.status === 'signedIn' ? state.account.email : '';
  return <AuthScreen reauthEmail={email} onDone={() => navigation.goBack()} />;
};

const SettingsStack = (): React.ReactElement => (
  <SettingsStackNav.Navigator screenOptions={{ headerShown: false }}>
    <SettingsStackNav.Screen name="SettingsHome" component={SettingsHome} />
    <SettingsStackNav.Screen name="SignInAgain" component={SignInAgain} />
  </SettingsStackNav.Navigator>
);

const CaptureStack = (): React.ReactElement => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="CaptureHome" component={CaptureScreen} />
  </Stack.Navigator>
);

const TAB_ICONS: Record<keyof MainTabParamList, IconName> = {
  Capture: 'camera',
  Surveys: 'folder',
  Map: 'location',
  Species: 'species',
  Settings: 'settings',
};

export const MainNavigator = (): React.ReactElement => {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => (
          <Icon name={TAB_ICONS[route.name]} size={size} tint={color} />
        ),
        // Accent = active state; inactive tabs stay slate (no light grey in sunlight).
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.slate,
        // Bars float; the material separates, so no hairline on top.
        tabBarStyle: { backgroundColor: colors.bg, borderTopWidth: 0 },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Capture" component={CaptureStack} options={{ title: 'Capture' }} />
      <Tab.Screen name="Surveys" component={SurveysPlaceholder} options={{ title: 'Surveys' }} />
      <Tab.Screen name="Map" component={MapPlaceholder} options={{ title: 'Map' }} />
      <Tab.Screen name="Species" component={SpeciesPlaceholder} options={{ title: 'Species' }} />
      <Tab.Screen name="Settings" component={SettingsStack} options={{ title: 'Settings' }} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  iconWrap: {
    alignItems: 'center',
    marginBottom: 12,
  },
});
