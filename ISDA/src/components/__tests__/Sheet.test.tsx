import React from 'react';
import { Dimensions, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme';
import { Sheet, type SheetHandle } from '../Sheet';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

function renderSheet(onRequestClose = jest.fn()) {
  const ref = React.createRef<SheetHandle>();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>
          <Sheet ref={ref} onRequestClose={onRequestClose} accessibilityLabel="Photo tips">
            <Text>Sun behind you</Text>
          </Sheet>
        </ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  const card = tree.root.find(n => n.props.accessibilityLabel === 'Photo tips' && typeof n.props.onLayout === 'function');
  ReactTestRenderer.act(() => {
    card.props.onLayout({ nativeEvent: { layout: { x: 0, y: 400, width: 390, height: 400 } } });
  });
  return { tree, ref, card, onRequestClose };
}

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...([style].flat(Infinity).filter(Boolean) as object[]));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('the card spans the full width and runs to the bottom edge', () => {
  const { card } = renderSheet();
  const style = flat(card.props.style);
  expect(style).toMatchObject({ position: 'absolute', left: 0, right: 0, bottom: 0 });
  expect(style.marginHorizontal).toBeUndefined();
  // Never taller than the screen under the status bar.
  expect(style.maxHeight).toBe(Dimensions.get('window').height - metrics.insets.top - 8);
});

test('the backdrop and the grabber ask to close', () => {
  const { tree, onRequestClose } = renderSheet();
  const closers = tree.root.findAll(
    n => n.props.accessibilityLabel === 'Close' && (typeof n.props.onPress === 'function' || typeof n.props.onAccessibilityTap === 'function'),
  );
  const backdrop = closers.find(n => typeof n.props.onPress === 'function')!;
  const grabber = closers.find(n => typeof n.props.onAccessibilityTap === 'function')!;
  ReactTestRenderer.act(() => backdrop.props.onPress());
  ReactTestRenderer.act(() => grabber.props.onAccessibilityTap());
  expect(onRequestClose).toHaveBeenCalledTimes(2);
});

test('close slides the sheet away before the route goes, once', () => {
  const { ref } = renderSheet();
  const done = jest.fn();
  ReactTestRenderer.act(() => {
    ref.current!.close(done);
    ref.current!.close(done);
  });
  expect(done).not.toHaveBeenCalled();
  ReactTestRenderer.act(() => {
    jest.runAllTimers();
  });
  expect(done).toHaveBeenCalledTimes(1);
});
