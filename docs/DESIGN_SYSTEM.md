# Project Linaw — Design System Spec

| Field | Value |
| --- | --- |
| Version | 0.3 — screens revised against the Apple design skill (materials, tracking, springs, gestures) |
| Date | December 6, 2026 |
| Canvas | Paper file **ISDA Design System**, page "Design System" (artboards 01–05b) |
| Sources | [UX_CASE_STUDY.md](UX_CASE_STUDY.md) (constraints C1–C10, §6–§8), Appllama app-design skill, apple-design skill (WWDC *Designing Fluid Interfaces*, *Details of UI Typography*) |
| Status | Artboards 01–05b are drawn in Paper. Sections 6–9 below are **spec only** — not yet drawn (Paper MCP weekly limit reached mid-revision). |

---

## 1. Direction

Apple-like restraint: white ground, tight heavy display type, regular reading type, one accent. Every rule below traces to a field constraint from the case study: sunlight, wet hands, older eyes, offline use.

Principles (artboard 01):

1. **Legible in sunlight.** 7:1 for key values, 18 pt body minimum, no light-grey text.
2. **Words before numbers.** Class label and limiting factor lead; the 0–1 score is a supporting bar.
3. **Never colour alone.** Every state pairs a colour with a shape and a word.
4. **Say what we can't see.** Oxygen, pH and chemicals aren't measured; limits sit beside results.

---

## 2. Colour tokens (artboard 02)

### Roles, light and dark

| Role | Light token | Light | Dark token | Dark | Notes |
| --- | --- | --- | --- | --- | --- |
| Ground | `--color-bg` | `#FFFFFF` | `--color-dark-bg` | `#000000` | iOS systemBackground |
| Grouped surface | `--color-surface` | `#F5F5F7` | `--color-dark-surface` | `#1C1C1E` | secondarySystemBackground |
| Primary text | `--color-ink` | `#1D1D1F` | `--color-dark-ink` | `#F5F5F7` | 16.8:1 / 19.3:1 |
| Secondary text | `--color-slate` | `#424245` | `--color-dark-slate` | `#C7C7CC` | ≥ 10:1 both themes |
| Separator | `--color-hairline` | `#D2D2D7` | `--color-dark-hairline` | `#38383A` | |
| **Accent (Lagoon)** | `--color-accent` | `#005A9C` | `--color-dark-accent` | `#4DA3E8` | 7.1:1 / 7.7:1 |
| Selected tint | `--color-accent-soft` | `#E8F1F9` | `--color-dark-accent-soft` | `#0E2A40` | |
| On accent | `--color-on-accent` | `#FFFFFF` | `--color-dark-on-accent` | `#000000` | |
| Warning surface / text | `--color-warning-bg` / `-fg` | `#FFF4DC` / `#5C3D00` | `--color-dark-warning-bg` / `-fg` | `#3A2A00` / `#FFD878` | "Not saved yet" |
| Error surface / text | `--color-error-bg` / `-fg` | `#FBEDE3` / `#8A3B00` | *(to add)* | — | "Backup failed" |
| Destructive | `--color-destructive` | `#B3261E` | *(to add)* | — | Delete only |

**Implementation:** In Expo, resolve these through one theme hook (`useColorScheme`) or platform semantic colours (`Color.ios.*`). Resolve to plain strings before passing into Reanimated styles.

### Suitability classes (data colours, not accents)

| Class | Threshold | Colour | Glyph | SF Symbol | Material Symbol |
| --- | --- | --- | --- | --- | --- |
| Highly suitable | ≥ 0.75 | `#009E73` | ✔ | `checkmark.circle.fill` | `check_circle` |
| Moderately suitable | 0.50–0.74 | `#0072B2` | ◐ | `circle.lefthalf.filled` | `contrast` |
| Marginally suitable | 0.25–0.49 | `#E69F00` | ▲ | `triangle.fill` | `change_history` (filled) |
| Unsuitable | < 0.25 | `#D55E00` | ✖ | `xmark.square.fill` | `disabled_by_default` |

### Accent rules

- **One accent, locked.** Lagoon is spent on three things only:
  - the primary action,
  - the active or selected state,
  - progress (GPS acquisition bar).
