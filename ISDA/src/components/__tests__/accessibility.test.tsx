/**
 * Screen reader and typed-input behaviour of the shared controls (#98).
 * TalkBack's double tap reaches a Pressable as a click, which calls `onPress`
 * only: never `onPressIn`.
 */
import React, { useState } from 'react';
import { AccessibilityInfo, Dimensions, Platform, View } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, screenReaderTap } from '../../theme';
import { ConditionsStep } from '../../screens/AssessmentFlow/ConditionsStep';
import { mapLabel } from '../../screens/MapScreen/mapFormat';
import { Sheet, Stepper, TextField } from '..';

const { act } = ReactTestRenderer;
type Node = ReactTestRenderer.ReactTestInstance;
type Tree = ReactTestRenderer.ReactTestRenderer;

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

let tree: Tree;
const render = (node: React.ReactElement) => {
  act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>{node}</ThemeProvider>
      </SafeAreaProvider>,
    );
  });
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  act(() => tree?.unmount());
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const host = (label: string): Node =>
  tree.root.find(n => typeof n.type === 'string' && n.props.accessibilityLabel === label && typeof n.props.onClick === 'function');
/** What TalkBack's double tap sends. */
const doubleTap = (label: string) =>
  act(() => {
    const target = {};
    host(label).props.onClick({ currentTarget: target, target, nativeEvent: {}, stopPropagation: () => {} });
  });
const radio = (text: string, index = 0): Node =>
  tree.root.findAll(
    n => typeof n.type === 'string' && n.props.accessibilityRole === 'radio' && n.findAll(c => c.props.children === text).length > 0,
  )[index];
const doubleTapRadio = (text: string, index = 0) =>
  act(() => {
    const target = {};
    radio(text, index).props.onClick({ currentTarget: target, target, nativeEvent: {}, stopPropagation: () => {} });
  });
const input = (label: string): Node =>
  tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onChangeText === 'function')[0];
const typeInto = (label: string, text: string) => {
  act(() => input(label).props.onFocus({}));
  act(() => input(label).props.onChangeText(text));
};

const renderConditions = () => {
  const onSave = jest.fn();
  render(
    <ConditionsStep
      optical={{
        ok: true,
        fuClass: 11,
        hueAngle: 65.4,
        glareRatio: 0.08,
        darkRatio: 0.02,
        illumination: 'sunny',
        opticsModelVersion: 'optics-wacodi-1',
      }}
      busy={false}
      saveError={null}
      onRetake={jest.fn()}
      onSave={onSave}
    />,
  );
  return onSave;
};

describe('Water conditions', () => {
  test('can be completed with a screen reader', () => {
    const onSave = renderConditions();
    doubleTapRadio('River');
    doubleTapRadio('Measured', 0);
    doubleTapRadio('Use assumed 0 ppt');
    doubleTap('Increase Water temperature');
    doubleTap('Save and score');
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        waterBodyType: 'river',
        temperatureSource: 'measured',
        temperatureC: 28.5,
        salinitySource: 'assumed',
      }),
    );
  });

  test('its title takes screen reader focus once the scene is in', () => {
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => {});
    renderConditions();
    expect(focus).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledWith(expect.anything(), 'focus');
  });

  test('saves a typed reading while its field still has focus', () => {
    const onSave = renderConditions();
    doubleTapRadio('Pond');
    doubleTapRadio('Measured', 0);
    doubleTapRadio('Use assumed 0 ppt');
    typeInto('Water temperature, °C', '33');
    doubleTap('Save and score');
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ temperatureC: 33, temperatureSource: 'measured' }));
  });

  test('an empty reading can’t be saved, and choosing assumed unblocks it', () => {
    const onSave = renderConditions();
    doubleTapRadio('Pond');
    doubleTapRadio('Measured', 0);
    doubleTapRadio('Use assumed 0 ppt');
    typeInto('Water temperature, °C', '');
    doubleTap('Save and score');
    expect(onSave).not.toHaveBeenCalled();
    doubleTapRadio('Use assumed 28 °C');
    doubleTap('Save and score');
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});

