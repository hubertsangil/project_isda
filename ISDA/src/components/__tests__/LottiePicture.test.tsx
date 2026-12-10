import React from 'react';
import { AccessibilityInfo } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { NavigationContext } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme';
import { lotties } from '../../assets/lottie';
import { SPECIES_IDS } from '../../theme';
import { PhoneScene, WaterScene } from '../BrandArt';
import { EmptyState } from '../EmptyState';
import { FishIllustration, FishTile } from '../FishIllustration';
import { EMPTY, FISH_LOTTIE, PHONE, WATER, placePhone, placeWater, type EmptyPictureName } from '../lottieLayout';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const mockSetActive = jest.fn();
jest.mock('react-native-reanimated', () => {
  const clock = { setActive: (on: boolean) => mockSetActive(on), isActive: false, callbackId: 1 };
  return { ...jest.requireActual('react-native-reanimated'), useFrameCallback: () => clock };
});

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
async function render(node: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider>
        <ThemeProvider>{node}</ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  mounted.push(tree);
  return tree;
}
const players = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root.findAll(n => (n.type as unknown) === 'SkiaSkottie');
const running = () => mockSetActive.mock.calls.at(-1)?.[0];

beforeEach(() => {
  mockSetActive.mockClear();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
});
afterEach(() => {
  ReactTestRenderer.act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  jest.restoreAllMocks();
});

const water = lotties.water();

test('the water starts where the screen says, at every width', () => {
  for (const width of [320, 390, 820, 1180]) {
    const { scale, x, y } = placeWater(width, 123);
    expect(y + WATER.waterline * scale).toBeCloseTo(123);
    // Water from edge to edge, and past the bottom of the tallest scene (300).
    expect(x).toBeLessThanOrEqual(0);
    expect(x + water.w * scale).toBeGreaterThanOrEqual(width);
    expect(y + water.h * scale).toBeGreaterThanOrEqual(300);
  }
});

test.each(SPECIES_IDS)('%s: the file is the fish grid plus its padding', id => {
  const { w, h } = lotties[id]();
  expect([w, h]).toEqual([240 + FISH_LOTTIE.padX * 2, 120 + FISH_LOTTIE.padY * 2]);
});

test('the phone stands in the middle, with water from edge to edge', () => {
  const { w, h } = lotties.phone();
  expect([w, h]).toEqual([PHONE.width, PHONE.height]);
  // The guide and the primer, on a phone and a tablet.
  for (const [width, height] of [[280, 136], [350, 196], [1140, 240], [1140, 196]]) {
    const { scale, x } = placePhone(width, height);
    expect(x + (w / 2) * scale).toBeCloseTo(width / 2);
    expect(x).toBeLessThanOrEqual(0);
  }
});

test.each(Object.keys(EMPTY.stillFrame) as EmptyPictureName[])('empty state %s: plays, and its still frame is in the file', async name => {
  const { w, h, op } = lotties[`empty-${name}`]();
  expect([w, h]).toEqual([EMPTY.width, EMPTY.height]);
  expect(EMPTY.stillFrame[name]).toBeLessThan(op);
  const tree = await render(<EmptyState picture={name} />);
  expect(players(tree)).toHaveLength(1);
  expect(running()).toBe(true);
});

test('Reduce Motion holds the phone once it has its photo', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const tree = await render(<PhoneScene width={350} height={196} />);
  expect(players(tree)[0].props.frame.value).toBe(PHONE.stillFrame);
  expect(running()).toBe(false);
});

test('an animated scene plays', async () => {
  const tree = await render(<WaterScene width={350} height={236} animated />);
  expect(players(tree)).toHaveLength(1);
  expect(running()).toBe(true);
});

test('a still scene holds one frame', async () => {
  const tree = await render(<WaterScene width={350} height={236} />);
  expect(players(tree)).toHaveLength(1);
  expect(players(tree)[0].props.frame.value).toBe(WATER.stillFrame);
  expect(mockSetActive).not.toHaveBeenCalledWith(true);
});

test('Reduce Motion holds the scene still', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const tree = await render(<WaterScene width={350} height={236} animated />);
  expect(players(tree)).toHaveLength(1);
  expect(players(tree)[0].props.frame.value).toBe(WATER.stillFrame);
  expect(running()).toBe(false);
});

test('Reduce Motion holds the fish on its still frame', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const tree = await render(<FishIllustration species="tilapia_nile" width={240} animated />);
  expect(players(tree)[0].props.frame.value).toBe(FISH_LOTTIE.stillFrame);
  expect(running()).toBe(false);
});

test('it stops while another screen is in front, and goes on when its screen is back', async () => {
  const listeners: Record<string, () => void> = {};
  const navigation = {
    isFocused: () => true,
    addListener: (event: string, fn: () => void) => {
      listeners[event] = fn;
      return () => {};
    },
  };
  await render(
    <NavigationContext.Provider value={navigation as never}>
      <FishIllustration species="tilapia_nile" width={240} animated />
    </NavigationContext.Provider>,
  );
  expect(running()).toBe(true);
  ReactTestRenderer.act(() => listeners.blur());
  expect(running()).toBe(false);
  ReactTestRenderer.act(() => listeners.focus());
  expect(running()).toBe(true);
});

test('a fish without art of its own is drawn still', async () => {
  const tree = await render(<FishIllustration species="not_a_fish" width={240} animated />);
  expect(players(tree)).toHaveLength(0);
});

test('a fish in a list never plays', async () => {
  const tree = await render(<FishTile species="tilapia_nile" />);
  expect(players(tree)).toHaveLength(0);
});
