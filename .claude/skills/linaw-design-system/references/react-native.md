# Implementing the system in this React Native app

`ISDA/` is a **bare React Native 0.88** app (new architecture), not Expo. The spec was written with Expo APIs in mind (`expo-blur`, `expo-haptics`, Reanimated, `Color.ios.*`). This file records what is actually installed, the fallbacks currently in use, and how to upgrade each one. Don't add a native dependency without asking the user: it needs a native rebuild and a `pod install`.

## What's installed and how the kit uses it

| Need | Spec says | In this app now | Where |
| --- | --- | --- | --- |
| Theme resolution | `useColorScheme` | `useColorScheme` + `ThemeProvider` | `src/theme/ThemeProvider.tsx` |
| Press and banner animation | Reanimated | RN `Animated` with the native driver (transform and opacity only) | `Button`, `Banner`, `GpsChip` |
| Sheet springs and gestures | Reanimated + Gesture Handler | Not installed. Use native-stack `formSheet` (native springs). The math helpers `projectRelease` and `rubberBand` are in `motion.ts` for when a custom sheet is needed | `src/theme/motion.ts` |
| Icons | SF Symbols / Material Symbols | Skia-drawn 24-grid stroke paths (`@shopify/react-native-skia` is installed) | `src/components/Icon.tsx` |
| Blur materials | `expo-blur` BlurView | **Solid fallback** (`bg`, or the dark material colour) | `src/components/Material.tsx` |
| Haptics | `expo-haptics` | **No-op wrapper** with the right event names | `src/theme/haptics.ts` |
| Font | Inter, variable | **System font** (SF Pro on iOS, which the spec accepts; Roboto on Android) | `fontFamily` in `src/theme/typography.ts` |
| Reduce Motion / Transparency | — | `AccessibilityInfo` listeners | `src/theme/accessibility.ts` |
| Shadows | `boxShadow` | RN `boxShadow` style (new architecture) | `elevation` in `layout.ts` |
| Continuous corners | `borderCurve: 'continuous'` | The same (iOS only, ignored on Android) | `shape.continuous` |
| Safe areas | — | `react-native-safe-area-context` | `Material` |

## Upgrade paths

Each upgrade is a one-file change, because components only reach these through the wrapper.

- **Inter:** add the Inter font files under `ISDA/assets/fonts/`, link them with `npx react-native-asset`, then set `fontFamily` in `typography.ts`. Android static fonts need per-weight family names (`Inter-SemiBold`…), so map the weight to a family there.
- **Blur:** install `@react-native-community/blur` (bare RN), then render `BlurView blurType="chromeMaterial"` (iOS) inside `Material` when Reduce Transparency is off. Android keeps the solid fallback per the spec.
- **Haptics:** install `react-native-haptic-feedback` and map the events in `haptics.ts`: selection → `selection`, light → `impactLight`, success, warning and error → the `notification*` types.
- **Reanimated:** if it's added, move press and banner animations onto shared values. The token values in `motion.ts` stay the same.

## Conventions
- Import tokens from `src/theme`, and components from `src/components`.
- Use `createStyles(t => ({...}))` for themed styles. Use plain `StyleSheet.create` only for theme-independent layout.
- Use `Pressable`, never `TouchableOpacity` or `TouchableHighlight`, so feedback follows our motion spec.
- Every interactive element sets `accessibilityRole`, a label when its text isn't self-describing, and `accessibilityState` (selected, checked, disabled, busy).
- Tests: `jest/setup.js` mocks Skia's primitives as plain elements (Skia's own jest mock needs CanvasKit). Kit tests are in `src/components/__tests__/`.
