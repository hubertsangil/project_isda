/**
 * Connects the haptics wrapper (haptics.ts) to react-native-haptic-feedback.
 * Called once from index.js; tests never load it, so the wrapper stays a
 * no-op there unless a test installs its own implementation.
 */
import HapticFeedback, {
  HapticFeedbackTypes,
} from 'react-native-haptic-feedback';
import { setHapticsImpl, type HapticEvent } from './haptics';

const NATIVE: Record<HapticEvent, HapticFeedbackTypes> = {
  // Navigation and touch use the strongest impact the phone has.
  tap: HapticFeedbackTypes.impactHeavy,
  navigate: HapticFeedbackTypes.impactHeavy,
  selection: HapticFeedbackTypes.selection,
  light: HapticFeedbackTypes.impactLight,
  success: HapticFeedbackTypes.notificationSuccess,
  warning: HapticFeedbackTypes.notificationWarning,
  error: HapticFeedbackTypes.notificationError,
};

// Respect the phone's own touch-feedback setting, and stay silent on phones
// without a haptic motor rather than buzzing the plain vibrator.
const OPTIONS = {
  enableVibrateFallback: false,
  ignoreAndroidSystemSettings: false,
};

export function installNativeHaptics() {
  setHapticsImpl(event => HapticFeedback.trigger(NATIVE[event], OPTIONS));
}
