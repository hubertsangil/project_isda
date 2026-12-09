/**
 * AuthNavigator - signed-out flow (states-navigation: first run is a stack):
 * Welcome (the "How Linaw works" onboarding) → Create account / Sign in →
 * Forgot password.
 */

import React, { useEffect } from 'react';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { AuthScreen } from '../../screens/AuthScreen/AuthScreen';
import { ForgotPasswordScreen } from '../../screens/AuthScreen/ForgotPasswordScreen';
import { OnboardingScreen } from '../../screens/OnboardingScreen/OnboardingScreen';
import { useAuthState } from '../auth/AuthProvider';

export type AuthStackParamList = {
  Welcome: undefined;
  Auth: { signUp?: boolean } | undefined;
  ForgotPassword: { email?: string };
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

const WelcomeRoute = ({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Welcome'>): React.ReactElement => {
  const state = useAuthState();
  const hasNotice = state.status === 'signedOut' && !!state.notice;
  // An email link that didn't work is explained on the sign-in screen.
  useEffect(() => {
    if (hasNotice) navigation.navigate('Auth', { signUp: false });
  }, [hasNotice, navigation]);
  return (
    <OnboardingScreen
      mode="welcome"
      onCreateAccount={() => navigation.navigate('Auth', { signUp: true })}
      onSignIn={() => navigation.navigate('Auth', { signUp: false })}
    />
  );
};

const AuthRoute = ({
  navigation,
  route,
}: NativeStackScreenProps<AuthStackParamList, 'Auth'>): React.ReactElement => (
  <AuthScreen
    key={route.params?.signUp ? 'signUp' : 'signIn'}
    initialSignUp={route.params?.signUp}
    onForgotPassword={email => navigation.navigate('ForgotPassword', { email })}
  />
);

const ForgotPasswordRoute = ({
  navigation,
  route,
}: NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>): React.ReactElement => (
  <ForgotPasswordScreen initialEmail={route.params?.email} onDone={() => navigation.goBack()} />
);

export const AuthNavigator = (): React.ReactElement => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Welcome" component={WelcomeRoute} />
    <Stack.Screen name="Auth" component={AuthRoute} />
    <Stack.Screen name="ForgotPassword" component={ForgotPasswordRoute} />
  </Stack.Navigator>
);
