# States and navigation

From DESIGN_SYSTEM.md §6–§7. These sections are spec only: they're not yet drawn in Paper. The copy follows Appendix A of `docs/UX_CASE_STUDY.md`.

## State cycle: every core-flow screen ships all of these

| State | Screen | Layout | Primary action |
| --- | --- | --- | --- |
| Empty | Capture / History | `title2` "No assessments yet" + `body` "Your first takes about 2 minutes." | **Start assessment** |
| Permission needed | Capture | An inline card in place of the viewfinder; other tabs stay usable | Continue · Not now (Android) |
| Analyzing | Results (skeleton) | The skeleton matches the Results layout exactly: title bar, 4 chip blocks, 2 tall rows, 3 short rows. Surface blocks with no shimmer | — |
| Rejected · glare | Capture, in place (not a new route) | Photo thumbnail + `title2` "Too much glare" + `body` "Stand with the sun behind you and tilt the phone down." | **Retake** · Photo tips |
| Rejected · too dark | Capture, in place | "Too dark to read the water" + "Move out of shade or wait for more light." | **Retake** |
| GPS timeout | Sheet over Results | "Still finding your location" + the current ±m | **Keep trying** · Tips · Cancel survey |
| All unsuitable | Results | `title1` "None of the 5 species suit these conditions" replaces the ranking emphasis. No "Best match". Lists the limiting factors, then "Measure the real temperature or salinity" / "Retake the photo" | **Edit conditions** |
| Save failed | Results | An inline error banner: "Couldn't save. Nothing was lost." | **Try again** |
| Saved | Saved | ✔ "Saved on this phone" + where the guide lives ("Find it later in History or on the Map.") | **New survey** · View survey |
| Restored, no photo | Survey detail | A surface placeholder: "Photo not available — backups don't include photos" | — |

Writing rules: use plain words and say what happened and what to do next. Never blame the user. When nothing was lost, say "Nothing was lost". Avoid jargon: "Location ready ±14 m", not "GPS fix acquired (HDOP…)".

## Navigation grammar

| Transition | Kind | Back behaviour |
| --- | --- | --- |
| First run (value → sign-up → email → privacy → offline maps) | A stack behind a protected route | When onboarding finishes, **replace** into the tabs. Android back from Home exits the app and never shows sign-up again |
| Tabs: Capture · Map · History · Species · Settings | Peers with no slide animation; each tab keeps its own stack | Re-tapping the active tab pops it to its root |
| Start assessment | A **modal** above the tabs (a self-contained task with its own Cancel) | Cancel → action sheet "Discard this survey?", but only if values were entered |
| Camera → Confirm conditions → Results | A **push** inside the modal | Back means edit. Keep the photo and the inputs |
| Save survey → Saved | **replace** | A one-way door: back can't re-enter the unsaved result or save twice (the UUID also guards this) |
| Saving in flight | — | Back is blocked with `usePreventRemove`, with a visible spinner |
| Photo tips / capture guide | `formSheet`, medium detent | Drag to dismiss |
| GPS timeout | `formSheet`, small detent | Dismissing means Keep trying |
| Delete survey | Native action sheet with the destructive role | — |
| Export | Privacy alert → system share sheet | Never rebuild a share route |
| Map marker | `formSheet` preview → **push** Survey detail | |

Use native-stack presentations (`presentation: 'modal' | 'formSheet'`, `sheetAllowedDetents`). Don't build JS sheets when a native one exists.

## Reference implementations
- `src/screens/CaptureScreen/CaptureScreen.tsx`: the permission state (rationale first, then a request; Open Settings once the user has denied it), the camera with the GPS chip and capture tips, review (a "Not saved yet" banner, Save blocked until ±20 m, an inline error with **Try again**), and saved ("Saved on this phone", **New survey**).
- `src/screens/AuthScreen/AuthScreen.tsx`: labelled fields, the password rule up front, inline validation, plain-language service errors, and one primary in the bottom `ActionBar`.