describe('Stepper', () => {
  const changes = jest.fn();
  const blanks = jest.fn();
  function Harness() {
    const [value, setValue] = useState(28);
    return (
      <Stepper
        value={value}
        onChange={v => {
          changes(v);
          setValue(v);
        }}
        min={0}
        max={45}
        unit="°C"
        accessibilityLabel="Temperature"
        onBlankChange={blanks}
      />
    );
  }
  const button = () =>
    tree.root.findAll(n => n.props.accessibilityLabel === 'Increase Temperature' && typeof n.props.onPressIn === 'function')[0];
  beforeEach(() => {
    changes.mockClear();
    blanks.mockClear();
    render(<Harness />);
  });

  test('a touch steps once, and a screen reader tap after it still counts', () => {
    // A touch release: press-out, then press.
    act(() => button().props.onPressIn());
    act(() => {
      button().props.onPressOut();
      button().props.onPress();
    });
    expect(changes.mock.calls).toEqual([[28.5]]);
    act(() => {
      jest.runOnlyPendingTimers();
    });
    doubleTap('Increase Temperature');
    expect(changes.mock.calls).toEqual([[28.5], [29]]);
  });

  test('past the top of the range the field shows the limit it reports', () => {
    typeInto('Temperature, °C', '455');
    expect(changes).toHaveBeenLastCalledWith(45);
    expect(input('Temperature, °C').props.value).toBe('45.0');
  });

  test('a negative number shows the limit it reports', () => {
    typeInto('Temperature, °C', '-5');
    expect(changes).toHaveBeenLastCalledWith(0);
    expect(input('Temperature, °C').props.value).toBe('0.0');
  });

  test.each(['28abc', '2 8', '1.2.3', '-'])('%j is no reading, so there is nothing to save', text => {
    typeInto('Temperature, °C', text);
    expect(changes).not.toHaveBeenCalled();
    expect(blanks).toHaveBeenLastCalledWith(true);
  });

  test.each([['28.', 28], [',5', 0.5], [' 30 ', 30]])('%j counts as a reading', (text, value) => {
    typeInto('Temperature, °C', text);
    expect(changes).toHaveBeenLastCalledWith(value);
  });

  test('stepping continues from the typed reading', () => {
    typeInto('Temperature, °C', '30,5');
    doubleTap('Increase Temperature');
    expect(changes).toHaveBeenLastCalledWith(31);
    expect(input('Temperature, °C').props.value).toBe('31.0');
  });
});

test('a field error is announced to VoiceOver and stays on the field', () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  render(<TextField label="Email" value="" error="Enter your email." />);
  expect(announce).toHaveBeenCalledWith('Email: Enter your email.');
  expect(tree.root.findAll(n => n.props.accessibilityHint === 'Enter your email.').length).toBeGreaterThan(0);
});

test('screenReaderTap uses the event each platform sends', () => {
  const onTap = jest.fn();
  expect(screenReaderTap(undefined)).toEqual({});
  expect(screenReaderTap(onTap).onAccessibilityTap).toBe(onTap);

  jest.replaceProperty(Platform, 'OS', 'android');
  const props = screenReaderTap(onTap);
  expect(props.accessibilityActions).toEqual([{ name: 'activate' }]);
  props.onAccessibilityAction?.({ nativeEvent: { actionName: 'activate' } } as never);
  expect(onTap).toHaveBeenCalledTimes(1);
});

test('on Android the sheet has no label of its own, which would take focus from its Close handle', () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const onRequestClose = jest.fn();
  render(
    <Sheet onRequestClose={onRequestClose} accessibilityLabel="Survey">
      <View />
    </Sheet>,
  );
  const hosts = tree.root.findAll(n => typeof n.type === 'string');
  expect(hosts.filter(n => n.props.accessibilityLabel === 'Survey')).toHaveLength(0);
  const handle = hosts.find(n => n.props.accessibilityLabel === 'Close' && n.props.onAccessibilityAction);
  act(() => handle!.props.onAccessibilityAction({ nativeEvent: { actionName: 'activate' } }));
  expect(onRequestClose).toHaveBeenCalledTimes(1);
});

test('the Android map says how many surveys it shows and where else they are', () => {
  expect(mapLabel(0)).toBe('Map. No surveys shown.');
  expect(mapLabel(1)).toBe('Map, 1 survey shown. It’s also in History.');
  expect(mapLabel(3)).toBe('Map, 3 surveys shown. Each one is also in History.');
});

test.each([1, 2])('Water conditions shows every control at %s× text', fontScale => {
  const window = Dimensions.get('window');
  const screen = Dimensions.get('screen');
  act(() => Dimensions.set({ window: { ...window, fontScale }, screen }));
  renderConditions();
  doubleTapRadio('Measured', 0);
  const text = JSON.stringify(tree.toJSON());
  for (const label of ['Coastal', '°C', 'Retake', 'Save and score']) expect(text).toContain(label);
  act(() => Dimensions.set({ window, screen }));
});
