# Motion, gestures and haptics (v1.0)

From DESIGN_SYSTEM.md §9–§10. Tokens are in `ISDA/src/theme/motion.ts`, and the haptics wrapper is `ISDA/src/theme/haptics.ts`.

## Frequency gate first

Ask how often the user sees an animation before adding it. Frequent motion gets cheaper and faster.

| Frequency | Elements | Motion |
| --- | --- | --- |
| 100+/day | Tabs, back, keyboard, scroll | Platform default for back, keyboard and scroll; pushes and full-screen modals keep the native slide. Tabs crossfade in 180 ms (`motion.tab`) and never slide: `animation: 'fade'` on the floating bar, `FocusFade` (tabBar.tsx) on the native tabs |
| Occasional | Scene changes within a route | The assessment's phases (camera → checking → rejected → Conditions → Results) and signing in or out: `SceneTransition`. The new scene fades in rising 16 pt over 280 ms (`motion.scene`); the old one fades out in 150 ms. Signing in or out has no exit (two navigators can't share a container). Crossfade only under Reduce Motion |
| Tens/day | Button, row, segment, stepper, tab bar | Press feedback within 150 ms. Buttons scale 0.97 over 120 ms (`motion.press`); `IconButton` 0.94; floating tab bar tabs 0.92; the Home hero card 0.98. Rows get a `pressed` background with no scale |
| Occasional | Sheets, banners, GPS lock, guide pages | Sheets present with a critically damped spring (`motion.sheetPresent`: damping ratio 1.0, response 0.35 s), with no overshoot on a sheet the user didn't throw. Bounce (`motion.sheetRelease`: 0.8, 0.3 s) only after a drag release that carried velocity. Banners fade plus an 8 pt rise over 200 ms with `bezier(0.23, 1, 0.32, 1)` (`motion.banner`). Guide pages: the new page fades in while sliding 32 pt from its side, 280 ms, same curve (`motion.page`) |
| Ambient | A fish's page hero, the Home hero, the guide's first two pages, the camera primer, empty states | Moving pictures (below) |

## Moving pictures

`<FishIllustration animated />` plays the species' own Lottie, an 8 s routine: tilapia loops the loop and dashes across and back; milkfish darts round in fast passes; catfish noses along the bottom, then sneezes bubbles; snakehead stalks a worm and lunges; carp gulps sinking crumbs, then spins.

`<WaterScene animated />` plays the water's Lottie, a 7.3 s loop: the tilapia races in, stops to look at you, leaps past the sun with a splash and swims off, over rolling water.

`<PhoneScene />` (7 s): the phone hunts, locks onto a tilapia and takes the photo. `<EmptyState picture />` (7 s): a small pond, a fish and the thing that's missing.

- Only in the places in the table. Never in a list, a row, a tile, or anywhere data sits.
- They stop under Reduce Motion: the picture is drawn still.
- Lotties redraw at 30 fps and stop while another screen is in front (`LottiePicture`).
- `FishTile`, the Home rail and the result rows never animate.

## Rules

- **Data the user is reading never moves for style.** Score bars render at their final width. Results appear in their final state; the record badge says where the survey was saved. No staggered list entrance.
- The GPS bar animates `transform: scaleX` only, as feedback toward 20 m (`motion.progress`).
- When the app triggers an exit, the exit is faster than the entrance (`motion.exit`, 150 ms). When the user drives an exit (flicking a sheet down), keep the finger's velocity.
- Animate only `transform` and `opacity`, on the native driver (Lotties are the exception: they redraw a Skia canvas). Never animate width, height, top or colour.
- **Reduce Motion** (`useReduceMotion()`, or `reduceMotion` from `useTheme()`): spatial motion becomes a crossfade. Press scale becomes opacity 0.85 (`motion.press.reducedOpacity`), the banner rise and the guide's page slide become fades, and moving pictures hold a still frame.
- Target 60 fps on a release build on an entry-level Transsion-class Android phone (C7).

**Spec, not built yet:** app-triggered exits at 150 ms (`motion.exit`) and the camera's tilt-hint nudge. `motion.checkDraw` is unused: saving shows the record badge, not a ✔ draw.

### Press feedback in code

Use `PressableScale` (or `usePressScale(scale)` when the moving view isn't the Pressable's parent). It runs on Reanimated: press-in in `motion.press.in` with `EASE_OUT`, release on the `motion.press.release` spring. The core-`Animated` pattern below is legacy, kept only where a component hasn't moved yet.

