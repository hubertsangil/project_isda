# Components

Every component lives in `ISDA/src/components/` and is exported from `src/components/index.ts`. The measurements below come from the spec (DESIGN_SYSTEM.md §5) and the HTML screens (`docs/screens/index.html`), which use the same tokens as Paper.

## Contents
- Text, SectionLabel, FieldGroup, TextField
- Camera chrome (CameraIconButton, Reticle, CameraHint, Shutter)
- Button (primary, secondary, plain, destructive, busy)
- Card
- SegmentedControl
- SourceChoice
- Stepper
- GpsChip
- RecordBadge
- Banner (warning, error)
- LimitationsNote
- AssumedChip
- SuitabilityGlyph, ScoreBar, SpeciesRow
- Material
- EmptyState, Skeleton
- Icon
- Composing screens

---

## Text
`<Text variant="body" color="ink|slate|accent|…" weight? tabular? selectable?>`
- The default variant is `body` and the default colour is `ink`.
- `maxFontSizeMultiplier` defaults to 2 (200%).
- Inline emphasis: nest `<Text weight="600">`.

## SectionLabel
The uppercase label above grouped lists ("THIS WEEK", "BACKUP"): `caption`, weight 600, tracking +0.06em, `slate`. Padding is 20 at the sides, 14 above (20 above a later section) and 6 below.

## Button
| Variant | Fill | Text | Notes |
| --- | --- | --- | --- |
| `primary` | accent | onAccent, `headline` (18/600) | One per screen, at the bottom of the screen |
| `secondary` | surface | accent | Sits beside or below the primary |
| `plain` | none | accent | Still has a 56 hit area. `tone="onDark"` makes the label white on the camera material |
| `destructive` | none | destructive | Never adjacent to a primary. Confirm through an action sheet |

- Height 56, radius 14, continuous corners, horizontal padding 18. Full width by default; `fit` makes it hug its content (the "Edit conditions" button in the Results action bar).
- **Press:** scale to 0.97 over 120 ms on press-in (native driver). Release returns over 120 ms. Under Reduce Motion, use opacity 0.85 instead.
- **Busy:** `busy` keeps the full colour, swaps the label for a spinner plus `busyLabel` (default "Saving…"), sets `accessibilityState.busy`, and ignores presses. The screen also blocks back (`usePreventRemove`) while a save is in flight.
- **Disabled:** used rarely. Prefer explaining why the action isn't ready (see GpsChip). A disabled button keeps its fill at 40% opacity and its label.
- Two-button bars: `gap` 10. In the Results action bar, the secondary is `fit` and the primary fills the rest.
- Labels follow the one-label-per-intent table in SKILL.md.

## Card
- Radius 22, continuous corners, hairline border, no shadow.
- `tone="surface"` (the default) fills with surface and drops the border, as in the Saved summary. `tone="plain"` uses a bg fill with a hairline border.
- Padding: 6 vertical, 18 horizontal for list cards (rows bring their own padding); 16 for content cards. Rows inside a card are separated by a hairline `borderBottom`, except the last row.

## FieldGroup
Every input group on Confirm conditions has the same header: a label in `headline` (18/600) ink, with optional "Required" in `subhead` slate aligned to the right. The group's gap is 10 for the segmented control and 12 for the pills and stepper.

