/**
 * AuthProvider - starts the auth service once and exposes its state.
 * Screens read the active account from here instead of asking the network.
 * Also passes email links (linaw://auth/...) to the service, after the stored
 * account is restored so a link never races the bootstrap.
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
} from 'react';
import { Linking } from 'react-native';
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
    let active = true;
    const started = service.start();
    const handle = (url: string | null | undefined): void => {
      if (url) started.then(() => (active ? service.handleLink(url) : undefined));
    };
    Linking.getInitialURL().then(handle, () => undefined);
    const subscription = Linking.addEventListener('url', ({ url }) => handle(url));
    return () => {
      active = false;
      subscription.remove();
      service.stop();
    };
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