The kit's pressables share one pattern: an `Animated.Value` driven 0 → 1 on `onPressIn` and back on `onPressOut`, interpolated to a scale, or to opacity under Reduce Motion. Copy it from `IconButton.tsx` rather than inventing a new one:

```tsx
const style = reduceMotion
  ? { opacity: press.interpolate({ inputRange: [0, 1], outputRange: [1, motion.press.reducedOpacity] }) }
  : { transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }) }] };
```

Use `motion.press.scale` (0.97) for buttons and cards, 0.94 only for round icon targets, 0.92 for the floating tab bar's tabs, and 0.98 only for a hero-sized card.

## Gestures (sheets, map preview, the stepper's press-and-hold)

- **Respond on press, not release.** Feedback starts on pointer-down. The stepper repeats while held: after 400 ms, then every 80 ms (`motion.repeat`), with a selection tick per step.
- **Track 1:1, then hand off velocity.** A dragged sheet follows the finger from where it was grabbed. On release, the spring starts at the release velocity.
- **Pick the detent from the projected end point**, not the release point: `projected = y + (v / 1000) * 0.998 / (1 − 0.998)`, then snap to the nearest detent (`projectRelease()` in motion.ts). A quick flick down dismisses even from high up.
- **Rubber-band past the top detent** with `(x * d * 0.55) / (d + 0.55 * |x|)` (`rubberBand()`). Never a hard stop.
- **Interruptible.** A sheet that's closing can be grabbed again and follows the finger from its on-screen position. Input is never locked during a transition, except while saving.
- **Same path in and out.** Photo tips and the map preview rise from the bottom and leave downward. A guide page leaves the way the next one came in.
- **Deliberate swipes only.** The guide changes page on a horizontal swipe of at least 56 pt, never on a graze.
- **Hint toward the outcome.** The camera's tilt hint nudges its phone glyph 4 pt in the direction to tilt, once per hint, and skips this under Reduce Motion.

`components/Sheet` uses them: it presents on `sheetPresent` (critically damped), follows a grabber drag 1:1 down and rubber-bands up, and on release projects the landing with `projectRelease`. Past 40% of its height it closes (`motion.exit`, faster than it came); otherwise it springs back on `sheetRelease`. Under Reduce Motion it fades instead. Everything runs on the native driver.

## Haptics

| Event | Call | Where it fires |
| --- | --- | --- |
| Any press (button, icon button, row, card, link, banner action, camera chrome, map marker, sheet backdrop, segment, pill, chip): heavy impact | `haptics.tap()`, via `withTap(onPress)` | `Button`, `IconButton`, `ListRow`, `SpeciesRow`, `SectionHeader`, `Banner`, `CameraIconButton`, `Shutter`, `Sheet`, `TextField`'s reveal, and screens' own cards and markers |
| Tab switched (not the open tab), Capture pressed in the tab bar: heavy impact | `haptics.navigate()` | `FloatingTabBar`, and the native tabs' `screenListeners.tabPress` |
| Stepper passes a step (repeats while held, so it stays a light tick) | `haptics.selection()` | `Stepper` |
| Photo captured and saved | `haptics.success()` | `CaptureScreen`, with the photo's landing |
| GPS reaches ≤ 20 m (once per assessment) | `haptics.light()` | `GpsChip`, `CaptureScreen` |
| Survey saved | `haptics.success()` | `AssessmentFlowScreen`, when the state becomes `saved` |
| Photo rejected | `haptics.warning()` | `AssessmentFlowScreen`, when the state becomes `rejected` |
| Save failed | `haptics.error()` | `AssessmentFlowScreen`, when `scoring` returns to the conditions step with a `saveError` |
| Scroll, typing, loops | Never | — |

- Haptics never carry meaning alone; the screen always shows the same information.
- A new pressable wraps its handler in `withTap` (from `src/theme`). It fires on release, not press-in, so a scroll that starts on a row stays silent, and `withTap(undefined)` stays `undefined` so a disabled control stays disabled.
- Settings → Haptics → **Vibrate on taps and results** turns every haptic off. It's on by default, belongs to the phone (signing out keeps it) and is stored by `services/preferences/hapticsPreference.ts`, which `index.js` loads at startup and which calls `setHapticsEnabled`.
- Always call the wrapper, never `react-native-haptic-feedback` directly. `nativeHaptics.ts` maps the events to the library (see `react-native.md`). The three outcome haptics come from `outcomeHaptic(prev, next)` in `screens/AssessmentFlow/outcomeHaptic.ts`, which looks at the change of state, so a re-render never repeats one. A validation or sign-in message on the conditions step is not a failed save and stays silent. Add a new outcome there, with a case in its test.
