---
name: linaw-design-system
description: The Linaw app's design system (colour, type, space, shape, materials, components, copy, states, navigation, motion, haptics) and how to apply it in the React Native app under ISDA/. Use this skill whenever you build, restyle, review or fix any UI in Linaw (formerly ISDA): a screen, a component, a button, a list row, a banner, a sheet, an empty or error state, dark mode, an animation, a haptic, or UI copy. Use it even when the request doesn't say "design system", for example "add the results screen", "make the stepper bigger" or "why does this look off?". Every value in the app comes from this skill's theme, so read it before writing any StyleSheet.
---

# Linaw design system (v1.0)

Linaw is a field tool. People use it outdoors, often in strong sun and with wet hands, sometimes with older eyes and often offline. They photograph a pond or lake, and the app ranks five fish species for that water. Every rule here comes from those conditions. When a rule seems fussy, the reason is usually one of these:

- **C1 sunlight:** high contrast, large type, nothing light grey.
- **C3 wet hands and gloves:** big targets, nothing below 44 pt.
- **Offline:** state is always visible ("Saved on this phone", "Offline · checks still work").
- **Science honesty:** the score is an estimate, and the app shows what it can't see.

**The look ("Lagoon + lime"):** a warm paper ground with white cards, tight heavy headlines, grainy illustrations of the five fish, Lagoon for links and the brand surface, and one lime colour for the capture action. Capture is the app's one job, so it's the raised lime button in the middle of the tab bar and the big card on Home.

**Source of truth:** `docs/DESIGN_SYSTEM.md` (v1.0). This skill holds the same decisions and how each maps onto this React Native codebase. If the doc and this skill disagree, the doc wins: fix the skill in the same change. The Paper file "ISDA Design System" still shows v0.3; don't copy values from it.

## The four principles

1. **Legible in sunlight.** Key values and interactive text need 7:1. Body text is at least 18 pt. Secondary text is `slate`, never lighter.
2. **Words before numbers.** The class label ("Highly suitable") and the limiting factor ("Limited by: cloudiness") lead. The 0–1 score is a supporting bar and number.
3. **Never colour alone.** Every state pairs a colour with a shape and a word. The selected tab is Lagoon *and* sits on a lozenge *and* has a heavier label.
4. **Say what we can't see.** Oxygen, pH and chemicals aren't measured. The limitations note sits beside every result: in full beside fresh results, and on a saved survey as its short lead, one tap from the rest.

## How to build UI in this app

The code lives in `ISDA/src/`:

| Path | What's there |
| --- | --- |
| `src/theme/` | Tokens (`colors`, `typography`, `layout`, `motion`, `species`), `ThemeProvider`, `useTheme()`, `createStyles()`, accessibility hooks, `haptics` |
| `src/components/` | The component kit. Import from `src/components` (the index file) |
| `src/app/navigation/` | `MainNavigator` (tabs and routes), `FloatingTabBar`, `tabBar.tsx` (platform switch, `useTabScreenInsets`, `AboveTabBar`) |
| `src/screens/ComponentGallery/` | Every component in every state, in light and dark. Use it to check your work |

Work in this order:

1. **Reuse before you build.** Check whether a kit component already does the job:
   - actions: `Button` (primary, signal, secondary, plain, destructive), `IconButton`, `Chip`/`ChipRow`;
   - containers and headings: `Card`, `SectionHeader`, `ListGroup`/`ListRow`, `SectionLabel`, `Material`/`ActionBar`, `StatusBarScrim`;
   - values: `StatTile`/`StatGrid`, `RecordBadge`, `AssumedChip`, `GpsChip`;
   - input: `FieldGroup`, `SegmentedControl`, `SourceChoice`, `Stepper`, `TextField`;
   - results: `SpeciesRow`, `ScoreBar`, `SuitabilityGlyph`, `LimitationsNote`, `CantMeasureCard`;
   - pictures: `FishIllustration`, `FishTile`, `WaterScene`, `PhoneScene`, `Icon`;
   - states: `Banner`, `EmptyState`, `SkeletonBlock`/`ResultsSkeleton`;
   - camera chrome: `CameraIconButton`, `Reticle`, `CameraHint`, `Shutter`.

   Screens compose these. A screen that draws its own button is a bug.
2. **Never write a raw value.** Colours come from `theme.colors.*`. Sizes come from `space`, `inset`, `radius`, `touch`, `lanes`, `nav`. Text uses `<Text variant=…>`. No hex, rgba, `fontSize` or `borderRadius` literal belongs outside `src/theme/`. The checker enforces this (step 6).
3. **Style through `createStyles`.** Styles then follow light and dark mode automatically:
   ```tsx
   const useStyles = createStyles(t => ({
     card: { backgroundColor: t.colors.card, borderRadius: radius.card, padding: space[16], gap: space[12], ...shape.continuous },
   }));
   function Thing() { const s = useStyles(); … }
   ```