- Suitability colours are data. They never appear on buttons or chrome.
- **Known tension.** Okabe-Ito blue (`#0072B2`, Moderately) sits close to Lagoon. It is kept because the colour-blind-safe set needs it, but validate in round-1 testing that users don't read a Moderately bar as tappable.
- **Orange contrast.** Orange (`#E69F00`) is about 2:1 on white. That is acceptable only because it always comes with a label.

---

## 3. Typography (artboard 03)

Inter (variable, optical size), set like SF Pro. On iOS builds, SF Pro via the system font is an acceptable swap: the ramp is identical. The ramp mirrors iOS text styles, one step larger for outdoor legibility (C1).

| Style | Token | Size / leading | Weight | Use |
| --- | --- | --- | --- | --- |
| Display | `--text-display` | 64 / 64 | 700, −0.035em | Doc headers only — never in app |
| Large Title | `--text-large-title` | 34 / 40 | 700, −0.022em | One per screen |
| Title 1 | `--text-title-1` | 28 / 34 | 700, −0.02em | Flow-step titles; all-unsuitable headline |
| Title 2 | `--text-title-2` | 22 / 28 | 600, −0.017em | Section and sheet titles |
| Title 3 | `--text-title-3` | 20 / 28 | 600, −0.014em | List row titles (species) |
| Headline | — | 18 / 24 | 600 | Emphasised body |
| Body | `--text-body` | 18 / 26 | 400, 0 | **Minimum for reading text**, including the limitations note |
| Callout | `--text-callout` | 16 / 22 | 400 | Helpers ("0–45 °C") |
| Subhead | `--text-subhead` | 15 / 20 | 500 | Chips, secondary row lines |
| Caption | `--text-caption` | 13 / 18 | 700 caps | Labels like ASSUMED only — never key values |

Rules:

- **Tracking is size-specific, never one value.** Titles tighten as they grow (tokens `--tracking-large-title`, `--tracking-title-1/2/3`); body and smaller stay at 0 and rely on Inter's optical-size axis (`font-optical-sizing: auto`) to open up small text. v0.2 used one −0.02em for every title and −0.01em on body; both were wrong at some size.
- Tabular numerals (`fontVariant: ['tabular-nums']`) on every reading, score, distance and count.
- Respect Dynamic Type / font scale to 200% (WCAG 1.4.4). Rows must reflow, not truncate.
- Emphasis uses weight within Inter. Never mix in a second family.
- Readings are `selectable` on Survey detail (users copy coordinates and values).

---

## 4. Space and shape (artboard 01)

- **Spacing:** 4 pt base. 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64. Use `gap` for spacing, not margin stacks.
- **Touch targets:** primary actions 56–64 pt. Nothing interactive below 44 pt.
- **Shape lock:**
  - chips are 8,
  - actions and fields are 14,
  - cards are 22,
  - badges, pills and bars are full.
- **Nested corners are concentric:** inner radius = outer radius − inset. For example, the segmented control is outer 14 with a 4 inset, so its segments are 10.
- **Continuous corners everywhere:** `borderCurve: 'continuous'`.
- **Status glyphs are SF Symbols.** Their corner geometry belongs to the symbol and is exempt from the radius scale.
- **Elevation:** in-page, one level only. The selected segment uses `boxShadow: 0 1px 3px rgba(0,0,0,0.12)`. Cards use a hairline border, not a shadow. Chrome that floats over a busy surface (map controls, map preview sheet) takes a heavier shadow: controls `0 2px 10px rgba(0,0,0,0.14)`, sheet `0 −6px 24px rgba(0,0,0,0.12)`. Bigger surface, deeper shadow.

### Materials

Bars float; content scrolls under them. No hairline dividers under or above bars — the material itself separates.

| Token | Value | Used on |
| --- | --- | --- |
| `--material-bar` | `rgba(255,255,255,0.78)` + `blur(20px) saturate(180%)` | Tab bar, Confirm bottom bar, Results action bar |
| `--material-float` | `rgba(255,255,255,0.84)` + same blur | Map offline pill, map control stack |
| `--material-dark` | `rgba(0,0,0,0.42)` + same blur | Camera: Cancel, GPS chip, tilt hint, bottom bar |

