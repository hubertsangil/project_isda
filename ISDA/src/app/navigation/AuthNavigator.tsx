/**
 * AuthNavigator - signed-out flow: sign in / create account, and the
 * reset-password request pushed on top.
 */

import React from 'react';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { AuthScreen } from '../../screens/AuthScreen/AuthScreen';
import { ForgotPasswordScreen } from '../../screens/AuthScreen/ForgotPasswordScreen';

export type AuthStackParamList = {
  Auth: undefined;
  ForgotPassword: { email?: string };
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

const AuthRoute = ({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Auth'>): React.ReactElement => (
  <AuthScreen onForgotPassword={email => navigation.navigate('ForgotPassword', { email })} />
);

const ForgotPasswordRoute = ({
  navigation,
  route,
}: NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>): React.ReactElement => (
  <ForgotPasswordScreen initialEmail={route.params?.email} onDone={() => navigation.goBack()} />
);

export const AuthNavigator = (): React.ReactElement => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Auth" component={AuthRoute} />
    <Stack.Screen name="ForgotPassword" component={ForgotPasswordRoute} />
  </Stack.Navigator>
);
