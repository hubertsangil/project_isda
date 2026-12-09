import React from 'react';
import { AccessibilityInfo } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, motion } from '../../theme';
import { LaunchSplash } from '../LaunchSplash';
import { PhoneScene, wavePath } from '../BrandArt';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const t = motion.launch;
/** Run timers in two steps: the wait that starts the exit, then the exit itself. */
const advance = (ms: number) => {
  ReactTestRenderer.act(() => jest.advanceTimersByTime(ms));
  ReactTestRenderer.act(() => jest.advanceTimersByTime(t.exit + 10));
};

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];

function render(node: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider>
        <ThemeProvider>{node}</ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  mounted.push(tree);
  return tree;
}

beforeEach(() => jest.useFakeTimers());
// Unmount while the fake clock is still in charge, so no splash timer fires
// after Jest has torn the environment down.
afterEach(() => {
  ReactTestRenderer.act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  jest.useRealTimers();
});

test('the launch splash holds until the app is ready and one roll has played, then fades and goes', () => {
  const onDone = jest.fn();
  const tree = render(<LaunchSplash ready={false} onDone={onDone} />);
  const splash = tree.root.findByProps({ testID: 'launch-splash' });
  expect(splash.props.accessibilityLabel).toBe('Opening Linaw');
  expect(splash.props.accessibilityViewIsModal).toBe(true);

  // Not ready: it stays (until the ceiling).
  ReactTestRenderer.act(() => jest.advanceTimersByTime(t.min + t.exit));
  expect(onDone).not.toHaveBeenCalled();

  ReactTestRenderer.act(() =>
    tree.update(
      <SafeAreaProvider>
        <ThemeProvider>
          <LaunchSplash ready onDone={onDone} />
        </ThemeProvider>
      </SafeAreaProvider>,
    ),
  );
  advance(0);
  expect(onDone).toHaveBeenCalledTimes(1);
});

test('the launch splash never outstays its ceiling, even if the app is slow', () => {
  const onDone = jest.fn();
  render(<LaunchSplash ready={false} onDone={onDone} />);
  advance(t.max);
  expect(onDone).toHaveBeenCalledTimes(1);
});

test('under Reduce Motion the splash still hands over, without moving the mark', () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const onDone = jest.fn();
  render(<LaunchSplash ready onDone={onDone} />);
  advance(t.min);
  expect(onDone).toHaveBeenCalledTimes(1);
});

test('the phone scene keeps its screen water on the screen, never over the bezel', () => {
  const tree = render(<PhoneScene width={300} height={260} />);
  // Everything on the screen sits in a group clipped to the screen's corners.
  const clipped = tree.root.findAll(n => (n.type as unknown) === 'SkiaGroup' && typeof n.props.clip === 'string');
  expect(clipped).toHaveLength(1);
  // The screen's wave starts at the screen's left edge, not the canvas's.
  expect(wavePath(100, 10, 50, 4, 40, 0, 30).startsWith('M30 50')).toBe(true);
});
