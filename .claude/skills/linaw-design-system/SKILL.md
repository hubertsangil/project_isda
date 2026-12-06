---
name: linaw-design-system
description: The Linaw app's design system (colour, type, space, shape, materials, components, copy, states, navigation, motion, haptics) and how to apply it in the React Native app under ISDA/. Use this skill whenever you build, restyle, review or fix any UI in Linaw (formerly ISDA): a screen, a component, a button, a list row, a banner, a sheet, an empty or error state, dark mode, an animation, a haptic, or UI copy. Use it even when the request doesn't say "design system", for example "add the results screen", "make the stepper bigger" or "why does this look off?". Every value in the app comes from this skill's theme, so read it before writing any StyleSheet.
---

# Linaw design system

Linaw is a field tool. People use it outdoors, often in strong sun and with wet hands, sometimes with older eyes and often offline. They photograph a pond or lake, and the app ranks five fish species for that water. Every rule here comes from those conditions. When a rule seems fussy, the reason is usually one of these:

- **C1 sunlight:** high contrast, large type, nothing light grey.
- **C3 wet hands and gloves:** big targets, nothing below 44 pt.
- **Offline:** state is always visible ("Saved on this phone", "Will back up when connected").
- **Science honesty:** the score is an estimate, and the app shows what it can't see.

The direction is Apple-like restraint. The ground is white. Display type is tight and heavy; reading type is regular. There is one accent colour, Lagoon.

**Source of truth:** `docs/DESIGN_SYSTEM.md`, which mirrors the Paper file "ISDA Design System". This skill holds the same decisions, the exact measurements taken from `docs/screens/index.html`, and how each one maps onto this React Native codebase. If the doc and this skill disagree, the doc wins: fix the skill in the same change.

## The four principles

