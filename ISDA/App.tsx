/**
 * Linaw app root.
 *
 * Until navigation is wired up, the root shows the component gallery so the
 * design-system kit can be checked on a device in light and dark.
 *
 * @format
 */
import React from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from './src/theme';
import { ComponentGalleryScreen } from './src/screens/ComponentGallery/ComponentGalleryScreen';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <ComponentGalleryScreen />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