- Never put a light material on another light material.
- Text on dark material is weight 500+ (vibrancy rule); secondary text there is `#E5E5EA`, not slate.
- History and Species place the tab bar **over** the list (absolute, bottom), so rows visibly pass under it. Screens with nothing behind the bar look borderless — that is the scroll-edge appearance, not a missing divider.
- In React Native: `expo-blur` `BlurView` (`tint="systemChromeMaterial"` on iOS); Android falls back to the solid `--color-bg` bar.
- **Reduce Transparency:** materials become solid (`--color-bg`, dark → `rgba(0,0,0,0.82)`). **Increase Contrast:** solid plus a 1 pt ink top edge.

---

## 5. Components (artboard 04)

| Component | Spec | Native mapping |
| --- | --- | --- |
| Button · Primary | 56 pt, radius 14, accent fill, Body 600. One per screen, bottom of screen. | `Pressable`, press scale 0.97 / 120 ms |
| Button · Secondary | Surface fill, accent text | same |
| Button · Plain | Accent text, no fill, 56 pt hit area | same |
| Button · Busy | Keeps full colour; spinner + "Saving…"; ignores taps | `ActivityIndicator`, `usePreventRemove` while in flight |
| Button · Destructive | Destructive text, plain; never adjacent to a primary | Confirmed via action sheet |
| Segmented (water body) | 4 options, 48 pt segments, **starts with nothing selected** | **Exception:** the native SegmentedControl is ~32 pt tall and can't be empty. Build a custom control that matches iOS timing; justified by C3 and the no-default rule (D-07) |
| Source choice | Pills: "Measured" / "Use assumed 28 °C". One must be chosen. | Custom radio group, `accessibilityRole="radio"` |
| Stepper | − / field / + at 56 pt, unit outside the field, range helper below | **Exception:** UIStepper is 94×32 pt, too small for C3. Decimal keypad when the field is tapped |
| GPS chip | "Finding location… ±34 m · need ±20 m", accent progress bar; ready = ✔ "Location ready ±14 m" | Bar animates `transform: scaleX` |
| Record badges | Saved on this phone · Backed up · Will back up when connected · Backup failed · safe on phone | SF: `iphone`, `checkmark.icloud`, `clock`, `exclamationmark.triangle` |
| Species row / card | Rank lane 12 · glyph lane 28 · content · score lane 36 (fixed widths); ticks at 0.25 / 0.50 / 0.75 | `FlashList` not needed (5 fixed rows) |
| Not saved banner | Warning surface, icon + "Not saved yet" | Persistent until saved |
| Limitations note | Surface fill, info icon, **Body 18**, the not-measured clause in 600 | Always inline under the list |
| Assumed chip | Ink outline, ASSUMED caps + value | Shown on any reading that used a default |

**One label per intent:**

| Intent | Label |
| --- | --- |
| Persist | **Save survey** |
| Go back to the inputs | **Edit conditions** (the nav back title reads "Conditions") |
| Capture tips | **Photo tips** |
| Take the photo again | **Retake** |
| Start | **Start assessment** |

---

## 6. State cycle — spec only, not yet drawn

Every screen in the core flow ships all of these states. Copy follows Appendix A of the case study.

| State | Screen | Layout | Primary action |
| --- | --- | --- | --- |
| Empty | Capture / History | Title 2 "No assessments yet" + Body "Your first takes about 2 minutes." | **Start assessment** |
| Permission needed | Capture | Inline card in place of the viewfinder; other tabs stay usable | Continue · Not now (Android) |
| Analyzing | Results (skeleton) | Skeleton **matches the Results layout exactly**: title bar, 4 chip blocks, 2 tall rows, 3 short rows. Surface-coloured blocks, no shimmer (Reduce Motion safe). | — |
| Rejected · glare | Capture (in place, not a route) | Photo thumbnail + Title 2 "Too much glare" + Body "Stand with the sun behind you and tilt the phone down." | **Retake** · Photo tips |
| Rejected · too dark | Capture (in place) | "Too dark to read the water" + "Move out of shade or wait for more light." | **Retake** |
| GPS timeout | Sheet over Results | "Still finding your location" + current ±m | **Keep trying** · Tips · Cancel survey |
| All unsuitable | Results | Title 1 "None of the 5 species suit these conditions" replaces the ranking emphasis. No "Best match". Lists the limiting factors, then "Measure the real temperature or salinity" / "Retake the photo". | **Edit conditions** |
| Save failed | Results | Inline error-surface banner: "Couldn't save. Nothing was lost." | **Try again** |
| Saved | Saved | ✔ "Saved on this phone" + where the guide lives | **New survey** · View survey |
| Restored, no photo | Survey detail | Surface placeholder "Photo not available — backups don't include photos" | — |

