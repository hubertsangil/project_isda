/**
 * Design system v1.0 screens: the How Linaw works guide (onboarding), Home,
 * and Linaw's floating tab bar.
 */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme';
import type { SurveyHistoryItem, SurveyHistorySource } from '../../services/surveyHistoryV2';

jest.mock('@react-navigation/native', () => {
  const { createContext, useEffect } = require('react');
  return {
    NavigationContext: createContext(undefined),
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});
jest.mock('../../services/database', () => ({ getDatabase: jest.fn() }));
jest.mock('../../app/auth/AuthProvider', () => ({
  useAuthState: () => ({ status: 'signedIn', account: { userId: 'owner-a', email: 'a@example.com' } }),
}));

import { OnboardingScreen } from '../OnboardingScreen/OnboardingScreen';
import { HomeScreen, greetingFor } from '../HomeScreen/HomeScreen';
import { FloatingTabBar } from '../../app/navigation/FloatingTabBar';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

jest.setTimeout(20000);

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
// Home's hero keeps moving for as long as it's mounted.
afterEach(() => {
  ReactTestRenderer.act(() => mounted.splice(0).forEach(tree => tree.unmount()));
});

async function render(node: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>{node}</ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  mounted.push(tree);
  return tree;
}
const textOf = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root
    .findAll(n => (n.type as unknown) === 'Text')
    .flatMap(n => [n.props.children].flat(Infinity))
    .filter(c => typeof c === 'string' || typeof c === 'number')
    .join(' ');
const pressable = (tree: ReactTestRenderer.ReactTestRenderer, label: string) =>
  tree.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
const has = (tree: ReactTestRenderer.ReactTestRenderer, label: string) =>
  tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').length > 0;
const press = async (tree: ReactTestRenderer.ReactTestRenderer, label: string) => {
  const node = pressable(tree, label);
  await ReactTestRenderer.act(async () => {
    await node.props.onPress();
  });
};
const progress = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root.find(n => n.props.accessibilityRole === 'progressbar' && n.props.accessibilityValue).props.accessibilityValue.now;

describe('How Linaw works (onboarding)', () => {
  test('welcome: every page in order, from what Linaw does to what it can’t measure, then create an account', async () => {
    const onCreateAccount = jest.fn();
    const onSignIn = jest.fn();
    const tree = await render(<OnboardingScreen mode="welcome" onCreateAccount={onCreateAccount} onSignIn={onSignIn} />);

    expect(textOf(tree)).toContain('Know your water before you stock it.');
    expect(progress(tree)).toBe(1);
    // A returning user can sign in from the first page, and there's no way back from it.
    expect(has(tree, 'I already have an account')).toBe(true);
    expect(has(tree, 'Back')).toBe(false);

    await press(tree, 'See how it works');
    expect(progress(tree)).toBe(2);
    expect(textOf(tree)).toContain('Three steps, about two minutes');
    expect(textOf(tree)).toContain('Add temperature and salinity');
    expect(textOf(tree)).toContain('Defaults are marked Assumed.');
    expect(has(tree, 'I already have an account')).toBe(false);

    await press(tree, 'Next');
    expect(textOf(tree)).toContain('Take a photo Linaw can read');
    expect(textOf(tree)).toContain('Tilt down about 40°');

    await press(tree, 'Next');
    expect(textOf(tree)).toContain('Five fish, ranked for your water');
    for (const name of ['Tilapia', 'Bangus', 'Hito', 'Dalag', 'Carpa']) expect(textOf(tree)).toContain(name);

    await press(tree, 'Next');
    expect(progress(tree)).toBe(5);
    const limits = textOf(tree);
    expect(limits).toContain('A guide, not a lab test');
    expect(limits).toContain('Dissolved oxygen');
    expect(limits).toContain('MAO or BFAR officer');
    expect(limits).toContain('Works without signal');
    expect(limits).toContain('never includes photos');
    expect(has(tree, 'Skip')).toBe(false);

    await press(tree, 'Create account');
    expect(onCreateAccount).toHaveBeenCalledTimes(1);
    await press(tree, 'I already have an account');
    expect(onSignIn).toHaveBeenCalledTimes(1);
  });

  test('welcome: Back returns a page; Skip goes to the limits, never past them', async () => {
    const tree = await render(<OnboardingScreen mode="welcome" />);
    await press(tree, 'See how it works');
    await press(tree, 'Back');
    expect(progress(tree)).toBe(1);
    await press(tree, 'Skip');
    expect(progress(tree)).toBe(5);
    expect(textOf(tree)).toContain('A guide, not a lab test');
    expect(has(tree, 'Create account')).toBe(true);
  });

  test('guide: reopened from Home or Settings, it closes at any page and ends on Done', async () => {
    const onDone = jest.fn();
    const tree = await render(<OnboardingScreen mode="guide" onDone={onDone} />);
    expect(has(tree, 'I already have an account')).toBe(false);
    await press(tree, 'Close');
    expect(onDone).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 4; i += 1) await press(tree, i === 0 ? 'See how it works' : 'Next');
    expect(has(tree, 'Create account')).toBe(false);
    await press(tree, 'Done');
    expect(onDone).toHaveBeenCalledTimes(2);
  });
});