1. **Legible in sunlight.** Key values need 7:1 contrast. Body text is at least 18 pt. No light-grey text: secondary text is `slate` (#424245), never lighter.
2. **Words before numbers.** The class label ("Highly suitable") and the limiting factor ("Limited by: cloudiness") lead. The 0–1 score is a supporting bar and number.
3. **Never colour alone.** Every state pairs a colour with a shape and a word. Highly suitable is green, a ✔ circle and the words "Highly suitable".
4. **Say what we can't see.** Oxygen, pH and chemicals aren't measured. The limitations note sits beside every result, never behind a link.

## How to build UI in this app

The code lives in `ISDA/src/`:

| Path | What's there |
| --- | --- |
| `src/theme/` | Tokens (`colors`, `typography`, `layout`, `motion`), `ThemeProvider`, `useTheme()`, `createStyles()`, accessibility hooks |
| `src/components/` | The component kit. Import from `src/components` (the index file) |
| `src/screens/ComponentGallery/` | Every component in every state, in light and dark. Use it to check your work |

Work in this order:

1. **Reuse before you build.** Check whether a kit component already does the job: `Button`, `Text`, `Card`, `FieldGroup`, `SegmentedControl`, `SourceChoice`, `Stepper`, `GpsChip`, `RecordBadge`, `Banner`, `LimitationsNote`, `AssumedChip`, `SpeciesRow`, `ScoreBar`, `SuitabilityGlyph`, `Icon`, `Material`/`ActionBar`, `EmptyState`, `Skeleton`, `SectionLabel`, `TextField`, and the camera chrome (`CameraIconButton`, `Reticle`, `CameraHint`, `Shutter`). Screens compose these. A screen that draws its own button is a bug.
2. **Never write a raw value.** Colours come from `theme.colors.*`. Sizes come from `space`, `radius`, `touch`. Text uses `<Text variant=…>`. No hex, `fontSize` or `borderRadius` literal belongs outside `src/theme/`. The checker script enforces this (step 5).
3. **Style through `createStyles`.** Styles then follow light and dark mode automatically:
   ```tsx
   const useStyles = createStyles(t => ({
     card: { backgroundColor: t.colors.surface, borderRadius: radius.card, padding: space[16], gap: space[12] },
   }));
   function Thing() { const s = useStyles(); … }
   ```
4. **Ship every state.** A screen in the core flow has empty, loading (a skeleton that matches the real layout), error and success states. Copy for each is in `references/states-navigation.md`.
5. **Run the checker** from the repo root before you call the work done:
   ```
   node .claude/skills/linaw-design-system/scripts/check-design.js ISDA/src
   ```
   It flags raw hex colours, font sizes off the ramp, radii off the scale, touch targets under 44, `TouchableOpacity`, and disallowed label wording. Fix what it finds, or justify the exception in a comment containing `design-exception:`.
6. **Look at it** in `ComponentGalleryScreen` or on the target screen, in both light and dark, at large font scale.

When you need a new component, read `references/components.md` first. Build it in `src/components/` from the tokens and add it to the gallery and the index file. If the design system has no answer, don't invent one quietly: pick the closest existing pattern, then flag the gap to the user so `docs/DESIGN_SYSTEM.md` §11 (Open items) can record it.

## Tokens at a glance

Full tables, including dark values and contrast ratios, are in `references/tokens.md`.

**Colour roles** (light / dark): `bg` #FFFFFF / #000000 · `surface` #F5F5F7 / #1C1C1E · `ink` #1D1D1F / #F5F5F7 · `slate` #424245 / #C7C7CC · `hairline` #D2D2D7 / #38383A · `accent` #005A9C / #4DA3E8 · `accentSoft` #E8F1F9 / #0E2A40 · `onAccent` #FFFFFF / #000000 · `warningBg/Fg` · `errorBg/Fg` · `destructive`.

**One accent, locked.** Lagoon is spent on three things only: the primary action, the active or selected state, and progress (the GPS bar). Plain and secondary buttons use it as text colour, which counts as "action". The four suitability colours are *data*: green #009E73, blue #0072B2, orange #E69F00, red-orange #D55E00. They never appear on buttons, tabs or other chrome.

**Type ramp.** Use `<Text variant>`:

| variant | size/leading | weight | use |
| --- | --- | --- | --- |
| `largeTitle` | 34/40 | 700, −0.022em | one per screen |
| `title1` | 28/34 | 700, −0.02em | flow-step titles; "None of the 5 species…" |
| `title2` | 22/28 | 600, −0.017em | section and sheet titles, empty states |
| `title3` | 20/28 | 600, −0.014em | species row titles |
| `headline` | 18/24 | 600 | emphasised body, row titles, button labels |
| `body` | 18/26 | 400 | **minimum for reading text** |
| `callout` | 16/22 | 400 | helpers ("0–45 °C"), scores |
| `subhead` | 15/20 | 500 | chips, secondary row lines |
| `footnote` | 14/20 | 400 | small print under a section only |
| `caption` | 13/18 | 700, caps, +0.06em | ASSUMED and section labels only, never key values |

Display (64) exists only in docs, never in the app. Tracking is size-specific, not one value: the variants already carry it. Numbers people read (readings, scores, distances, counts) take `tabular`. Emphasis comes from weight within the one family; never add a second typeface.

**Space:** 4-pt base, `space[4|8|12|16|24|32|48|64]`. Use `gap` for spacing, not stacked margins. Screen gutters are 20 (`space.gutter`).

**Shape lock:** `radius.chip` 8 · `radius.control` 14 (buttons, fields, segmented) · `radius.card` 22 · `radius.full` (badges, pills, bars). Nested corners are concentric, so inner = outer − inset: the segmented control is 14 outer with a 4 inset, so its segments are 10 (`radius.segment`). Every rounded view gets `borderCurve: 'continuous'` (`shape.continuous`). Status glyph geometry belongs to the symbol and is exempt.

**Touch:** primary actions 56 pt (`touch.primary`). Nothing interactive is under 44 (`touch.min`); use `hitSlop` when the visual must be smaller.

**Elevation:** one level in-page. Cards use a hairline border, never a shadow. The selected segment uses `elevation.segment`. Chrome that floats over a busy surface goes heavier: `elevation.floatControl` for map controls, `elevation.sheet` for the map preview sheet.

**Materials:** bars float and content scrolls under them, with no hairline under a bar. Use `<Material kind="bar|float|dark">`. Never stack a light material on a light material. Text on the dark material is weight 500 or more, and its secondary text is #E5E5EA. Reduce Transparency turns materials solid.

## Components and copy

Exact specs are in `references/components.md`. The rules people most often get wrong:

- **One primary button per screen**, at the bottom. A destructive button is never next to a primary; it's confirmed through an action sheet.
- **Busy buttons keep their full colour**, show a spinner with "Saving…", and ignore taps. They don't grey out.
- **The water-body segmented control starts with nothing selected** (decision D-07). Don't add a default.
- **The species row lanes have fixed widths:** rank 12 · glyph 28 · content flex · score 36, so columns line up across rows. Ranks 1–2 are the detailed row with a score bar; ranks 3–5 are compact.
- **Score bars render at their final width.** The data never animates in.
- **One label per intent.** These are the only allowed wordings:

| Intent | Label |
| --- | --- |
| Persist | **Save survey** |
| Back to the inputs | **Edit conditions** (the nav back title reads "Conditions") |
| Capture tips | **Photo tips** |
| Take the photo again | **Retake** |
| Start | **Start assessment** |
| Confirm conditions → Results | **See suitability** |

Never use "Submit", "Save" alone, "Edit" alone, "Help", "Try again" for a retake, or "Get started". "Try again" is reserved for a failed save.

## Motion and haptics

Read `references/motion-haptics.md` before animating anything. The short version:

- **Gate motion by frequency.** Tabs, back, scroll and keyboard happen 100+ times a day and get platform defaults only; tabs never slide. Presses happen tens of times a day and get feedback within 150 ms: buttons scale to 0.97 over 120 ms, and rows get a background highlight with no scale. Sheets and banners are occasional and get their spring or fade. Only the first save gets the ✔ stroke draw.
- **Data the user is reading never moves for style.** No staggered list entrances; results crossfade in over 200 ms.
- **Reduce Motion:** all spatial motion becomes a crossfade. `useReduceMotion()` gives the flag.
- **Haptics come from `haptics` in `src/theme/haptics.ts`.** Never call a vibration API directly. A haptic never carries meaning on its own.

## Pre-flight before handing work back

Run the checker, then confirm:

- One accent hue, and suitability colours appear only as data.
- Radii are only 8, 14, 22, full, or concentric 10.
- No type size off the ramp.
- No emoji in chrome and no gradients.
- Every state has a colour, a shape and a word.
- Labels match the one-label-per-intent table.
- Light and dark both checked; text at 200% font scale reflows without truncating key values.
- Nothing interactive is under 44 pt.

## Reference files

| File | Read it when |
| --- | --- |
| `references/tokens.md` | You need an exact colour, contrast ratio, type metric, spacing, elevation or material value |
| `references/components.md` | You're building or changing any component, or composing a screen |
| `references/states-navigation.md` | You're building a screen: its states, copy and route type (push, modal, replace, formSheet) |
| `references/motion-haptics.md` | You're adding animation, gestures or haptics |
| `references/react-native.md` | You need to know what's installed in this bare RN 0.88 app, the fallbacks in use (blur, fonts, haptics, icons), and how to upgrade them |
| `scripts/check-design.js` | Run it; you don't need to read it |
