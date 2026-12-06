/**
 * AuthProvider - starts the auth service once and exposes its state.
 * Screens read the active account from here instead of asking the network.
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
} from 'react';
import {
  authService as defaultService,
  type AuthService,
  type AuthState,
} from '../../services/AuthService';

const AuthContext = createContext<AuthService>(defaultService);

export function AuthProvider({
  service = defaultService,
  children,
}: {
  service?: AuthService;
  children: React.ReactNode;
}): React.ReactElement {
  useEffect(() => {
    service.start();
    return () => service.stop();
  }, [service]);

  return (
    <AuthContext.Provider value={service}>{children}</AuthContext.Provider>
  );
}

export function useAuthService(): AuthService {
  return useContext(AuthContext);
}

export function useAuthState(): AuthState {
  const service = useAuthService();
  return useSyncExternalStore(
    listener => service.subscribe(listener),
    () => service.getState(),
  );
}