---

## 7. Navigation grammar — spec only

| Transition | Kind | Back behaviour |
| --- | --- | --- |
| First-run screens (value → sign-up → email → privacy → offline maps) | Stack under `Stack.Protected` | When onboarding finishes, **`replace`** into the tabs. Android back from Home exits the app and never shows sign-up again. |
| Tabs: Capture · Map · History · Species · Settings | Peers, no slide animation; each tab keeps its own stack | Re-tapping the active tab pops to its root |
| Start assessment | **`modal`** above the tabs (a self-contained task with its own Cancel) | Cancel → action sheet "Discard this survey?" only if values were entered |
| Camera → Confirm conditions → Results | `push` inside the modal | Back = edit. The photo and inputs are kept (NN/g: preserve input) |
| Save survey → Saved | **`replace`** | One-way door: back can't re-enter the unsaved result or save twice (the UUID also guards this) |
| Saving in flight | — | Back blocked with `usePreventRemove`, visible spinner |
| Photo tips / capture guide | `formSheet`, medium detent | Drag to dismiss |
| GPS timeout | `formSheet`, small detent | Dismiss = Keep trying |
| Delete survey | Native action sheet, destructive role | — |
| Export | Privacy alert → system share sheet | Never a rebuilt share route |
| Map marker | `formSheet` preview → `push` Survey detail | |

---

## 8. Motion — spec only

Frequency gate first:

| Frequency | Elements | Motion |
| --- | --- | --- |
| 100+/day | Tabs, back, keyboard, scroll | Platform default only. Tabs never slide. |
| Tens/day | Button press, row tap, segment select, stepper | Press-in feedback ≤ 150 ms: buttons scale 0.97; rows get a background highlight (no scale) |
| Occasional | Sheets, banners, GPS lock | Sheets present with a critically damped spring (`dampingRatio 1.0`, response 0.35 s) — no overshoot on a sheet the user didn't throw. Bounce (`dampingRatio 0.8`, response 0.3 s) only after a drag release that carried velocity. Banners fade + 8 pt rise, 200 ms, `bezier(0.23, 1, 0.32, 1)` |
| Rare | First successful save | ✔ stroke draw 300 ms, once |

Rules:

- **Data the user is reading never moves for style.** Score bars render at their final width. Results crossfade in (200 ms). No staggered list entrance.
- The GPS bar animates `transform: scaleX` only, as feedback toward 20 m.
- Exits are faster than entrances (≈ 150 ms) when the app triggers them. A user-driven exit (a sheet flicked down) keeps the finger's velocity instead.

