/**
 * Linaw app root: theme, safe areas, navigation and auth routing.
 * The component gallery stays reachable in src/screens/ComponentGallery for
 * design-system checks.
 *
 * @format
 */
import React, { useEffect, useMemo } from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DarkTheme, DefaultTheme, NavigationContainer, type Theme as NavigationTheme } from '@react-navigation/native';
import { ThemeProvider, useTheme } from './src/theme';
import { AuthProvider } from './src/app/auth/AuthProvider';
import { RootNavigator } from './src/app/navigation/RootNavigator';
import { cleanUpCapturePhotos } from './src/services/capture/cleanUp';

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

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  // Remove photos left by an unsaved or interrupted capture (#90).
  useEffect(() => {
    cleanUpCapturePhotos();
  }, []);
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <AuthProvider>
          <Navigation>
            <RootNavigator />
          </Navigation>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