const item = (n: number, extra: Partial<SurveyHistoryItem> = {}): SurveyHistoryItem => ({
  id: `s-${n}`,
  capturedAt: '2026-12-01T01:00:00.000Z',
  waterBodyType: 'pond',
  photoStatus: 'present',
  photoUri: null,
  syncState: 'never',
  restored: false,
  top: { speciesId: 'tilapia_nile', name: 'Tilapia', suitability: 'highly' },
  allUnsuitable: false,
  ...extra,
});

const sourceWith = (items: SurveyHistoryItem[]): SurveyHistorySource => ({
  list: jest.fn(async () => ({ items })),
  detail: jest.fn(),
  updateNotes: jest.fn(),
  dismissSupersededNotes: jest.fn(),
  deleteSurvey: jest.fn(),
});

const homeProps = () => ({
  onStart: jest.fn(),
  onPhotoTips: jest.fn(),
  onGuide: jest.fn(),
  onSettings: jest.fn(),
  onOpenSurvey: jest.fn(),
  onSeeHistory: jest.fn(),
  onOpenFish: jest.fn(),
  onSeeFish: jest.fn(),
});

describe('Home', () => {
  test('first run: the capture hero starts an assessment and the three steps teach the first check', async () => {
    const props = homeProps();
    const tree = await render(<HomeScreen {...props} source={sourceWith([])} now={() => new Date(2026, 11, 8, 7, 30)} />);
    const text = textOf(tree);
    expect(text).toContain('Good morning');
    expect(text).toContain('Which fish suit your water?');
    expect(text).toContain('Your first check');
    expect(text).toContain('Photograph the water');
    expect(text).not.toContain('Latest checks');

    await press(tree, 'Check your water, start assessment');
    expect(props.onStart).toHaveBeenCalledTimes(1);
    // The header's "?" and the first-check card's link both open the guide.
    const guideButtons = tree.root.findAll(n => n.props.accessibilityLabel === 'How Linaw works' && typeof n.props.onPress === 'function');
    expect(guideButtons.length).toBeGreaterThanOrEqual(2);
    await ReactTestRenderer.act(async () => guideButtons[0].props.onPress());
    expect(props.onGuide).toHaveBeenCalledTimes(1);
    await press(tree, 'Settings');
    expect(props.onSettings).toHaveBeenCalledTimes(1);
    await press(tree, 'Photo tips');
    expect(props.onPhotoTips).toHaveBeenCalledTimes(1);
    await press(tree, 'Dalag, Striped Snakehead');
    expect(props.onOpenFish).toHaveBeenCalledWith('snakehead_striped');
    await press(tree, 'See all fish');
    expect(props.onSeeFish).toHaveBeenCalledTimes(1);
  });

  test('with surveys: the latest three, each with its best match, open their survey', async () => {
    const props = homeProps();
    const items = [
      item(1),
      item(2, { waterBodyType: 'river', top: { name: 'Bangus', suitability: 'moderately' } }),
      item(3, { allUnsuitable: true, top: { speciesId: 'catfish_african', name: 'Hito', suitability: 'unsuitable' } }),
      item(4),
    ];
    const tree = await render(<HomeScreen {...props} source={sourceWith(items)} />);
    const text = textOf(tree);
    expect(text).toContain('Latest checks');
    expect(text).not.toContain('Your first check');
    expect(text).toContain('Tilapia · Highly suitable');
    expect(text).toContain('Bangus · Moderately suitable');
    expect(text).toContain('None suit these conditions');
    const rows = tree.root.findAll(n => n.props.accessibilityHint === 'Opens the survey' && typeof n.props.onPress === 'function');
    expect(rows).toHaveLength(3);

    const row = rows.find(n => /^Bangus/.test(n.props.accessibilityLabel ?? ''))!;
    await ReactTestRenderer.act(async () => row.props.onPress());
    expect(props.onOpenSurvey).toHaveBeenCalledWith('s-2');
    await press(tree, 'See all surveys');
    expect(props.onSeeHistory).toHaveBeenCalledTimes(1);
  });

  test('greeting follows the clock', () => {
    expect(greetingFor(new Date(2026, 0, 1, 6))).toBe('Good morning');
    expect(greetingFor(new Date(2026, 0, 1, 13))).toBe('Good afternoon');
    expect(greetingFor(new Date(2026, 0, 1, 20))).toBe('Good evening');
  });
});

