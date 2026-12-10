# Implementing the system in this React Native app (v1.0)

`ISDA/` is a **bare React Native 0.88** app (new architecture), not Expo. The spec was written with Expo APIs in mind (`expo-blur`, `expo-haptics`, Reanimated, `Color.ios.*`). This file records what is actually installed, the fallbacks currently in use, and how to upgrade each one. Don't add a native dependency without asking the user: it needs a native rebuild and a `pod install`.

## What's installed and how the kit uses it

| Need | Spec says | In this app now | Where |
| --- | --- | --- | --- |
| Theme resolution | `useColorScheme` | `useColorScheme` + `ThemeProvider` (colours, materials, Reduce Motion and Reduce Transparency in one context) | `src/theme/ThemeProvider.tsx` |
| iOS tab bar | Liquid Glass | The system tab bar on iOS 26 and later, via `createNativeBottomTabNavigator` from `@react-navigation/bottom-tabs/unstable` (react-native-screens). `tabBarRole: 'prominent'` for Capture on iOS 27 and later | `src/app/navigation/MainNavigator.tsx`, `tabBar.tsx` |
| Android tab bar | A floating bar in the design system | Linaw's `FloatingTabBar` through bottom-tabs' `tabBar` prop. Also used on iOS 15–25 | `src/app/navigation/FloatingTabBar.tsx` |
| Press feedback, scene changes, entrances, capture feedback, tab pill | Reanimated | Reanimated 4.8 + Worklets 0.14 (plugin last in `babel.config.js`; Jest uses Reanimated's resolver and `setUpTests()`) | `PressableScale`, `SceneTransition`, `Enter`/`Stagger`, `CaptureFeedback`, `FloatingTabBar` |
| Banner and page animation | Reanimated | Still RN `Animated` on the native driver; move to Reanimated when touched | `Banner`, `GpsChip`, `OnboardingScreen` |
| Sheet springs and gestures | Reanimated + Gesture Handler | Not installed. `components/Sheet` uses `Animated` on the native driver and a `PanResponder` on its grabber, with `springConfig`, `projectRelease` and `rubberBand` from `motion.ts` | `src/components/Sheet.tsx`, `src/theme/motion.ts` |
| Icons | SF Symbols / Material Symbols | Skia-drawn 24-grid stroke paths in the app. The native iOS tab bar uses SF Symbols, since it can't render Skia | `src/components/Icon.tsx` |
| Fish and brand pictures | Vector or Lottie | Still fish are Skia shapes drawn from data on the 240 × 120 grid. Everything that moves is a Lottie built by `docs/brand/lottie` and played by Skia's Skottie, with grain from a small shader; no Lottie library, so no native rebuild | `src/theme/species.ts`, `FishIllustration.tsx`, `BrandArt.tsx`, `LottiePicture.tsx`, `src/assets/lottie` |
| Blur materials | `expo-blur` BlurView | **94% fills**: `bar` paper, `float` white (or `card` in dark), and the dark material. Solid under Reduce Transparency | `src/components/Material.tsx` |
| Haptics | `expo-haptics` | `react-native-haptic-feedback` 3.0, behind the wrapper | `src/theme/haptics.ts`, `src/theme/nativeHaptics.ts` |
| Font | Linaw Rounded | Static cuts, built by `docs/brand/fonts/build-fonts.py`. iOS: `ios/ISDA/Fonts` and `UIAppFonts`. Android: `res/font/linaw_rounded.xml`, registered in `MainApplication.kt`. `fontWeight` picks the cut on both | `fontFamily` and `navigationFonts` in `src/theme/typography.ts` |
| Reduce Motion / Transparency | — | `AccessibilityInfo` listeners | `src/theme/accessibility.ts` |
| Shadows | `boxShadow` | RN `boxShadow` style (new architecture) | `elevation` in `layout.ts` |
| Continuous corners | `borderCurve: 'continuous'` | The same (iOS only, ignored on Android) | `shape.continuous` |
| Safe areas | — | `react-native-safe-area-context`, edge to edge | `Material`, `StatusBarScrim`, `tabBar.tsx` |

## Platform notes

- **iOS versions.** The deployment target is iOS 15.1, so all three tab-bar paths are live: the floating bar (15–25), native tabs (26), and native tabs with a prominent Capture (27+). `tabBar.tsx` reads the major version once; test each path when you touch navigation.
- **Android.** minSdk 24, so the floating bar must work without blur or `RenderEffect`. Its indicator pill is always mounted and fades with opacity: mounting and unmounting a rounded view mid-press can draw it square on some devices.
- **Native accent.** Android's app theme sets `colorAccent` and `colorControlActivated` to Lagoon (`android/app/src/main/res/values/colors.xml`, and `values-night` for dark), so a default `ActivityIndicator`, the text cursor and selection handles match. If `accent` changes in `colors.ts`, change these with it; they need a native rebuild.
- **Native ground.** `colors.xml` also holds `bg`, set as Android's `windowBackground`, and `App.tsx` gives React Navigation a theme built from Linaw's colours. Without both, light grey or white (black in dark mode) shows between screens as they move. Keep them in step with `bg` in `colors.ts`.
- **System bar.** Edge to edge, the app draws behind Android's navigation bar. The theme turns off the system's white contrast veil, and `FloatingTabBar` paints `bg` behind the 3-button bar (insets ≥ `BUTTON_NAV_MIN_INSET`) and lifts itself `nav.lift` above it. Sheets reach the bottom edge on their own.
- **Map on Android.** `MapScreen` renders MapLibre with `androidView="texture"`. The default `GLSurfaceView` is torn down whenever another screen covers the map, so coming back flashed an empty map.
- **Edge to edge.** Screens draw under the status bar on both platforms. That is why tab screens use `useTabScreenInsets()` and header-less screens add `StatusBarScrim`.

## Upgrade paths

Each upgrade is a one-file change, because components only reach these through the wrapper.

- **Another weight or italic:** add it to `CUTS` in `docs/brand/fonts/build-fonts.py` and rebuild, then add it to `linaw_rounded.xml`, `UIAppFonts` and the Xcode project. It needs a native rebuild.
- **Blur:** install `@react-native-community/blur` (bare RN), then render `BlurView blurType="chromeMaterial"` (iOS) inside `Material` when Reduce Transparency is off. Android keeps the 94% fill.
- **Haptics (done):** `react-native-haptic-feedback` is installed. `installNativeHaptics()` in `nativeHaptics.ts` registers it once from `index.js`: selection → `selection`, light → `impactLight`, success, warning and error → the `notification*` types. It follows the phone's own touch-feedback setting and never falls back to the plain vibrator. Tests don't load it, so the wrapper stays silent there unless a test installs a spy with `setHapticsImpl()`.
- **Reanimated (installed):** presses, scene changes, entrances and capture feedback run on it. Banner, page, swim and the Sheet still use core `Animated`; move them when you next touch them. Use Reanimated's own `Easing` in worklets (`EASE_OUT` from `components/PressableScale`), not React Native's.

## Conventions

- Import tokens from `src/theme`, and components from `src/components`.
- Use `createStyles(t => ({...}))` for themed styles. Use plain `StyleSheet.create` only for theme-independent layout.
- Use `Pressable`, never `TouchableOpacity` or `TouchableHighlight`, so feedback follows our motion spec.
- Every interactive element sets `accessibilityRole`, a label when its text isn't self-describing, and `accessibilityState` (selected, checked, disabled, busy). Pictures are decorative and hidden from screen readers, except a fish's page hero.
- Name one-off sizes (`const WELL = 96`) rather than writing a bare literal in a style, and never nudge a token off the grid (`space[4] + 2`).
- Tests: `jest/setup.js` mocks Skia's primitives as plain elements (Skia's own jest mock needs CanvasKit). Kit tests are in `src/components/__tests__/`, v1.0 screen tests in `src/screens/__tests__/v1Screens.test.tsx`, and navigator tests in `src/app/navigation/__tests__/`.
