/**
 * Linaw app root: theme, safe areas, navigation and auth routing.
 * The component gallery stays reachable in src/screens/ComponentGallery for
 * design-system checks.
 *
 * @format
 */
import React, { useEffect } from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { ThemeProvider } from './src/theme';
import { AuthProvider } from './src/app/auth/AuthProvider';
import { RootNavigator } from './src/app/navigation/RootNavigator';
import { cleanUpCapturePhotos } from './src/services/capture/cleanUp';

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
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