Gestures (sheets, map preview, the stepper's press-and-hold):

- **Respond on press, not release.** Press-in starts on pointer-down. The stepper repeats while held (after 400 ms, then every 80 ms), with a selection tick per step.
- **Track 1:1, then hand off velocity.** A dragged sheet follows the finger from where it was grabbed; on release the spring starts at the release velocity (Reanimated `withSpring(target, { velocity })`).
- **Pick the detent from the projected end point,** not the release point: `projected = y + (v / 1000) * 0.998 / (1 − 0.998)`, then snap to the nearest detent. A quick flick down dismisses even from high up.
- **Rubber-band past the top detent** (`(x * d * 0.55) / (d + 0.55 * |x|)`); never a hard stop.
- **Interruptible.** A sheet that is closing can be grabbed again and follows the finger from its on-screen position. Input is never locked during a transition — except while saving (§7).
- **Same path in and out.** Photo tips and the map preview rise from the bottom and leave downward. The map preview grows from the tapped marker's side of the screen, not from the centre.
- **Hint toward the outcome.** The camera's tilt hint nudges its phone glyph in the direction to tilt (4 pt, once per hint, skipped under Reduce Motion).
- Reduce Motion: all spatial motion becomes crossfades.
- Target: 60 fps on a release build on an entry-level Transsion-class Android (C7).

## 9. Haptics — spec only

| Event | Haptic |
| --- | --- |
| Stepper value passes a step; segment selected | `selectionAsync` |
| GPS reaches ≤ 20 m (once per assessment) | Light impact |
| Survey saved | `notificationAsync(Success)` on the same frame as the ✔ |
| Photo rejected | `notificationAsync(Warning)` |
| Save failed | `notificationAsync(Error)` |
| Scroll, typing, loops | Never |

Haptics never carry meaning alone. Settings has a haptics toggle (case study §8).

---

## 10. Slop pre-flight (v0.2)

| Check | Result |
| --- | --- |
| Accent hues | 1 (Lagoon; dark variant is the same role) ✔ |
| Corner radii | 8 / 14 / 22 / full + concentric 10 ✔ (5 / 6 / 12 px strays removed) |
| Type sizes off-ramp | 0 ✔ (20 / 15 / 13 promoted to tokens; 12 and 17 removed) |
| Emoji in chrome | 0 ✔ |
| Gradients | 0 ✔ |
| Duplicate labels per intent | 0 ✔ ("Edit" → "Edit conditions") |
| Hard-coded semantic hex | Warning, error, destructive and on-accent are bound to tokens ✔ |

## 11. Open items

1. **Paper:** on artboard *05b — Results · Dark*, the status-bar signal/wifi/battery paths are still black on black. Set their fill to `#FFFFFF`.
2. **Paper:** draw §6 states (at least Analyzing skeleton, Rejected · glare, All unsuitable), §7 as a flow board, and §8–9 as a spec board.
3. Add dark tokens for error and destructive.
4. Appllama MCP wasn't connected, so no reference screens were studied. Before finalising Results and Capture, study 10+ real result and score screens and camera-capture screens (e.g. plant ID and document-scan apps).
5. Validate the Moderately-blue vs Lagoon confusion and the custom 48 pt segmented control in round-1 usability tests (case study §12).
6. **Paper:** add the v0.3 tokens (`--tracking-large-title`, `--tracking-title-1/2/3`, `--material-bar/float/dark`), set `--tracking-body` to 0, and retrack the type ramp on artboard 03 and both Results artboards. The HTML screens ([screens/index.html](screens/index.html)) already use them.
7. **Paper (#95):** these screens were built in code without a design. Draw them: History select mode for export (Select / Cancel in the header, check circles in the rows, an **Export GeoJSON** primary in the bottom bar), Saved areas (area cards with state, size, Resume download and Remove area), the Map's **Save this area** panel with its download progress, the legend popover, and the plain-ground "Map not available here" state. Code: `ISDA/src/screens/MapScreen/`, `HistoryScreen.tsx`.

## 12. Brand mark

Assets live in [brand/](brand/): app icon package in `brand/linaw-icon/`, logo lockups in `brand/logo/`, review sheet `brand/brand-sheet.png`.

- **Concept.** A lens (the camera, clear water) cut by a water-surface wave, with a fish seen plainly beneath it. *Linaw* means clarity.
- **App icon.** Solid Lagoon `#005A9C` field, white lens, Lagoon wave and fish, white eye. No gradient, glow or shadow (§10). Source spec: `brand/linaw-icon/tmp/work/spec.json`; regenerate with the `app-icon-gen` skill rather than editing the layers.
- **Logo.** The mark inverted for a white ground (Lagoon disc, white wave and fish) plus "Linaw" in Inter 700 at −0.022em, outlined to paths. Disc ≈ 1.5× cap height; gap ≈ 0.2× disc.
- **Dark.** Disc `#4DA3E8` (dark accent) with black wave and fish, wordmark `#F5F5F7`.
- **Don'ts.** Don't recolour the disc with a suitability colour, add a tagline inside the lockup, or set the wordmark in another family.