## SegmentedControl (water body)
- 4 options: **Pond · River · Lake · Coastal**.
- Container: padding 4, gap 4, radius 14, surface fill, so its outer height is 56.
- Segments: flex 1, height 48, radius 10 (concentric: 14 − 4).
  - Selected: bg fill (dark theme: #3A3A3C), `elevation.segment` shadow, `callout` 600 ink.
  - Unselected: no fill, `callout` 500 slate.
- **Starts with nothing selected** (`value: null`). There's no default option, by decision D-07: a wrong default silently skews the score.
- Selecting fires `haptics.selection()`. The fill swaps instantly; this is high-frequency feedback, so no spring.
- Accessibility: `accessibilityRole="radiogroup"`, and each segment has `role="radio"` with `checked`.
- This is a justified exception to the native control, which is about 32 pt tall and can't be empty.

## SourceChoice (temperature and salinity source)
- Pills: "Measured" / "Use assumed 28 °C" (salinity: "Use assumed 0 ppt"). One must be chosen, and there's no default.
- Row gap is 8. Each pill: height 44, horizontal padding 16, gap 8, radius full, border 1.5.
  - Unselected: no fill, hairline border, `callout` 500 ink.
  - Selected: accentSoft fill, accent border, `callout` 600 accent, and a leading 18 check icon, so the state isn't shown by colour alone.
- Accessibility: a radio group, the same as the segmented control.

## Stepper
- Row with gap 12: [− 56×56] [field, flex, 56 tall] [+ 56×56] [unit, a 40 lane].
  - The − and + buttons: radius 14, surface fill, accent glyph.
  - The field: radius 14, 1.5 hairline border, centred value in `title2` 600 ink, tabular.
  - The unit sits **outside** the field, in a 40-wide lane, `body` 500 ink ("°C", "ppt").
- The range helper goes below the row in `subhead` slate: "0–45 °C", "0 means fresh water. Brackish ponds are usually 10–35 ppt — measure if you can."
- Tapping the field opens the decimal keypad (`keyboardType="decimal-pad"`).
- **Press-and-hold** repeats the step: the first step happens on press-in, the repeat starts after 400 ms, then fires every 80 ms. Each step fires `haptics.selection()`.
- At a limit, that edge's button is disabled and the value clamps to the range.
- Accessibility: `accessibilityRole="adjustable"`, with `accessibilityActions` increment and decrement. The value is read with its unit.
- When the source is "assumed", the stepper is replaced by the value with an `AssumedChip`; you can't edit an assumed value.
- This is a justified exception to UIStepper (94×32), which is too small for wet hands (C3).

## GpsChip
Taken from the camera screen (03 — Camera) in `docs/screens/index.html`.
- **Searching:** a row with a `location` icon (18) and "Finding location…" in `subhead` 600, then the accuracy "±34 m" in `subhead` 400 in the secondary colour, tabular. Below the row:
  - an accent progress bar: 4 tall, radius full, on a track. Its fill animates `transform: scaleX` only, from the current accuracy toward 20 m.
  - a helper line in `footnote` in the secondary colour. The default is "Need ±20 m to save". On the camera it's "Need ±20 m to save · keep framing".
- **Ready:** a `checkCircle` icon plus "Location ready" and "±14 m". No bar or helper.
- **Chip:** radius 14 (`control`, because it holds several lines), padding 10 vertical and 14 horizontal, gap 8. The caller sets the width; on the camera it fills the space between two 44 slots.
- **On the camera** (`on="dark"`): dark material fill, white text, secondary #E5E5EA, track rgba(255,255,255,0.3). **On light screens:** surface fill, ink and slate text, hairline track.
- When accuracy first reaches 20 m or better, fire `haptics.light()` once per assessment.
- GPS never blocks the shutter. It only blocks **Save survey**, and the photo is kept while the user waits (case study §7.1).

## TextField
Added during the AuthScreen migration. The spec only says "fields are 14", so the rest of this follows the Stepper field and Apple form conventions.
- An always-visible label above the field in `headline`. Never rely on the placeholder alone.
- The field: min height 56, radius 14, continuous corners, a 1.5 hairline border, bg fill. Input text is `body` in ink, with 16 horizontal padding.
- **Focus:** accent border (the active state).
- **Error:** errorFg border, plus a warning icon and an errorFg `subhead` message below the field. Validate on blur or submit and clear the error as soon as the user edits.
- The helper (for example the password rules) sits below the field in `subhead` 400 slate, shown up front. The error message replaces it while there's an error.
- `secure` adds a "Show"/"Hide" text toggle (`callout` 600 accent, 44 target).
- Use `returnKeyType="next"` and a ref so Return moves to the next field.
- Map service errors to plain language (Appendix A). Never show raw backend messages.

## Camera chrome
Everything that floats over the viewfinder (03 — Camera). Marks are white; text is weight 500 or more.
- `CameraIconButton`: a 44 round dark-material button for **Cancel** (`close` icon). `CameraIconSlot` is an empty 44 slot that keeps the GPS chip centred.
- `Reticle`: a 290 square with four white corner brackets (arms 44, stroke 3, bracket corner radius 14). It marks the area that must hold only water.
- `CameraHint`: one live hint line on a dark-material pill (radius full, padding 10/16, gap 10, a 20 icon, `callout` 500 white). The default copy is the four capture tips: "Sun behind you · Tilt phone down · Only water in the frame · Stand back from the edge".
- `Shutter`: an 80 white ring (4) with a 62 white disc. It's manual: always tappable except while busy, when it shows a spinner, which prevents a double capture. On press-in the disc takes the press scale.
- **Bottom bar:** `Material kind="dark"` with three slots: **Photo tips** (`Button variant="plain" tone="onDark"`) · Shutter · an empty slot.
- **Top row:** padding 4 below the safe area and 16 at the sides, gap 12: [Cancel or slot] [GpsChip, flex] [slot].

## RecordBadge
| State | Icon (SF) | Text | Colours |
| --- | --- | --- | --- |
| `local` | `iphone` | Saved on this phone | surface fill / ink |
| `backedUp` | `checkmark.icloud` | Backed up | surface fill / ink |
| `pending` | `clock` | Will back up when connected | surface fill / ink |
| `failed` | `exclamationmark.triangle` | Backup failed · safe on phone | errorBg / errorFg |

- Pill, radius full, height 32 (the badge isn't interactive), horizontal padding 10, gap 6, a 16 icon, `subhead` text.
- Each state has a distinct icon. Never rely on colour.

## Banner
- `warning`: warningBg / warningFg, a warning icon, and "Not saved yet". It stays until the survey is saved.
- `error`: errorBg / errorFg, for example "Couldn't save. Nothing was lost." with a **Try again** plain action in errorFg.
- Radius 14, padding 16, gap 10. The text is `headline`, plus optional `body` detail.
- Entrance: fade in plus an 8 pt rise over 200 ms with `bezier(0.23, 1, 0.32, 1)`. Under Reduce Motion it fades only.
- `accessibilityRole="alert"` and a live region.

## LimitationsNote
- Always inline under the species list. Never collapsed or behind a link.
- Padding 20 horizontal, 20 top, 24 bottom; gap 10. A 20 `info` icon in ink, then `body` 18/26 ink text.
- The not-measured clause is weight 600. Default copy: "A screening estimate, not a lab test. **Oxygen, pH and chemicals weren't measured.** Ask your MAO or BFAR officer before stocking."
- The spec says "surface fill". The Results screen shows it on bg under the list. Use `tone="surface"` (radius 22) when it stands alone, and `tone="plain"` inline under a list.

## AssumedChip
- Shown on any reading that used a default value.
- An ink 1.5 outline, radius 8, height 32, horizontal padding 10, gap 6.
- Content: "ASSUMED" in `caption` (13, 700, uppercase, +0.06em), then the value in `subhead` 500 ink, tabular ("28 °C").
- An outline, never a fill, so it reads as a label, not a button.

## SuitabilityGlyph
- A 28×28 lane. The glyph inside is 26 in detailed rows and 24 in compact rows.
- `highly`: a green filled circle with a white check (stroke 2.4).
- `moderately`: a blue ring (stroke 2.5) with the right half filled.
- `marginally`: an orange filled triangle with rounded joins.
- `unsuitable`: an orange-red rounded square (corner 5, symbol geometry, exempt from the radius scale) with a white ✖.
- `accessibilityLabel` is the class label. The glyph never stands alone; the row also shows the words.

## ScoreBar
- Track: height 6, radius full, surface fill. The fill is the class colour at `score × 100%` width, **rendered at its final width with no animation**.
- Ticks at 0.25 / 0.50 / 0.75: 1.5 wide, 12 tall, centred on the track (top −3), slate.
- Score number: a fixed lane of 36, right-aligned, `callout` 600 ink, tabular, two decimals ("0.82").
- Layout: the bar is flex 1, then the score lane, with gap 10.

## SpeciesRow
Fixed lanes so the columns line up across all five rows: **rank 12 · glyph 28 · content flex · score 36**, with gap 12.

- **Detailed** (ranks 1–2): padding 16 vertical, top-aligned. The rank is `callout` 600 slate with line height 28. The content column (gap 8) holds:
  - the title in `title3` ink, with the common name in parentheses at weight 400 slate;
  - the class line in `callout` 500 ink: "Highly suitable · Best match" ("Best match" appears on rank 1 only, and never when everything is unsuitable);
  - the ScoreBar with its score lane;
  - the limiting line in `subhead` slate: "Limited by: **cloudiness**" (factor 600 ink), or "No factor limiting".
- **Compact** (ranks 3–5): padding 14 vertical, centre-aligned. The rank is `callout` 600 slate. The content holds the title in `headline` ink (common name 400 slate), then `subhead` slate "Marginally suitable · cloudiness". The score lane sits at the right of the row, outside the content.
- Rows are separated by a hairline `borderTop`, and the last row also gets a `borderBottom`.
- Pressable rows highlight their background with `surface` on press. They don't scale.
- Accessibility: one element per row whose label reads the rank, species, class, score and limiting factor in that order.

## Material
`<Material kind="bar|float|dark" edge="top|none">` renders the material background. It honours Reduce Transparency, and Increase Contrast adds a 1 pt ink top edge. Blur isn't installed, so it currently renders the solid fallback (see `react-native.md`). The bar is padded 12 top and 20 at the sides, and it adds the safe-area bottom inset.

## EmptyState
`title2` title ("No assessments yet"), `body` slate subtitle ("Your first takes about 2 minutes."), then the primary **Start assessment** button. Gap 8 between the text lines and 24 before the button.

## Skeleton
- Surface-coloured blocks, radius 14 (8 for chip blocks), **no shimmer**, which keeps it safe under Reduce Motion.
- A skeleton must match the real layout exactly. For Results: a title bar, 4 chip blocks, 2 tall rows and 3 short rows. `<ResultsSkeleton>` does this.

## Icon
`<Icon name size color strokeWidth?>` draws stroked 24-grid vector paths with Skia.
- Names: `check`, `checkCircle`, `info`, `phone`, `cloudCheck`, `clock`, `warning`, `plus`, `minus`, `chevronLeft`, `chevronRight`, `location`, `close`.
- In the SF Symbols / Material Symbols mapping, icons follow the native symbol's geometry. When you add an icon, draw it on the 24 grid with stroke 1.8 and round caps and joins, so it matches the set.
- No emoji in chrome, ever.

## Composing screens
- **Screen:** bg fill, 20 gutters, a `largeTitle` header (one per screen), then content with `gap` 24 between sections.
- **Lists:** rows sit inside a `Card` (surface) or full-bleed with hairlines. Row titles use `headline` and their secondary lines use `subhead` slate.
- **Bottom action area:** `Material kind="bar"` containing one primary (plus an optional secondary), with the safe-area inset. Content must have bottom padding equal to the bar height so the last row can scroll clear.
- **The Results order** is fixed: the not-saved banner, then the condition chips (Assumed where relevant), then the species list, then the limitations note, then the action bar ("Edit conditions" · "Save survey").
- **All unsuitable:** a `title1` "None of the 5 species suit these conditions" replaces the ranking emphasis. There's no "Best match". List the limiting factors, then the suggestions. The primary action is **Edit conditions**.