4. **Respect the chrome.** Tab screens pad with `useTabScreenInsets()` so the last row clears the floating bar, and pin bottom controls with `AboveTabBar`. A screen without a header that scrolls under the status bar renders `<StatusBarScrim />` last. See `references/states-navigation.md`.
5. **Ship every state.** A screen in the core flow has empty, loading (a skeleton shaped like the content), error and success states. Copy for each is in `references/states-navigation.md`.
6. **Run the checker** from the repo root before you call the work done:
   ```
   node .claude/skills/linaw-design-system/scripts/check-design.js ISDA/src
   ```
   It flags raw hex and rgba colours, font sizes off the ramp, radii off the scale, spacing nudged off the 4-pt grid (`space[4] + 2`), touch targets under 44, `Touchable*`, emoji, and banned label wording. Fix what it finds, or justify the exception in a comment containing `design-exception:`.
7. **Look at it** on the target screen or in `ComponentGalleryScreen`, in light and dark, at large font scale, and on Android (the floating bar) as well as iOS.

When you need a new component, read `references/components.md` first. Build it in `src/components/` from the tokens, export it from the index file and add it to the gallery. If the design system has no answer, don't invent one quietly: pick the closest existing pattern, then flag the gap to the user so `docs/DESIGN_SYSTEM.md` §13 (Open items) can record it.

## Tokens at a glance

Full tables, dark values and contrast ratios are in `references/tokens.md`.

**Colour roles** (light / dark): `bg` #F4F3EE / #0A1312 (paper) · `card` #FFFFFF / #152120 · `surface` #EBEAE3 / #1E2C2A · `ink` #0F1E1C / #EEF3F0 · `slate` #45514F / #B4C2BE · `hairline` #DDDCD4 / #273634 · `accent` #00548F / #5AAEEA · `accentSoft` · `primary` (ink pill) / `onPrimary` · `signal` #CBEA5B (lime) / `onSignal` · `brand` #005A9C / #0B4E84 with `onBrand` and `onBrandSecondary` · `warningBg/Fg` · `errorBg/Fg` · `destructive` · `pressed` · `navBar`, `navInactive`, `navIndicator`, `navEdge`.

**Each colour has its jobs and no others:**

