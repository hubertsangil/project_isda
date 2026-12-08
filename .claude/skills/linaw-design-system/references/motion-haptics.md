# Motion, gestures and haptics (v1.0)

From DESIGN_SYSTEM.md §9–§10. Tokens are in `ISDA/src/theme/motion.ts`, and the haptics wrapper is `ISDA/src/theme/haptics.ts`.

## Frequency gate first

Ask how often the user sees an animation before adding it. Frequent motion gets cheaper and faster.

| Frequency | Elements | Motion |
| --- | --- | --- |
| 100+/day | Tabs, back, keyboard, scroll | Platform default only. Tabs never slide (`animation: 'none'`) |
| Tens/day | Button, row, segment, stepper, tab bar | Press feedback within 150 ms. Buttons scale 0.97 over 120 ms (`motion.press`); `IconButton` and the capture disc 0.94; the Home hero card 0.98. Rows get a `pressed` background with no scale |
| Occasional | Sheets, banners, GPS lock, guide pages | Sheets present with a critically damped spring (`motion.sheetPresent`: damping ratio 1.0, response 0.35 s), with no overshoot on a sheet the user didn't throw. Bounce (`motion.sheetRelease`: 0.8, 0.3 s) only after a drag release that carried velocity. Banners fade plus an 8 pt rise over 200 ms with `bezier(0.23, 1, 0.32, 1)` (`motion.banner`). Guide pages: the new page fades in while sliding 32 pt from its side, 280 ms, same curve (`motion.page`) |
| Ambient | A fish's page hero, the guide's first page | The swim (below) |

## The swim

`<FishIllustration animated />` sways the tail ±7° around its joint while the body counter-rotates ±1.2°. One cycle is 2.08 s: four 520 ms quarters on a sine curve (`motion.swim`), on the native driver.

- Only on a fish's page and the guide's first page. Never in a list, a row, a tile, or anywhere data sits.
- It stops under Reduce Motion: the fish is drawn still.
- `FishTile`, the Home rail and the result rows never animate.

## Rules

- **Data the user is reading never moves for style.** Score bars render at their final width. Results appear in their final state; the record badge says where the survey was saved. No staggered list entrance.
- The GPS bar animates `transform: scaleX` only, as feedback toward 20 m (`motion.progress`).
- When the app triggers an exit, the exit is faster than the entrance (`motion.exit`, 150 ms). When the user drives an exit (flicking a sheet down), keep the finger's velocity.
- Animate only `transform` and `opacity`, on the native driver. Never animate width, height, top or colour.
- **Reduce Motion** (`useReduceMotion()`, or `reduceMotion` from `useTheme()`): spatial motion becomes a crossfade. Press scale becomes opacity 0.85 (`motion.press.reducedOpacity`), the banner rise and the guide's page slide become fades, and the swim stops.
- Target 60 fps on a release build on an entry-level Transsion-class Android phone (C7).

**Spec, not built yet:** app-triggered exits at 150 ms (`motion.exit`) and the camera's tilt-hint nudge. `motion.checkDraw` is unused: saving shows the record badge, not a ✔ draw.

### Press feedback in code

The kit's pressables share one pattern: an `Animated.Value` driven 0 → 1 on `onPressIn` and back on `onPressOut`, interpolated to a scale, or to opacity under Reduce Motion. Copy it from `IconButton.tsx` rather than inventing a new one:

```tsx
const style = reduceMotion
  ? { opacity: press.interpolate({ inputRange: [0, 1], outputRange: [1, motion.press.reducedOpacity] }) }
  : { transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }) }] };
```

Use `motion.press.scale` (0.97) for buttons and cards, 0.94 only for round icon targets and the capture disc, and 0.98 only for a hero-sized card.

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
| Stepper passes a step; segment, source pill or filter chip selected | `haptics.selection()` | `Stepper`, `SegmentedControl`, `SourceChoice`, `Chip` |
| Capture pressed in the tab bar | `haptics.light()` | `FloatingTabBar`'s disc, and the native Capture tab's `tabPress` |
| GPS reaches ≤ 20 m (once per assessment) | `haptics.light()` | `GpsChip`, `CaptureScreen` |
| Survey saved | `haptics.success()` | `AssessmentFlowScreen`, when the state becomes `saved` |
| Photo rejected | `haptics.warning()` | `AssessmentFlowScreen`, when the state becomes `rejected` |
| Save failed | `haptics.error()` | `AssessmentFlowScreen`, when `scoring` returns to the conditions step with a `saveError` |
| Scroll, typing, loops | Never | — |

- Haptics never carry meaning alone; the screen always shows the same information.
- Settings → Haptics → **Vibrate on taps and results** turns every haptic off. It's on by default, belongs to the phone (signing out keeps it) and is stored by `services/preferences/hapticsPreference.ts`, which `index.js` loads at startup and which calls `setHapticsEnabled`.
- Always call the wrapper, never `react-native-haptic-feedback` directly. `nativeHaptics.ts` maps the events to the library (see `react-native.md`). The three outcome haptics come from `outcomeHaptic(prev, next)` in `screens/AssessmentFlow/outcomeHaptic.ts`, which looks at the change of state, so a re-render never repeats one. A validation or sign-in message on the conditions step is not a failed save and stays silent. Add a new outcome there, with a case in its test.
