/**
 * @format
 */

// Must load first: Hermes has no crypto.getRandomValues, which uuid needs for
// survey ids (#90).
import 'react-native-get-random-values';
// React Native's built-in URL has read-only properties, and
// supabase-js assigns `url.protocol` while creating its client.
import 'react-native-url-polyfill/auto';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { installNativeHaptics } from './src/theme/nativeHaptics';
import { loadHapticsPreference } from './src/services/preferences/hapticsPreference';

installNativeHaptics();
loadHapticsPreference();

AppRegistry.registerComponent(appName, () => App);