describe('Floating tab bar', () => {
  const routes = ['Home', 'Map', 'Capture', 'History', 'Fish'].map(name => ({ key: `${name}-key`, name }));
  const barProps = (index: number, emit = jest.fn(() => ({ defaultPrevented: false }))) => ({
    state: { index, routes, key: 'tabs', routeNames: routes.map(r => r.name), history: [], type: 'tab', stale: false, preloadedRouteKeys: [] },
    descriptors: Object.fromEntries(routes.map(r => [r.key, { options: {} }])),
    navigation: { emit, navigate: jest.fn() },
    insets: { top: 47, bottom: 34, left: 0, right: 0 },
  });

  test('four labelled tabs, the active one marked selected, and the Capture tab in the middle', async () => {
    const props = barProps(1);
    const tree = await render(<FloatingTabBar {...(props as unknown as BottomTabBarProps)} />);
    const tabs = tree.root.findAll(n => n.props.accessibilityRole === 'tab' && typeof n.props.onPress === 'function' && n.props.scaleTo === undefined);
    expect(tabs.map(t => t.props.accessibilityLabel)).toEqual(['Home', 'Map', 'History', 'Fish']);
    expect(tabs.map(t => t.props.accessibilityState.selected)).toEqual([false, true, false, false]);
    const capture = pressable(tree, 'Start assessment');
    expect(capture.props.accessibilityRole).toBe('button');
    // Capture sits between Map and History.
    const order = tree.root
      // Skip the PressableScale wrappers (they have `scaleTo`): it forwards the same props to its Pressable.
      .findAll(n => typeof n.props.onPress === 'function' && n.props.scaleTo === undefined && (n.props.accessibilityRole === 'tab' || n.props.accessibilityLabel === 'Start assessment'))
      .map(n => n.props.accessibilityLabel);
    expect(order).toEqual(['Home', 'Map', 'Start assessment', 'History', 'Fish']);
  });

  test('a tab press switches tabs unless a listener takes it; capture leaves the press to its listener', async () => {
    const emit = jest.fn(() => ({ defaultPrevented: false }));
    const props = barProps(0, emit);
    const tree = await render(<FloatingTabBar {...(props as unknown as BottomTabBarProps)} />);
    await press(tree, 'History');
    expect(emit).toHaveBeenLastCalledWith({ type: 'tabPress', target: 'History-key', canPreventDefault: true });
    expect(props.navigation.navigate).toHaveBeenLastCalledWith('History', undefined);

    emit.mockReturnValueOnce({ defaultPrevented: true });
    await press(tree, 'Start assessment');
    expect(emit).toHaveBeenLastCalledWith({ type: 'tabPress', target: 'Capture-key', canPreventDefault: true });
    expect(props.navigation.navigate).toHaveBeenCalledTimes(1);

    // The tab already showing doesn't navigate again.
    await press(tree, 'Home');
    expect(props.navigation.navigate).toHaveBeenCalledTimes(1);
  });
});