- **Ink** fills the one primary button on a screen and sets every key value.
- **Lagoon `accent`** is interactive text: links ("See all"), plain buttons, selection, focus.
- **Lagoon `brand`** is a surface: the capture hero, the guide's pages, the camera primer's picture.
- **Lime `signal`** is capture (the Home hero's shutter), progress, and the forward button on the brand surface. It is **never text or an icon on a light ground** (1.2:1); text on lime is ink.
- **Suitability colours** (green #009E73, blue #0072B2, orange #E69F00, red-orange #D55E00) are *data*. They never appear on buttons, tabs or other chrome.
- **Species tints** (`speciesTintFor(id, scheme)`) are identity, behind fish illustrations only. They never mean suitability.

**Type ramp.** Use `<Text variant>`:

| variant | size/leading | weight | use |
| --- | --- | --- | --- |
| `display` | 40/44 | 700, −0.03em | Home's question and the guide's first page; one per screen |
| `largeTitle` | 34/40 | 700, −0.022em | tab screen titles |
| `title1` | 28/34 | 700, −0.02em | hero card title, guide pages, flow steps, primer |
| `title2` | 22/28 | 600, −0.017em | sheet titles, empty states |
| `title3` | 20/28 | 600, −0.014em | section headers (sentence case), card titles, species names |
| `headline` | 18/24 | 600 | emphasised body, row titles, button labels, stat values |
| `body` | 18/26 | 400 | **minimum for reading text** |
| `callout` | 16/22 | 400 | helpers ("0–45 °C"), scores, links |
| `subhead` | 15/20 | 500 | chips, secondary row lines (rows use 400) |
| `footnote` | 14/20 | 400 | small print only |
| `caption` | 13/18 | 700, caps, +0.06em | ASSUMED and grouped-list labels only |
| `label` | 13/18 | 500 | tab bar labels only |

Tracking is built into the variants. Numbers people read take `tabular`. Emphasis comes from weight within the one family; scientific names are the only italics.

**Space:** 4-pt base, `space[4|8|12|16|24|32|48|64]`, gutter 20 (`space.gutter`), named insets in `inset.*`. Use `gap`, not stacked margins.

**Shape lock:** `radius.chip` 8 (data labels) · `radius.thumb` 12 (thumbnails, fish tiles) · `radius.segment` 12 · `radius.control` 16 (fields, steppers, banners, tracks) · `radius.card` 24 (cards, list groups) · `radius.hero` 32 (hero card, sheets, the fish page's sheet) · `radius.full` (buttons, chips, badges, icon buttons, the nav bar). Buttons are pills. Nested corners are concentric. Every rounded view gets `shape.continuous`.

**Touch:** primary actions 56 (`touch.primary`). Nothing interactive under 44 (`touch.min`); use `hitSlop` when the visual must be smaller.

**Elevation:** white cards lift off the paper with `elevation.card` in light mode only (dark cards are lighter than the ground instead). The floating bar uses `elevation.float`, map controls and the hero's shutter `elevation.floatControl`, the selected segment `elevation.segment`.

## Navigation in one paragraph

Tabs are **Home · Map · [Capture] · History · Fish**. Capture is never a page: it opens the assessment as a `fullScreenModal` over whichever tab you're on. On iOS 26+ the bar is the system's Liquid Glass tab bar (Capture is a tab with selection off; on iOS 27+ it's the `prominent` tab). On Android and iOS before 26 it's `FloatingTabBar`: the iOS 26 bar's layout on a solid capsule (no glass), floating 16 from the sides on the safe-area line, with Capture as the middle tab and a Lagoon selection lozenge that springs between tabs. Settings and a fish's page push over the tabs; the guide ("How Linaw works") is a full-screen modal; Photo tips, What Linaw can't measure, Privacy and the map preview are Linaw's own edge-to-edge `Sheet` (not the system form sheet, which floats inset on iOS 26). Full grammar in `references/states-navigation.md`.

## Components and copy

Exact specs are in `references/components.md`. The rules people most often get wrong:

- **One primary button per screen**, at the bottom: the ink pill. Capture actions use `variant="signal"` (lime). A destructive button is never next to a primary; it's confirmed through an action sheet.
- **Busy buttons keep their full colour**, show a spinner with "Saving…", and ignore taps. They don't grey out.
- **The water-body segmented control starts with nothing selected** (decision D-07). Don't add a default.
- **Species rows have fixed lanes** so columns line up. With a species id, a row leads with its `FishTile` and the class glyph sits beside the class words.
- **Score bars render at their final width.** The data never animates in.
- **Fish pictures are identity, never data.** The class glyph and words carry suitability.
- **One label per intent.** These are the only allowed wordings:

| Intent | Label |
| --- | --- |
| Persist and rank (Conditions → Results, one step) | **Save and score** |
| Leave the results | **Done** (with **New survey** beside it) |
| Capture tips | **Photo tips** |
| Take the photo again | **Retake photo** on the rejected screen; **Retake** beside Save and score |
| Start | **Start assessment** |
| Open the guide | **How Linaw works** |
| More of a section | **See all** |

Never use "Submit", "Save" alone, "Edit" alone, "Help", "Tips" alone, "Retry" or "Get started". "Try again" is reserved for a failed save or load.

## Pictures

- Chunky shapes with grainy gradients; no glows or photos. Moving pictures are Lotties (`LottiePicture`, files in `src/assets/lottie`, built by `docs/brand/lottie/build-lottie.mjs`). Pictures look the same in light and dark.
- Empty and error screens pass `EmptyState` a `picture`: `checks`, `areas`, `trouble` or `missing`.
- The five fish come from `src/theme/species.ts` (240 × 120 grid); the swimming Lotties bend the same art, so rebuild both after a change. Use `FishTile` in rows and `FishIllustration` for heroes. Docs copies: `docs/brand/species/` (`node docs/brand/species/build-species.mjs`).
- Pictures are decorative (`accessible={false}`), except a fish's page hero, which is labelled.

## Motion and haptics

Read `references/motion-haptics.md` before animating anything. The short version:

- **Gate motion by frequency.** Back, scroll and keyboard get platform defaults; tabs crossfade (180 ms) and never slide. A route that swaps scenes (the assessment's phases, signing in or out) wraps them in `SceneTransition`. Presses get feedback within 150 ms: buttons scale to 0.97, icon buttons to 0.94, tab bar tabs to 0.92, and rows get a background highlight with no scale.
- **Data the user is reading never moves for style.** No staggered list entrances; results appear at their final state.
- **Moving pictures** run only on a fish's page hero, the Home hero, the guide's first two pages, the camera primer and empty states. Never in lists.
- **Reduce Motion:** spatial motion becomes a crossfade, and moving pictures hold a still frame. `useReduceMotion()` gives the flag.
- **Haptics come from `haptics` in `src/theme/haptics.ts`.** Never call a vibration API directly. A haptic never carries meaning on its own.

## Pre-flight before handing work back

Run the checker, then confirm:

- Lagoon, lime, ink and the data colours each do only their jobs. No lime text on a light ground.
- Radii are only 8, 12, 16, 24, 32 or full.
- No type size off the ramp; at most one `display` per screen.
- No emoji in chrome, and no gradients outside illustrations.
- Every state has a colour, a shape and a word.
- Labels match the one-label-per-intent table.
- The last row clears the floating tab bar, and nothing scrolls under the status bar unscrimmed.
- Light and dark both checked; text at 200% font scale reflows without truncating key values.
- Nothing interactive is under 44 pt.

## Reference files

| File | Read it when |
| --- | --- |
| `references/tokens.md` | You need an exact colour, contrast ratio, type metric, spacing, shape, elevation or material value |
| `references/components.md` | You're building or changing any component, or composing a screen |
| `references/states-navigation.md` | You're building a screen: its states, copy, route type, and how it sits with the tab bar and status bar |
| `references/motion-haptics.md` | You're adding animation, gestures or haptics |
| `references/react-native.md` | You need to know what's installed in this bare RN 0.88 app, the fallbacks in use (blur, fonts, haptics, icons, tabs), and how to upgrade them |
| `scripts/check-design.js` | Run it; you don't need to read it |
