/**
 * AuthNavigator - Authentication Flow Navigation
 * Stack navigator for Sign In / Sign Up screens
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthScreen } from '../../screens/AuthScreen/AuthScreen';

const Stack = createNativeStackNavigator();

export const AuthNavigator = (): React.ReactElement => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Auth" component={AuthScreen} />
    </Stack.Navigator>
  );
};