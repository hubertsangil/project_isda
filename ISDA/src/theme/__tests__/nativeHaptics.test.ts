// The native module isn't in Jest; its type names are plain strings.
jest.mock('react-native-haptic-feedback', () => ({
  __esModule: true,
  default: { trigger: jest.fn() },
  HapticFeedbackTypes: {
    selection: 'selection',
    soft: 'soft',
    impactLight: 'impactLight',
    impactHeavy: 'impactHeavy',
    notificationSuccess: 'notificationSuccess',
    notificationWarning: 'notificationWarning',
    notificationError: 'notificationError',
  },
}));

import HapticFeedback from 'react-native-haptic-feedback';
import { haptics, setHapticsEnabled, setHapticsImpl } from '../haptics';
import { installNativeHaptics } from '../nativeHaptics';

const trigger = HapticFeedback.trigger as jest.Mock;

describe('installNativeHaptics', () => {
  beforeEach(() => {
    trigger.mockClear();
    setHapticsEnabled(true);
    installNativeHaptics();
  });
  afterAll(() => setHapticsImpl(() => {}));

  it.each([
    ['tap', 'impactHeavy'],
    ['navigate', 'impactHeavy'],
    ['selection', 'selection'],
    ['light', 'impactLight'],
    ['success', 'notificationSuccess'],
    ['warning', 'notificationWarning'],
    ['error', 'notificationError'],
  ] as const)(
    'plays %s as %s, respecting the system setting',
    (event, native) => {
      haptics[event]();
      expect(trigger).toHaveBeenCalledWith(native, {
        enableVibrateFallback: false,
        ignoreAndroidSystemSettings: false,
      });
    },
  );

  it('stays silent when haptics are turned off', () => {
    setHapticsEnabled(false);
    haptics.success();
    expect(trigger).not.toHaveBeenCalled();
  });
});
