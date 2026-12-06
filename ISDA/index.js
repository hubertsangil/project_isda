/**
 * @format
 */

// Must load first: React Native's built-in URL has read-only properties, and
// supabase-js assigns `url.protocol` while creating its client.
import 'react-native-url-polyfill/auto';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
