/**
 * RootNavigator - routes by auth state (DATA_POLICY §1.1).
 * loading → splash, error → retry, signedOut → AuthNavigator, signedIn → MainNavigator,
 * passwordReset (opened from a reset link) → SetNewPasswordScreen.
 */

import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { EmptyState, SceneTransition } from '../../components';
import { createStyles } from '../../theme';
import { useAuthService, useAuthState } from '../auth/AuthProvider';
import { AuthNavigator } from './AuthNavigator';
import { MainNavigator } from './MainNavigator';
import { SetNewPasswordScreen } from '../../screens/AuthScreen/SetNewPasswordScreen';

export function RootNavigator(): React.ReactElement {
  const state = useAuthState();
  const key = state.status === 'signedIn' ? `signedIn:${state.account.userId}` : state.status;
  // Signing in or out fades the new navigator in. No exit: two navigators
  // can't be mounted in one NavigationContainer at once.
  return (
    <SceneTransition sceneKey={key} exit={false}>
      <RootScene />
    </SceneTransition>
  );
}

function RootScene(): React.ReactElement {
  const state = useAuthState();
  const service = useAuthService();
  const s = useStyles();

  switch (state.status) {
    case 'loading':
      return (
        <View
          style={s.center}
          accessibilityLabel="Opening Linaw"
          testID="auth-loading"
        >
          <ActivityIndicator />
        </View>
      );
    case 'error':
      return (
        <View style={s.center} testID="auth-error">
          <EmptyState
            picture="trouble"
            title="Couldn’t open your account"
            message={`${state.message} Your surveys on this phone are safe.`}
            actionLabel="Try again"
            onAction={() => {
              service.start();
            }}
          />
        </View>
      );
    case 'signedOut':
      return <AuthNavigator />;
    case 'passwordReset':
      return <SetNewPasswordScreen email={state.email} />;
    case 'signedIn':
      // Keyed by user so an account switch rebuilds every screen and its state.
      return <MainNavigator key={state.account.userId} />;
  }
}

const useStyles = createStyles(t => ({
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: t.colors.bg,
  },
}));
