/**
 * MainNavigator - Main App Navigation (Post-Auth)
 * Bottom tab navigator for main app screens
 */

import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CaptureScreen } from '../../screens/CaptureScreen/CaptureScreen';
import { SurveyListScreen } from '../../screens/SurveyListScreen/SurveyListScreen';
import { MapScreen } from '../../screens/MapScreen/MapScreen';
import { SettingsScreen } from '../../screens/SettingsScreen/SettingsScreen';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Capture Stack
const CaptureStack = (): React.ReactElement => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Capture" component={CaptureScreen} />
    </Stack.Navigator>
  );
};

// Survey List Stack
const SurveyListStack = (): React.ReactElement => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SurveyList" component={SurveyListScreen} />
    </Stack.Navigator>
  );
};

// Map Stack
const MapStack = (): React.ReactElement => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Map" component={MapScreen} />
    </Stack.Navigator>
  );
};

// Settings Stack
const SettingsStack = (): React.ReactElement => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </Stack.Navigator>
  );
};

export const MainNavigator = (): React.ReactElement => {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;
          if (route.name === 'Capture') {
            iconName = focused ? 'camera' : 'camera-outline';
          } else if (route.name === 'Surveys') {
            iconName = focused ? 'folder' : 'folder-outline';
          } else if (route.name === 'Map') {
            iconName = focused ? 'map-marker' : 'map-marker-outline';
          } else {
            iconName = focused ? 'cog' : 'cog-outline';
          }
          return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
        },
        // Accent = active state; inactive tabs stay slate (no light grey in sunlight).
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.slate,
        // Bars float; the material separates, so no hairline on top.
        tabBarStyle: { backgroundColor: colors.bg, borderTopWidth: 0 },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Capture" component={CaptureStack} options={{ title: 'Capture' }} />
      <Tab.Screen name="Surveys" component={SurveyListStack} options={{ title: 'Surveys' }} />
      <Tab.Screen name="Map" component={MapStack} options={{ title: 'Map' }} />
      <Tab.Screen name="Settings" component={SettingsStack} options={{ title: 'Settings' }} />
    </Tab.Navigator>
  );
};