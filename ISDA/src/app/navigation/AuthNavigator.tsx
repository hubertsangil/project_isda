/**
 * AuthNavigator - Authentication Flow Navigation
 * Stack navigator for Sign In / Sign Up screens
 */

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { AuthScreen } from '../../screens/AuthScreen/AuthScreen';

const Stack = createStackNavigator();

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