/**
 * The signed-in navigator with the floating tab bar (Android, iOS before 26):
 * Home · Map · Capture · History · Fish, where Capture opens the assessment
 * instead of a page, and Settings, a fish and the guide open over the tabs.
 * Screens are stand-ins: routing is what this test checks.
 */
import React from 'react';
import { Platform } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { ThemeProvider } from '../../../theme';

type Handlers = Record<string, unknown>;

/** A stand-in screen: its name, and a button per handler prop ("Home: onSettings"). */
function mockScreen(name: string) {
  return (props: Handlers) => {
    const { Pressable: P, Text: T, View: V } = require('react-native');
    return (
      <V>
        <T>{`${name} screen`}</T>
        {Object.entries(props)
          .filter(([, value]) => typeof value === 'function')
          .map(([key, value]) => (
            <P key={key} accessibilityLabel={`${name}: ${key}`} onPress={() => (value as (arg?: string) => void)('milkfish')} />
          ))}
      </V>
    );
  };
}

jest.mock('../../../screens/HomeScreen/HomeScreen', () => ({ HomeScreen: mockScreen('Home') }));
jest.mock('../../../screens/MapScreen/MapScreen', () => ({ MapScreen: mockScreen('Map') }));
jest.mock('../../../screens/SurveyHistoryScreen/HistoryScreen', () => ({ HistoryScreen: mockScreen('History') }));
jest.mock('../../../screens/SurveyHistoryScreen/SurveyDetailScreen', () => ({ SurveyDetailScreen: mockScreen('Survey') }));
jest.mock('../../../screens/SpeciesScreen/SpeciesScreen', () => ({ SpeciesScreen: mockScreen('Fish') }));
jest.mock('../../../screens/SpeciesScreen/FishDetailScreen', () => ({ FishDetailScreen: mockScreen('Fish page') }));
jest.mock('../../../screens/AssessmentFlow/AssessmentFlowScreen', () => ({ AssessmentFlowScreen: mockScreen('Assessment') }));
jest.mock('../../../screens/OnboardingScreen/OnboardingScreen', () => ({ OnboardingScreen: mockScreen('Guide') }));
jest.mock('../../../screens/PhotoTipsScreen/PhotoTipsScreen', () => ({ PhotoTipsScreen: mockScreen('Photo tips') }));
jest.mock('../../../screens/SettingsScreen/SettingsScreen', () => ({ SettingsScreen: mockScreen('Settings') }));
jest.mock('../../../screens/SettingsScreen/CantMeasureScreen', () => ({ CantMeasureScreen: mockScreen('Cant measure') }));
jest.mock('../../../screens/SettingsScreen/PrivacyScreen', () => ({ PrivacyScreen: mockScreen('Privacy') }));
jest.mock('../../../screens/AuthScreen/AuthScreen', () => ({ AuthScreen: mockScreen('Auth') }));
jest.mock('../../../screens/MapScreen/MapPreviewScreen', () => ({ MapPreviewScreen: mockScreen('Map preview') }));
jest.mock('../../../screens/MapScreen/OfflineAreasScreen', () => ({ OfflineAreasScreen: mockScreen('Saved areas') }));
jest.mock('../../../screens/MapScreen/useSavedAreasSummary', () => ({ useSavedAreasSummary: () => 'None' }));
jest.mock('../../auth/AuthProvider', () => ({
  useAuthState: () => ({ status: 'signedIn', account: { userId: 'owner-a', email: 'a@example.com' } }),
}));

import { MainNavigator } from '../MainNavigator';
import { USE_NATIVE_TABS } from '../tabBar';

jest.setTimeout(30000);

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

let mounted: ReactTestRenderer.ReactTestRenderer | null = null;
afterEach(async () => {
  // Unmount inside act so the navigators' pending updates finish before Jest tears down.
  await ReactTestRenderer.act(async () => {
    mounted?.unmount();
  });
  mounted = null;
});

async function renderApp() {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>
          <NavigationContainer>
            <MainNavigator />
          </NavigationContainer>
        </ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  mounted = tree;
  return tree;
}

const textOf = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root
    .findAll(n => (n.type as unknown) === 'Text')
    .flatMap(n => [n.props.children].flat(Infinity))
    .filter(c => typeof c === 'string')
    .join(' | ');
const press = async (tree: ReactTestRenderer.ReactTestRenderer, label: string) => {
  const [node] = tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
  if (!node) throw new Error(`No pressable labelled "${label}". On screen: ${textOf(tree)}`);
  await ReactTestRenderer.act(async () => {
    node.props.onPress();
  });
};

test('the test platform takes the floating bar path', () => {
  // Jest reports an iOS below 26, which is what this suite covers.
  expect(Platform.OS === 'android' || !USE_NATIVE_TABS).toBe(true);
});

test('opens on Home; the Capture tab opens the assessment without leaving the tab', async () => {
  const tree = await renderApp();
  expect(textOf(tree)).toContain('Home screen');
  expect(textOf(tree)).not.toContain('Assessment screen');

  await press(tree, 'Start assessment');
  expect(textOf(tree)).toContain('Assessment screen');
  // The tab under the modal is still Home: Capture is never selected.
  const selected = tree.root
    .findAll(n => n.props.accessibilityRole === 'tab' && typeof n.props.onPress === 'function' && n.props.scaleTo === undefined)
    .filter(n => n.props.accessibilityState?.selected)
    .map(n => n.props.accessibilityLabel);
  expect(selected).toEqual(['Home']);

  await press(tree, 'Assessment: onClose');
  expect(textOf(tree)).not.toContain('Assessment screen');
});

test('tabs switch between Home, Map, History and Fish', async () => {
  const tree = await renderApp();
  for (const tab of ['Map', 'History', 'Fish']) {
    await press(tree, tab);
    expect(textOf(tree)).toContain(`${tab} screen`);
  }
  await press(tree, 'Home');
  expect(textOf(tree)).toContain('Home screen');
});

test('Home opens Settings, the guide and a fish over the tabs; History opens the assessment from its empty state', async () => {
  const tree = await renderApp();
  await press(tree, 'Home: onSettings');
  expect(textOf(tree)).toContain('Settings screen');
  await press(tree, 'Settings: onBack');
  expect(textOf(tree)).not.toContain('Settings screen');

  await press(tree, 'Home: onGuide');
  expect(textOf(tree)).toContain('Guide screen');
  await press(tree, 'Guide: onDone');
  expect(textOf(tree)).not.toContain('Guide screen');

  await press(tree, 'Home: onOpenFish');
  expect(textOf(tree)).toContain('Fish page screen');
  await press(tree, 'Fish page: onBack');

  await press(tree, 'Home: onSeeHistory');
  expect(textOf(tree)).toContain('History screen');
  await press(tree, 'History: onStartAssessment');
  expect(textOf(tree)).toContain('Assessment screen');
});
