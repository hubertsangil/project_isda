/**
 * Linaw app root: theme, safe areas, navigation and auth routing.
 * The component gallery stays reachable in src/screens/ComponentGallery for
 * design-system checks.
 *
 * @format
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DarkTheme, DefaultTheme, NavigationContainer, type Theme as NavigationTheme } from '@react-navigation/native';
import { navigationFonts, ThemeProvider, useTheme } from './src/theme';
import { AuthProvider, useAuthState } from './src/app/auth/AuthProvider';
import { LaunchSplash } from './src/components/LaunchSplash';
import { RootNavigator } from './src/app/navigation/RootNavigator';
import { cleanUpCapturePhotos } from './src/services/capture/cleanUp';
import { loadAppearancePreference } from './src/services/preferences/appearancePreference';

/**
 * React Navigation paints scenes, cards and headers from its own theme, which
 * defaults to light grey and white. Give it Linaw's paper ground so nothing
 * lighter shows between screens while they move (dark mode included).
 */
function Navigation({ children }: { children: React.ReactNode }) {
  const { scheme, colors } = useTheme();
  const theme = useMemo<NavigationTheme>(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      fonts: navigationFonts,
      colors: {
        ...base.colors,
        primary: colors.accent,
        background: colors.bg,
        card: colors.bg,
        text: colors.ink,
        border: colors.hairline,
        notification: colors.destructive,
      },
    };
  }, [scheme, colors]);
  return <NavigationContainer theme={theme}>{children}</NavigationContainer>;
}

/** Status bar text follows Linaw's scheme, which Settings → Appearance can pin. */
function ThemedStatusBar() {
  const { scheme } = useTheme();
  return <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />;
}

/**
 * The animated launch hand-off, over everything until the account is open
 * and the appearance choice is applied (then it fades and unmounts).
 */
function Launch({ appearanceReady }: { appearanceReady: boolean }) {
  const auth = useAuthState();
  const [done, setDone] = useState(false);
  const finish = useCallback(() => setDone(true), []);
  if (done) return null;
  return <LaunchSplash ready={appearanceReady && auth.status !== 'loading'} onDone={finish} />;
}

function App() {
  const [appearanceReady, setAppearanceReady] = useState(false);
  useEffect(() => {
    // Remove photos left by an unsaved or interrupted capture (#90).
    cleanUpCapturePhotos();
    // Apply Settings → Appearance (Light, Dark or Match phone) as early as we can.
    loadAppearancePreference().finally(() => setAppearanceReady(true));
  }, []);
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ThemedStatusBar />
        <AuthProvider>
          <Navigation>
            <RootNavigator />
          </Navigation>
          <Launch appearanceReady={appearanceReady} />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
