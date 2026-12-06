# Motion, gestures and haptics

From DESIGN_SYSTEM.md §8–§9. Tokens are in `ISDA/src/theme/motion.ts`, and the haptics wrapper is `ISDA/src/theme/haptics.ts`.

## Frequency gate first

Ask how often the user sees an animation before adding it. Frequent motion gets cheaper and faster.

| Frequency | Elements | Motion |
| --- | --- | --- |
| 100+/day | Tabs, back, keyboard, scroll | Platform default only. Tabs never slide |
| Tens/day | Button press, row tap, segment select, stepper | Press feedback within 150 ms: buttons scale 0.97 over 120 ms (`motion.press`); rows get a background highlight with no scale |
| Occasional | Sheets, banners, GPS lock | Sheets present with a critically damped spring (`motion.sheetPresent`: damping ratio 1.0, response 0.35 s), with no overshoot on a sheet the user didn't throw. Bounce (`motion.sheetRelease`: damping ratio 0.8, response 0.3 s) only after a drag release that carried velocity. Banners fade plus an 8 pt rise over 200 ms with `bezier(0.23, 1, 0.32, 1)` (`motion.banner`) |
| Rare | First successful save | ✔ stroke draw over 300 ms, once |

## Rules
- **Data the user is reading never moves for style.** Score bars render at their final width. Results crossfade in over 200 ms. No staggered list entrance.
- The GPS bar animates `transform: scaleX` only, as feedback toward 20 m.
- When the app triggers an exit, the exit is faster than the entrance (about 150 ms). When the user drives an exit (flicking a sheet down), keep the finger's velocity.
- Animate only `transform` and `opacity`, on the native driver. Never animate width, height, top or colour layout.
- **Reduce Motion** (`useReduceMotion()`): all spatial motion becomes a crossfade. Press scale becomes opacity 0.85, and the banner rise becomes a fade only.
- Target 60 fps on a release build on an entry-level Transsion-class Android phone (C7).

## Gestures (sheets, map preview, the stepper's press-and-hold)
- **Respond on press, not release.** Feedback starts on pointer-down. The stepper repeats while held: after 400 ms, then every 80 ms (`motion.repeat`), with a selection tick per step.
- **Track 1:1, then hand off velocity.** A dragged sheet follows the finger from where it was grabbed. On release, the spring starts at the release velocity.
- **Pick the detent from the projected end point**, not the release point: `projected = y + (v / 1000) * 0.998 / (1 − 0.998)`, then snap to the nearest detent (`projectRelease()` in motion.ts). A quick flick down dismisses even from high up.
- **Rubber-band past the top detent** with `(x * d * 0.55) / (d + 0.55 * |x|)` (`rubberBand()`). Never a hard stop.
- **Interruptible.** A sheet that's closing can be grabbed again and follows the finger from its on-screen position. Input is never locked during a transition, except while saving.
- **Same path in and out.** Photo tips and the map preview rise from the bottom and leave downward. The map preview grows from the tapped marker's side of the screen.
- **Hint toward the outcome.** The camera's tilt hint nudges its phone glyph 4 pt in the direction to tilt, once per hint, and skips this under Reduce Motion.

## Haptics

| Event | Call |
| --- | --- |
| Stepper passes a step; segment or pill selected | `haptics.selection()` |
| GPS reaches ≤ 20 m (once per assessment) | `haptics.light()` |
| Survey saved | `haptics.success()`, on the same frame as the ✔ |
| Photo rejected | `haptics.warning()` |
| Save failed | `haptics.error()` |
| Scroll, typing, loops | Never |

- Haptics never carry meaning alone; the screen always shows the same information.
- Settings has a haptics toggle, and the wrapper respects `setHapticsEnabled(false)`.
- The wrapper is a no-op until a haptics library is installed (see `react-native.md`). Call it anyway, so the events are wired up when the library lands.
