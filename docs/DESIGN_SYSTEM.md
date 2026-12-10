# Project Linaw — Design System Spec

| Field | Value |
| --- | --- |
| Version | 1.0 — "Lagoon + lime": warm paper ground, capture-first floating navigation, the "How Linaw works" guide, illustrated species |
| Date | December 8, 2026 |
| Code | Tokens in `ISDA/src/theme/`, the component kit in `ISDA/src/components/`. The app is the reference build of this spec, and `ComponentGalleryScreen` shows every component in both themes. |
| Canvas | Paper file **ISDA Design System**. Artboards 01–05b still show v0.3; the v1.0 boards are not drawn yet (§13). |
| Sources | [UX_CASE_STUDY.md](UX_CASE_STUDY.md) (constraints C1–C10), the five reference apps in [brand/inspo/](brand/inspo/), Apple's guidance for iOS 26 tab bars, Android edge-to-edge guidance, and v0.3 of this spec |
| Status | Built and checked on an Android 16 emulator. Not yet built for iOS (§13). |

---

## What changed since v0.3

| Area | v0.3 | v1.0 | Why |
| --- | --- | --- | --- |
| Ground | White; cards were surface fills with hairlines | Warm paper `#F4F3EE`; cards are white with one soft shadow | White cards separate from paper without lines, and paper glares less in sun (C1) |
| Second colour | None | Lime `signal` `#CBEA5B`: capture, progress | Capture is the app's one job, so it gets a colour nothing else uses |
| Primary button | Lagoon fill, radius 14 | Ink pill (near-white in dark) | Frees Lagoon for links, selection and the brand surface |
| Lagoon text | `#005A9C`, 7.1:1 on white | `#00548F`, 7.1:1 on paper | Keeps 7:1 on the new ground. The brand surface stays `#005A9C` |
| Shape | 8 · 14 · 22 · full | 8 · 12 · 16 · 24 · 32 · full; buttons are pills | Softer, as in the references, and still a closed scale |
| Type | Display was for docs only | `display` 40/44 on Home and the guide's first page; `label` 13 for tab labels | One big question on the first screens |
| Tabs | Capture · Map · History · Species · Settings | Home · Map · [Capture] · History · Fish. Settings moves to Home's header | Capture sits in the middle of the bar and is never a page |
| Tab bar | An iOS-style bar | iOS 26+: the system's Liquid Glass tab bar. Android and older iOS: Linaw's floating bar | Native on iOS; a bar built to this system on Android |
| Onboarding | Value → sign-up | "How Linaw works": five pages on first run, reopenable from Home and Settings | Everything a first-time user needs before the first check |
| Species | Names only | Five illustrated fish on tinted tiles; a fish's page shows it swimming | Farmers know these fish by sight before they know their names in English |

---

## 1. Direction

Linaw is a field tool. People use it outdoors in strong sun, with wet hands, sometimes with older eyes, and often offline. v1.0 keeps v0.3's restraint and adds warmth and pictures: a paper ground, white cards, tight heavy headlines, grainy illustrations, and one lime action.

What v1.0 takes from the reference apps in `docs/brand/inspo/`:

- A greeting and one large question at the top of Home.
- One hero card that starts the main task, with a round shutter on it.
- An illustration on a soft tinted tile for each species, in lists and on detail pages.
- A dark floating tab bar with the main action raised in the middle.
- Detail pages that lead with the picture, then labelled values in icon wells.

What it leaves out: photos behind text, gradients outside the illustrations, glass over busy pictures, and decorative motion in lists.

Principles (unchanged from v0.3):

1. **Legible in sunlight.** 7:1 for key values and interactive text, 18 pt body minimum, no light-grey text.
2. **Words before numbers.** The class label and limiting factor lead; the 0–1 score is a supporting bar.
3. **Never colour alone.** Every state pairs a colour with a shape and a word.
4. **Say what we can't see.** Oxygen, pH and chemicals aren't measured, and the limits sit beside every result (on a saved survey, as a short line one tap from the full note).

---

## 2. Colour (`src/theme/colors.ts`)

### 2.1 Roles

Contrast is measured against the ground (`bg`) unless the row says otherwise.

| Role | Key | Light | Dark | Contrast (light / dark) | Used for |
| --- | --- | --- | --- | --- | --- |
| Ground | `bg` | `#F4F3EE` | `#0A1312` | — | Page ground (warm paper) |
| Raised | `card` | `#FFFFFF` | `#152120` | — | Cards, list groups, fields, header icon buttons |
| Sunken | `surface` | `#EBEAE3` | `#1E2C2A` | — | Secondary buttons, tracks, skeletons, icon wells, notes |
| Selected segment | `raised` | `#FFFFFF` | `#2B3B39` | — | The selected segment on its track |
| Primary text | `ink` | `#0F1E1C` | `#EEF3F0` | 15.5:1 / 16.8:1 | Every key value |
| Secondary text | `slate` | `#45514F` | `#B4C2BE` | 7.4:1 / 10.2:1 | Secondary lines. Nothing lighter |
| Separator | `hairline` | `#DDDCD4` | `#273634` | — | Row separators. Never text |
| Lagoon text | `accent` | `#00548F` | `#5AAEEA` | 7.1:1 / 7.8:1 | Links, plain buttons, selection, focus |
| Selected tint | `accentSoft` | `#E3EEF7` | `#102A3C` | — | Selected pills, explanatory icon wells |
| On Lagoon | `onAccent` | `#FFFFFF` | `#04121F` | — | Text on an accent fill |
| Primary action | `primary` / `onPrimary` | `#0F1E1C` / `#FFFFFF` | `#EEF3F0` / `#0A1312` | 17.2:1 / 16.8:1 | The one primary button on a screen |
| Signal (lime) | `signal` / `onSignal` | `#CBEA5B` / `#0F1E1C` | same | 12.6:1 | Capture, progress (§2.2) |
| Brand surface | `brand` / `onBrand` | `#005A9C` / `#FFFFFF` | `#0B4E84` / `#FFFFFF` | 7.1:1 / 8.6:1 | Capture hero, the guide, the camera primer picture |
| Brand secondary | `onBrandSecondary` | `#D3E5F4` | `#CFE2F2` | 5.5:1 / 6.5:1 on `brand` | Supporting lines on the brand surface only |
| Warning | `warningBg` / `warningFg` | `#FFF1D2` / `#5C3D00` | `#3A2A00` / `#FFD878` | 8.8:1 / 10.2:1 | "Not saved yet", "Camera access is off" |
| Error | `errorBg` / `errorFg` | `#FBE9DD` / `#8A3B00` | `#3D1F0A` / `#FFB38A` | 6.6:1 / 8.6:1 | "Couldn't save", "Backup failed" |
| Destructive | `destructive` | `#B3261E` | `#FF6961` | 5.9:1 / 6.7:1 | Delete only |
| Press | `pressed` | `#ECEBE4` | `#1E2C2A` | — | Row press highlight |
| Nav bar | `navBar` / `navInactive` | `#0F1E1C` / `#C3CEC9` | `#1A2827` / `#AEBDB8` | 10.6:1 / 7.8:1 on `navBar` | The floating tab bar |
| Nav indicator | `navIndicator` | `#F4F3EE` | `#0F1A19` | `accent` on it 7.1:1 / 7.3:1 | The lozenge behind the selected tab (floating bar) |
| Nav edge | `navEdge` | none | `#2E403E` | — | Hairline around the bar in dark mode, where it would vanish |

Pairs under 7:1 and why they're allowed:

- `onBrandSecondary` on `brand` (5.5:1) carries supporting lines only ("Take a photo · about 2 minutes"). The headline on the same card is white at 7.1:1.
- `errorFg` (6.6:1) and `destructive` (5.9:1 on paper, 6.5:1 on a card) always come with an icon and plain words, as in v0.3. Whether to deepen them is open (§13).

Resolve every colour through `useTheme()`. Pass plain strings into animated styles, never theme objects.

### 2.2 Signal (lime)

Lime is spent on three things only:

1. **Capture:** the shutter disc on Home's hero card. (The tab bars show Capture as a plain middle tab, as iOS 26 does.)
2. **Progress:** the guide's progress bar.
3. **The forward button on the brand surface:** the guide's See how it works, Next, Done and Create account. An ink pill would sink into Lagoon.

Rules:

- Lime is never text or an icon on a light ground (1.2:1 on paper). It sits on ink (the nav bar), on the brand surface or over the camera. Text and icons on lime are `onSignal` ink (12.6:1).
- Lime never marks data. A suitability class is never lime.

### 2.3 Lagoon

- **`brand` `#005A9C` is a surface:** the capture hero card, the guide's pages and the camera primer's picture. It matches the app icon.
- **`accent` is interactive text:** links ("See all"), plain buttons, the selected pill's text and border, focus, and the numbered steps on Home.
- **Icon wells:** an `accent` icon in an `accentSoft` circle marks an explanatory row (the camera primer). Data rows use an `ink` icon in a `surface` well (StatTile, the range cards on a fish's page).
- Not allowed: accent headings, accent card borders, accent decoration, and a third accent hue. Gradients belong only in illustrations (§11).

### 2.4 Suitability classes (data colours, unchanged)

| Class | Threshold | Colour | Glyph | SF Symbol | Material Symbol |
| --- | --- | --- | --- | --- | --- |
| Highly suitable | ≥ 0.75 | `#009E73` | ✔ | `checkmark.circle.fill` | `check_circle` |
| Moderately suitable | 0.50–0.74 | `#0072B2` | ◐ | `circle.lefthalf.filled` | `contrast` |
| Marginally suitable | 0.25–0.49 | `#E69F00` | ▲ | `triangle.fill` | `change_history` (filled) |
| Unsuitable | < 0.25 | `#D55E00` | ✖ | `xmark.square.fill` | `disabled_by_default` |

- These are data. They never appear on buttons, tabs or other chrome.
- Orange is about 2:1 on paper. That's acceptable only because it always comes with its glyph and label.
- Moderately blue sits near Lagoon. It is kept for colour-blind safety; round-1 testing must confirm nobody reads a Moderately bar as tappable.

### 2.5 Species identity (`src/theme/species.ts`)

Each species has a tile tint behind its illustration. Tints are identity, like a photo background. They never mean suitability and never appear on chrome.

| Local name | Common name | Id | Tile (light) | Tile (dark) |
| --- | --- | --- | --- | --- |
| Tilapia | Nile Tilapia | `tilapia_nile` | `#DCE8EE` | `#182A33` |
| Bangus | Milkfish | `milkfish` | `#D9ECEA` | `#16302D` |
| Hito | African Catfish | `catfish_african` | `#E8E2D4` | `#2A261D` |
| Dalag | Striped Snakehead | `snakehead_striped` | `#E2E6D0` | `#23291A` |
| Carpa | Common Carp | `carp_common` | `#F3E4C6` | `#33291A` |
| (unknown id) | — | `generic` | `#E3EEF7` | `#102A3C` |

### 2.6 Illustration colours (`fixedColors`)

These don't change with the theme, so a picture reads the same in light and dark: water deep `#0A4A80`, mid `#1E73B5`, light `#5FA3DA`, foam `#A9CDEB`; sun `#F6C445`; sand `#E9D9B4`; reed `#5E8B4A`; device ink `#0F1E1C`. On the brand surface, raised panels and round buttons are white at 14% (`brandRaised`) and an unfilled progress segment is white at 30% (`brandTrack`). Text laid over a photo sits on `photoScrim` (`rgba(10,19,18,0.55)`).

---

## 3. Typography (`src/theme/typography.ts`)

**Linaw Rounded** on both platforms: Google Sans Flex (SIL OFL) with its stroke ends fully rounded, bundled in 400, 400 italic, 500, 600 and 700 (`docs/brand/fonts`). Its figures are proportional by default, so tabular numerals must be asked for. System alerts, action sheets and map labels keep their own fonts, and the logo stays outlined Inter. The ramp is one step larger than iOS text styles, for outdoor reading (C1).

| Variant | Size / leading | Weight, tracking | Use |
| --- | --- | --- | --- |
| `display` | 40 / 44 | 700, −0.03em | Home's question and the guide's first page. One per screen; stops growing at 150% font scale |
| `largeTitle` | 34 / 40 | 700, −0.022em | Tab screen titles (Fish, History, Settings) |
| `title1` | 28 / 34 | 700, −0.02em | The hero card title, guide pages, flow-step titles, the camera primer, a survey's title |
| `title2` | 22 / 28 | 600, −0.017em | Sheet titles, empty states, the all-unsuitable line |
| `title3` | 20 / 28 | 600, −0.014em | Section headers, card titles, species names in cards and rows |
| `headline` | 18 / 24 | 600 | Emphasised body, row titles, button labels, values in StatTiles |
| `body` | 18 / 26 | 400 | **Minimum for reading text**, including the limitations note |
| `callout` | 16 / 22 | 400 | Helpers ("0–45 °C"), scores, "See all" (600) |
| `subhead` | 15 / 20 | 500 | Chips and secondary lines (rows use 400) |
| `footnote` | 14 / 20 | 400 | Small print only (model versions, profile dates) |
| `caption` | 13 / 18 | 700, caps, +0.06em | ASSUMED and grouped-list labels only. Never key values |
| `label` | 13 / 18 | 500 (700 active) | Floating tab bar labels only |

Rules:

- Tracking is size-specific and already in each variant. Never set `letterSpacing` by hand.
- Tabular numerals on every reading, score, distance, accuracy and count.
- Font scale up to 200% (WCAG 1.4.4). `display` stops at 150% so the hero never pushes the action off screen; tab labels stop at 120% so the bar keeps its height. Rows reflow and never truncate key values.
- Section headers are sentence case `title3` (SectionHeader). Caps `caption` labels belong to grouped lists only (Settings).
- Emphasis uses weight within the one family. Scientific names are the only italics.
- Readings on Survey detail are selectable.

---

## 4. Space, shape and elevation (`src/theme/layout.ts`)

- **Space:** 4-pt base: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64. Screen gutter 20. Named insets: `tight` 10, `rowCompact` 14, `card` 18, `cardList` 6, `chip` 10, `chipGap` 6. Use `gap`, not stacked margins.
- **Touch:** nothing interactive below 44 (`touch.min`). Primary actions are 56 (`touch.primary`), segments 48. Non-interactive chips and badges are 32 tall.
- **Shape lock:**
  - 8: data labels (Assumed);
  - 12: thumbnails and fish tiles, segments;
  - 16: controls: fields, steppers, banners, the segmented track, GPS chip, fish art panels in cards;
  - 24: cards and list groups;
  - 32: hero surfaces: the capture hero, the camera primer picture, the sheet over a fish's hero, the top of a bottom sheet;
  - full: buttons, chips, badges, icon buttons, tracks, the nav bar and its indicator.
- **Concentric corners:** inner = outer − inset. The segmented track is 16 with a 4 inset, so its segments are 12.
- **Continuous corners** (`borderCurve: 'continuous'`) on every rounded view. Symbol geometry is exempt.

### Elevation

| Token | Shadow | Where |
| --- | --- | --- |
| `elevation.card` | `0 1px 2px` 6% + `0 6px 20px` 5% ink | Cards, list groups, header icon buttons. Light mode only: in dark mode a card is lighter than the ground |
| `elevation.segment` | `0 1px 3px` 14% ink | The selected segment |
| `elevation.floatControl` | `0 2px 10px` 16% ink | Map controls, the hero's shutter disc |
| `elevation.float` | `0 10px 28px` 24% + `0 2px 6px` 12% ink | The floating tab bar |
| `elevation.sheet` | `0 −6px 24px` 12% ink | Bottom sheets drawn in-app |

The bigger the surface, the deeper the shadow. Nothing else casts one.

### Materials

| Kind | Light | Dark theme | Where |
| --- | --- | --- | --- |
| `bar` | `rgba(244,243,238,0.94)` | `rgba(10,19,18,0.94)` | Bottom action bars (Confirm conditions, Results, the camera primer) |
| `float` | `rgba(255,255,255,0.94)` | `rgba(21,33,32,0.94)` | Map chrome, the History export bar |
| `dark` | `rgba(0,0,0,0.42)` | same | Camera chrome |

- No blur library is installed, so `bar` and `float` are 94% fills rather than glass. The iOS 26 tab bar is the system's own glass.
- Never put a light material on another light material. On the dark material, text is weight 500 or more and secondary text is `#E5E5EA`.
- **Reduce Transparency:** materials become solid (dark → `rgba(0,0,0,0.82)`). **Increase Contrast:** solid, plus a 1 pt ink top edge.

### Status bar

Screens draw edge to edge with no navigation bar, so a scrolled row would run under the clock. `StatusBarScrim` keeps paper behind the status bar on every screen that scrolls under it: Home, Fish, History and Settings. On a fish's page it fades in as the sheet reaches the status bar, so the tinted hero shows at rest. Screens with a full-bleed top (the map, the camera, the guide) and screens with a system header don't use it.

---

## 5. Components (`src/components/`)

| Component | Spec |
| --- | --- |
| **Button** · `primary` | Ink pill (near-white in dark), 56 tall, `headline` label, padding 24. One per screen, at the bottom |
| Button · `signal` | Lime pill, ink label. Capture actions, and the forward action on the brand surface (§2.2) |
| Button · `secondary` | Surface pill, ink label. Beside or below the primary |
| Button · `plain` | Lagoon label, no fill, still a 56 target. `tone="onBrand"` / `"onDark"` makes it white |
| Button · `destructive` | Destructive label, no fill. Never next to a primary; confirmed in an action sheet |
| Button · options | `fit` hugs its label; `size="compact"` is 44 tall (header actions such as Select); `icon` adds a 22 glyph; `busy` keeps the colour, shows a spinner and "Saving…", ignores taps |
| **IconButton** | Round, 44 (or 56), glyph 22 (26). Tones: `card` (white on paper, with the card shadow), `surface`, `glass` (over pictures), `signal` (capture only), `onBrand` (white 14% on Lagoon). Always has an accessibility label |
| **Card** | White, radius 24, padding 16 (`content`) or 6/18 (`list`), the card shadow in light mode. Tones: `surface` (sunken, no shadow), `plain` (paper + hairline), `brand` (Lagoon). `shape="hero"` is radius 32 |
| **SectionHeader** | `title3` sentence-case title, optional `subhead` slate subtitle, optional trailing "See all ›" in `callout` 600 Lagoon (44 target) |
| **StatTile / StatGrid** | A 40 icon well (`surface`, ink icon) or a 24 colour swatch, then the label in `subhead` 400 slate over the value in `headline` tabular, with room for an `AssumedChip` under it. The grid puts two per row, wrapping, with equal widths |
| **Chip / ChipRow** | Filter chip: pill, 44 tall, `callout`. Unselected: white. Selected: ink fill, a check icon and weight 600, so the state isn't colour alone. Optional tabular count. The row scrolls sideways inside the gutters |
| **FishTile** | The species' fish on its tint, square: 56 in result and survey rows (`lanes.fish`), 44 in compact rows; radius 12 |
| **FishIllustration** | The fish at any width (height is half). `animated` swims (§9), only on a fish's page. `flip` faces left |
| **WaterScene / PhoneScene** | Brand pictures on the Lagoon surface (§11) |
| **StatusBarScrim** | §4. Render it last, over the scroll view |
| **FloatingTabBar** | §6.3 |
| ListGroup / ListRow | White group, radius 24, card shadow; rows at least 56 with hairlines; optional caps label and footnote. Rows highlight on press (no scale) |
| SegmentedControl | Surface track, radius 16, padding 4; segments 48 tall, radius 12; selected segment `raised` with the segment shadow. Starts with nothing selected (D-07) |
| SourceChoice | Pills, 44 tall, 1.5 border. Selected: `accentSoft` fill, Lagoon border and text, a check icon |
| Stepper | − / field / + at 56, radius 16, unit outside the field in a 40 lane, range helper below. Press-and-hold repeats |
| TextField | Label above, field 56 tall, radius 16, 1.5 hairline border on paper; Lagoon border on focus, `errorFg` border and message on error |
| GpsChip | Radius 16; "Finding location… ±34 m · 12 s" (the search's seconds count live, so it never looks frozen; not spoken) with a Lagoon progress bar (scaleX only) and "Need ±20 m to save"; ready: ✔ "Location ready ±14 m" |
| RecordBadge | Pill, 32 tall, `surface` fill (failed: error colours), a distinct icon per state |
| Banner | Radius 16, padding 16; warning or error colours, an icon, `headline` title, optional detail and a plain action |
| LimitationsNote | Inline under every fresh result list, never collapsed. Body 18 with the not-measured clause in 600. `tone="surface"` is a radius-24 sunken card. `tone="compact"` (Survey detail) is an ⓘ with the short lead in `subhead` slate, a 44-tall button that opens the rest in place |
| AssumedChip | Ink 1.5 outline, radius 8, 32 tall: "ASSUMED" in `caption` + the value |
| SuitabilityGlyph / ScoreBar / SpeciesRow | Unchanged from v0.3, except that a row given a species id leads with its FishTile and the class glyph moves beside the class words. Score bars render at their final width |
| Material / ActionBar | §4 Materials. ActionBar holds one primary and an optional `fit` secondary, gap 10, with the bottom safe area |
| EmptyState | An optional moving `picture` (§11), `title2`, `body` slate, then the primary action |
| Skeleton | Surface blocks, no shimmer, matching the real layout |
| Camera chrome | 44 dark-material buttons, the 290 reticle (bracket corners radius 16), the 80 shutter. Left of the shutter, centred in its own column: **Photo tips** as a 44 round ⓘ button with a "Tips" footnote under it. The hint pill shows only when there's something to act on (a photo that didn't save, a frame that doesn't look like readable water, a location problem, in that order); the habits live in Photo tips, not over the camera. The framing hint waits until the problem has lasted 0.6 s and never disables the shutter. Hints overlay the bottom of the viewfinder, so showing one never moves the reticle |

**One label per intent:**

| Intent | Label |
| --- | --- |
| Persist and rank (Conditions → Results, one step) | **Save and score** |
| Leave the results | **Done** (with **New survey** beside it) |
| Capture tips | **Photo tips** |
| Take the photo again | **Retake photo** on the rejected screen; **Retake** beside Save and score |
| Start | **Start assessment** (the capture button's accessibility label; the hero says "Check your water") |
| Open the guide | **How Linaw works** |
| Guide, first page → second | **See how it works** |
| More of a section | **See all** |

Never "Submit", "Save" alone, "Edit" alone, "Help", "Tips" alone, "Retry" or "Get started". "Try again" is only for a failed save or load.

---

## 6. Navigation

### 6.1 Structure

- **Signed out:** Welcome (the guide in `welcome` mode) → Create account / Sign in → Forgot password. Skip jumps to the guide's last page, so nobody starts without seeing what Linaw can't measure. An email link that didn't work goes straight to Sign in, which explains it.
- **Signed in:** tabs **Home · Map · [Capture] · History · Fish**. Settings opens from the person icon in Home's header.

### 6.2 The tab bar on each platform

| Platform | Bar | Capture |
| --- | --- | --- |
| iOS 27 and later | The system tab bar (Liquid Glass), Lagoon tint, SF Symbols filled when active | `tabBarRole: 'prominent'`: the system draws it apart from the bar |
| iOS 26 | The system tab bar (Liquid Glass) | A tab in the middle with selection turned off; pressing it opens the assessment |
| iOS 15–25, Android | Linaw's FloatingTabBar (the iOS 26 layout, solid) | The middle tab, as on iOS 26 |

SF Symbols: Home `house`/`house.fill`, Map `map`/`map.fill`, Capture `camera.fill`, History `clock.arrow.circlepath`, Fish `fish`/`fish.fill`.

### 6.3 FloatingTabBar

- The iOS 26 tab bar's layout without the Liquid Glass: a solid capsule (`navBar`: white, or `#1A2827` in dark), 64 tall, 16 from the screen sides and at most 520 wide, with a `navEdge` hairline and the `float` shadow. It sits on the bottom safe-area line, at least 8 from the edge.
- **Tabs:** five equal tabs, Home · Map · Capture · History · Fish, each a 24 icon (stroke 1.9; 2.4 when selected) over a `label`. Selected: Lagoon (`accent`) icon and label at weight 700 on the `navIndicator` lozenge, which fills the tab (inset 4) and springs across from the last tab (damping 0.8, 400 ms), so the state never rests on colour alone. Unselected: `navInactive` (ink) at 500. Press: scale 0.92 and a heavy impact. Labels stop growing at 120%.
- **Capture:** the middle tab, a camera icon over **Capture**, never selected (as on iOS 26). Its accessibility role is button, its label "Start assessment" and its hint "Opens the camera".
- Content scrolls under the bar. Tab screens pad their last row by the bar's height plus 24. Controls pinned to the bottom of a full-bleed tab (the map) sit 12 above the bar (`AboveTabBar`).

### 6.4 Routes

| Transition | Kind | Back |
| --- | --- | --- |
| Start an assessment (tab bar, Home hero, History's empty state) | `fullScreenModal` above the tabs. The tab underneath stays selected | Cancel or Not now returns to the same tab |
| Tabs | Peers: no animation, loaded on first visit | — |
| Settings | Push over the tabs | Back button, top left |
| A fish's page | Push over the tabs | Back pinned top left; system back and swipe |
| How Linaw works | `fullScreenModal` | Close (×) or Done |
| Photo tips · What Linaw can't measure · Your data and privacy · Map preview | Linaw `Sheet` in a `transparentModal` route: full width, to the bottom edge, fitted to content, grabber, radius 32 on top | Drag the grabber down, tap the backdrop, Back |
| Survey detail · Saved areas | Push with the system header | Back |
| Camera → photo review → checking → Conditions → Results | One screen inside the assessment modal; a state machine swaps the phase | Retake returns to the camera. Any other exit discards the unsaved photo; a save in flight still finishes |
| Save and score → Results | The phase becomes `saved` | One-way: the result can't be saved twice |
| Saving in flight | — | Save and score shows a spinner and ignores taps; Retake is disabled |
| Delete survey | Native action sheet, destructive role | — |
| Export | Privacy alert → system share sheet | — |

---

## 7. Screens

### Home

1. A header row: the greeting ("Good morning") in `subhead` slate, then two IconButtons: **How Linaw works** (`help`) and **Settings** (`user`).
2. One `display` question: "Which fish suit your water?" When offline, a chip under it: "Offline · checks still work".
3. **The capture hero:** a radius-32 Lagoon card, 236 tall, with the moving water scene and a swimming tilapia (§9), "Check your water" in `title1` white, "Take a photo · about 2 minutes" in `subhead` `onBrandSecondary`, and a 60 lime shutter disc. The whole card is one button that starts an assessment; pressed, it scales to 0.98.
4. Until the first survey: **Your first check**, a card with the three numbered steps, then Photo tips (secondary, compact) and How Linaw works (plain). After that: **Latest checks**, the three newest surveys as rows with their best-match fish, and See all.
5. **The five fish:** a sideways rail of fish cards (156 wide), each opening that fish's page.

### How Linaw works (the guide)

Five pages on the brand surface, one idea each. A progress bar of five lime segments at the top; Back from page 2; Close (guide mode) or Skip (welcome mode) on the right; one lime forward button at the bottom.

| Page | Title | Content |
| --- | --- | --- |
| 1 | "Know your water before you stock it." (`display`) | The water scene with a swimming tilapia; what Linaw does in one sentence |
| 2 | "Three steps, about two minutes" | The phone scene; the three numbered steps with the defaults (28 °C, fresh water, marked Assumed) |
| 3 | "Take a photo Linaw can read" | Four habit tiles: Sun behind you · Tilt down about 40° · Only water in the frame · Stand back from the edge |
| 4 | "Five fish, ranked for your water" | The five fish tiles with local and common names |
| 5 | "A guide, not a lab test" | What Linaw can't measure, then "Works without signal" and "Your surveys stay on this phone" |

- Not a carousel: a page changes only on Next, Back or a deliberate swipe (56 pt), and only the current page is on screen and in the accessibility tree. Focus moves to the new page's title.
- `welcome` mode ends on **Create account**, with **I already have an account** on the first and last pages. `guide` mode ends on **Done**.

### Fish, and a fish's page

- **Fish tab:** `largeTitle` "Fish" and one line under it, then a card per species: local name (`title3`), common name, scientific name (italic), best temperature and salinity with icons, and the fish on its tint in a radius-16 panel on the right. The limitations note closes the list.
- **A fish's page:** the fish swims on its tint at the top, under a pinned Back button. A paper sheet with radius-32 top corners rides 32 over the hero and holds the local name in `display`, the common and scientific names, a card each for water temperature and salinity (best and tolerated ranges, in 40 icon wells), what the water's look means for this fish, the sources as links, the profile version, and the limitations note.

### History, Survey detail, Map

- **History:** each survey is a white card with its photo, the place type and time, and the best-match fish with its class glyph. Select mode exports GeoJSON from a floating bar above the tab bar.
- **Survey detail:** the survey's own record first, then what it means: the photo, a `title1` place type with the time and the record badge, then **Saved conditions** as a StatGrid (temperature and salinity, with ASSUMED where used; water colour with its Forel-Ule swatch; light; location on its own row; all selectable) with the model versions, then **Saved recommendations** (rows lead with their fish). The caveat sits at the end of the recommendations as the compact `LimitationsNote`: "A screening estimate, not a lab test." beside an ⓘ, which opens the rest (what isn't measured, ask your MAO or BFAR officer) in place. Then the notes and Delete.
- **Map:** full bleed, after the references in `brand/inspo/`.
  - **Pins** (`PhotoPin`): the survey's photo in a 56 card-coloured square (radius 16, 4 frame, photo at radius 12) with a pointed tip on the spot where it was taken (the marker anchors at the bottom). The frame and tip are **one shape** (`PinShape`, `components/pinShape.ts`): drawn in Skia in one colour under one shadow, the tip flaring out of the frame on concave curves like a drop's tail, never a triangle against a square. Fish bubbles (28, `FishTile` circles) for every suitable species sit on the top edge, best first, overlapping by 10; past two, a "+N" ink disc. The class glyph sits in a 28 disc on the bottom corner, so the class is a shape and, in the label, a word. A pin with no photo shows a camera icon on `surface`. The selected pin's frame and tip are Lagoon. The fish are identity; the glyph carries suitability.
  - **Stacks** (`PhotoStack`): pins that would overlap at the current zoom (closer than one pin plus 12 on screen) merge into one stack: up to three of their photos in the pin's frame, the newest in front and two tilted 6° behind it, with the count in an ink disc on the top corner. The label gives the count and the classes in words ("3 surveys here. 1 highly suitable, …"). Clustering reruns when the map stops moving.
  - **Tap a stack:** the camera flies in only as far as it takes for every pin in it that can stand alone to do so (650 ms; never past zoom 20). Surveys taken at the same spot can never separate: in a mixed stack they stay behind as a smaller stack, and a stack whose surveys all share one spot **fans out** when tapped: the pins spread round a ring (a spiral past six) about the spot, which is marked with a small Lagoon dot. Each fanned pin keeps its photo upright, and a tail leaves from the middle of the frame's side facing the spot (never a corner), flares out like an ordinary pin's tip and bends on a smooth curve, thin, to a 12 pt hub on the spot, where every fanned pin's stem meets, with a 5 pt Lagoon dot in its middle: frame, stem and hub are one shape with one shadow, so the fan reads as one piece. The pins fly out from the spot along their stems on a spring (380 ms, damping 0.72, each 30 ms after the one before), the stems stretching behind them (`motion.map.fan`). Tapping the map, panning or zooming **folds** them back: they fly into the spot in 180 ms and the stack returns. Under Reduce Motion they fade in and out in place. The selected pin's frame and stem are Lagoon.
  - **Tap a pin:** the camera flies in to street level (zoom 16 or closer, just far enough that no neighbour overlaps it) with the pin in the top half, then the preview sheet opens. Reduce Motion jumps and opens at once.
  - **Area pill:** top centre, `float`, 56 tall: the area in view and a chevron. It drops a full-width menu inside the 16 margins (200 ms fade and 8 pt drop; fade only under Reduce Motion), rows 56 tall, scrolling past 60% of the screen height: All surveys, each saved area with its state, a star to make one the default (the default also says "Default" in words), **New area** and **Manage areas**. The Map opens framed on the default; with none pinned, or the pinned area removed, on every survey.
  - **New area:** a Lagoon frame over the map and a bar above the tab bar with **Cancel** and **Save this area**, which runs the size check and confirmation, then the download card.
  - **Controls,** top right: Show all surveys and **ⓘ Map credits**. The map carries no credit text: the ⓘ opens a small card with "Map data © OpenMapTiles · © OpenStreetMap contributors. Tiles from OpenFreeMap." (the ODbL needs it reachable; a map tap closes it), and Settings → About lists it too. The true-north compass sits under the controls on the right (it shows only when the map is turned), so the pill and buttons never cover it.
  - **Filter sheet:** always up, never behind a button. Full width, from the bottom edge up behind the tab bar (its content clears the bar), `float` material, radius 32 on top, the sheet shadow. The head has the grabber, **Filters** in `title2` at weight 700 with "12 of 30 surveys" (or "All surveys") under it, and **Clear filters** when any are on. Drag the head, or tap it, between three heights: **closed** (the head only), **peek** (the default: plus the suitability chips, which carry their glyphs, so the sheet is also the legend; unsuitable reads "None suit") and **open** (every group: Suitability, Suits this fish, Water body with counts). Groups are `headline` titles with "N on" when filtered, and their chips **wrap** in rows; nothing scrolls sideways. Past 75% of the screen the open sheet scrolls. A drag tracks 1:1, rubber-bands past either end and settles at the detent its fling projects to (`motion.sheetRelease`), with a selection haptic. Groups below the sheet's height fade as it drops past them and leave VoiceOver; the head is a button with **Show more filters** and **Show fewer filters** actions. The map frames pins above the sheet's resting height. With nothing left, a note says "No surveys match these filters" with **Clear filters**. Framing a New area or downloading one hides the sheet.
  - **Status:** offline, a chip under the pill reads "Offline · saved map" or "Offline · no saved map here".

### Camera primer (permission needed)

Shown in the assessment modal before the camera is allowed. A radius-32 Lagoon card with the phone scene, "Linaw needs the camera" in `title1`, and two explanatory rows (camera, then location) with Lagoon icons in `accentSoft` wells. When access is off or restricted, a warning note says what to do. The bottom bar holds **Not now** (secondary) and **Continue**, or **Open Settings** once the person has said no.

### Settings

`largeTitle` with a Back button, the account card (initial in an `accentSoft` circle), then grouped lists: Backup, Offline maps, In the field (How Linaw works · Photo tips), About, Delete account and Sign out.

---

## 8. States

Every screen in the core flow ships all of these. The assessment flow's copy here supersedes Appendix A of the case study.

| State | Screen | Layout | Primary action |
| --- | --- | --- | --- |
| First run | Home | "Your first check" card instead of Latest checks | The hero (Start assessment) |
| Empty | History | `title2` "No assessments yet" + `body` "Your first takes about 2 minutes." | **Start assessment** |
| Loading | Home, History, Fish, a fish's page | Skeleton blocks shaped like the content, no shimmer | — |
| Offline | Home | "Offline · checks still work" chip under the question | — |
| Permission needed | Assessment | The camera primer (§7) | Continue · Not now |
| Location not ready | Photo review | Warning banner "Still finding your location" + "Move away from trees and roofs. Your photo is kept." after 30 s; the search never stops on its own, so this banner has no button. Also "No location yet" (**Keep trying**) and "Turn on precise location to save" (Allow location, Open Settings) | — |
| Analyzing | Assessment | "Checking water photo" + a skeleton matching Results | Cancel |
| Rejected | Assessment | "Photo could not be used" + an error banner with the reason and its fix, e.g. "Too much glare on the water" + "Put the sun behind you, tilt the phone down, and retake the photo." Six reasons | **Retake photo** · Photo tips |
| Save failed | Conditions | Error banner "Couldn’t save survey" + "Couldn’t save this assessment. Nothing was lost — try again." | **Save and score** |
| All unsuitable | Results | Warning banner "No suitable species" + "All five species scored 0 under these temperature and salinity readings."; no "Best match" | **Done** · New survey |
| Saved | Results | "Assessment results", the record badge "Saved on this phone", the ranking | **Done** · New survey |
| Restored, no photo | Survey detail | Surface placeholder "Photo not available — backups don't include photos" | — |
| Profiles unreadable | Fish, a fish's page | Error banner + "Cannot show species benchmarks" | **Try again** |

---

## 9. Motion (`src/theme/motion.ts`)

All motion runs on Reanimated 4 (UI thread). Presses use `PressableScale` / `usePressScale`: down in 90 ms with a strong ease-out on press-in, and a spring back on release (`motion.press.release`, damping 0.55) so the control pops. Screens' sections and cards enter with `Enter` / `Stagger` (fade + 12 pt rise, 300 ms, 40 ms stagger capped at 240 ms), once, on mount; never on virtualized list rows. A successful capture flashes the viewfinder, then on review the photo lands (springs up from 94%) and a lime **Photo captured** badge pops on (`components/CaptureFeedback`, `motion.capture`). Pushes and full-screen modals keep the native transitions.

Frequency gate first:

| Frequency | Elements | Motion |
| --- | --- | --- |
| 100+/day | Tabs, back, keyboard, scroll | Platform default for back, keyboard and scroll; pushes and full-screen modals use the native slide. Tabs crossfade in 180 ms (`motion.tab`) and never slide |
| Occasional | Scene changes within a route | The assessment's phases (camera → checking → rejected → Conditions → Results) and signing in or out: `SceneTransition`. The new scene fades in rising 16 pt over 280 ms (`motion.scene`); the old one fades out in 150 ms. Signing in or out has no exit (two navigators can't share a container). Crossfade only under Reduce Motion |
| Tens/day | Button, row, segment, stepper, tab bar | Press feedback within 150 ms: buttons 0.97 over 120 ms; icon buttons 0.94; tab bar tabs 0.92; the hero card 0.98; rows highlight with no scale |
| Occasional | Map fan-out | Fanned pins fly out from their spot along their stems on a spring (380 ms, damping 0.72, 30 ms apart); they fold back in 180 ms. Fade only under Reduce Motion |
| Once per launch | Launch hand-off | The mark's wave rolls and bobs, the fish glides, the wordmark rises in; then the mark swells and the overlay fades (`motion.launch`, §14). Still, fade only, under Reduce Motion |
| Occasional | Sheets, banners, GPS lock, guide pages | Sheets: critically damped spring (damping 1.0, response 0.35 s); bounce (0.8, 0.3 s) only after a flick. Banners: fade + 8 pt rise, 200 ms, `bezier(0.23, 1, 0.32, 1)`. Guide pages: the new page fades in while sliding 32 pt from its side, 280 ms, same curve |
| Ambient | A fish's page hero, the Home hero, the guide's first two pages, the camera primer, empty states | The picture plays its loop (below) |

**The swim.** Each fish on its page is a Lottie (§11) with its own 8 s routine: tilapia loops the loop and dashes across and back; milkfish darts round in fast passes; catfish noses along the bottom, then sneezes bubbles; snakehead stalks a worm and lunges; carp gulps sinking crumbs, then spins.

**The water.** `WaterScene animated` is a Lottie on a 7.3 s loop: the tilapia races in, stops to look at you, leaps past the sun with a splash and swims off, over rolling water. The leap stays clear of the hero's words at the default text size.

**The phone** (`PhoneScene`, 7 s): it hunts over the water, locks onto a tilapia and takes the photo. **Empty states** (7 s) each have a small pond, a fish and the thing that's missing.

Pictures move only in the places above, never in lists or anywhere data sits. They redraw at 30 fps, stop while another screen is in front, and are still under Reduce Motion.

Rules:

- Data the user is reading never moves for style. Score bars render at their final width. Results appear in their final state, with the record badge saying where the survey was saved. No staggered list entrance.
- Animate only transform and opacity, on the native driver. Lotties are the exception: they redraw a Skia canvas.
- App-triggered exits are faster than entrances (about 150 ms). A user-driven exit keeps the finger's velocity.
- Reduce Motion: spatial motion becomes a crossfade, press scale becomes opacity 0.85, moving pictures hold a still frame.
- Target 60 fps on a release build on an entry-level Transsion-class Android phone (C7).

Gestures (unchanged from v0.3): respond on press; track 1:1 and hand off velocity; pick the detent from the projected end point; rubber-band past the top detent; stay interruptible; leave the way you came; hint toward the outcome.

---

## 10. Haptics (`src/theme/haptics.ts`)

| Event | Haptic |
| --- | --- |
| Any press: button, icon button, row, card, link, banner action, map marker, sheet backdrop, segment, pill, filter chip (`withTap` / `haptics.tap`) | Heavy impact |
| Tab switched (not the tab already open), or Capture pressed in the tab bar (`haptics.navigate`) | Heavy impact |
| Stepper step (repeats while held, so it stays light) | Selection |
| Photo captured and saved on the phone | Success |
| GPS reaches ≤ 20 m (once per assessment) | Light impact |
| Survey saved (the flow reaches its results) | Success |
| Photo rejected | Warning |
| Save failed | Error |
| Scroll, typing, loops | Never |

Press haptics fire on release, never on press-in, so starting a scroll on a row stays silent; a busy or disabled control plays none. Haptics never carry meaning alone. Settings → Haptics → **Vibrate on taps and results** turns them all off; it is on by default and kept on the phone when signing out.

---

## 11. Illustration

- **Chunky shapes with grainy gradients,** in still and moving pictures alike: one big white-ringed eye, a few broad markings, two or three strokes on a fin. No glows or photos, and no gradients or grain outside illustrations. References: `docs/brand/inspo/lottie-inspo`. Pictures don't change with the theme (§2.6). The launch mark and the app icon stay flat (§14).
- **Fish** are drawn on a 240 × 120 grid. The art lives in `src/theme/species.ts`: lists draw it still, and the Lotties bend the same art, so rebuild both after a change. SVG copies and a preview sheet are in `docs/brand/species/`; regenerate them with `node docs/brand/species/build-species.mjs`.
- **Lotties** are in `ISDA/src/assets/lottie`: the water, the phone, one for each fish and four for empty states. Build them with `node docs/brand/lottie/build-lottie.mjs`; the files open in LottieFiles Creator. `LottiePicture` plays them with Skia's own player, so there is no Lottie library, and lays the grain over them (the files hold smooth gradients). Keep them 30 fps and seamless, with no images, fonts or expressions. The fish rig is in `docs/brand/lottie/fish.mjs`.
- **Scenes:** `WaterScene` is sun, water and a tilapia. `PhoneScene` is a phone over water with the reticle and a lime shutter. Both are Lotties and sit on the brand surface.
- **Empty states** sit on the screen's own ground, 240 × 180 (70% of that on a short phone or with large text): `checks` (a camera over a tilapia: no assessments yet), `areas` (a pin on a map, a milkfish: no saved areas), `trouble` (a rain cloud over a catfish: something would not load) and `missing` (a magnifier hunting a snakehead: not found). Reuse one of these before drawing another.
- **Where fish appear:** the Home hero (tilapia), the Home rail, Fish cards, a fish's page, the guide, and a FishTile at the start of every result and survey row.
- A fish is identity, never data: the suitability is carried by the class glyph and words beside it.
- Pictures are decorative and hidden from screen readers, except a fish's page hero ("Illustration of a Common Carp").

---

## 12. Slop pre-flight (v1.0)

`node .claude/skills/linaw-design-system/scripts/check-design.js ISDA/src` enforces the mechanical checks.

| Check | Result |
| --- | --- |
| Colour roles | Lagoon (interactive text, brand surface) and lime (capture, progress, the brand forward button), each locked to its jobs ✔ |
| Corner radii | 8 / 12 / 16 / 24 / 32 / full ✔ |
| Type sizes | On the ramp ✔ |
| Spacing | On the 4-pt grid (no `space[4] + 2` nudges) ✔ |
| Raw hex or rgba outside `src/theme/` | 0 ✔ |
| Emoji in chrome | 0 ✔ |
| Gradients outside illustrations | 0 ✔ |
| Duplicate labels per intent | 0 ✔ |
| Touch targets under 44 | 0 ✔ |

## 13. Open items

1. **iOS:** build and check the native tab bar on iOS 26 (Capture as a tab with selection off) and iOS 27 (prominent Capture), and the floating bar on iOS 15–25. Check the swimming hero on a device.
2. **Paper:** draw v1.0 (the palette and type boards, Home, the five guide pages, Fish and a fish's page, the floating bar, the camera primer, Survey detail's readings). The Paper weekly limit was reached on December 6, 2026.
3. **Dark mode on a device:** every role has a dark value, but the screens were checked on the emulator in light mode only.
4. **Contrast:** `destructive` on paper (5.9:1) and `errorFg` on `errorBg` (6.6:1) sit under 7:1, as they did in v0.3. Decide whether to deepen them.
5. **Round-1 usability:** Moderately blue vs Lagoon; the 48 pt segmented control; whether people read the unlabelled lime centre button as "take a photo".
6. **Filter chips:** the Map's filter card is the first screen to use `Chip` (with the new `leading` picture). Filtering History by water body is still to come.
7. **Blur:** no blur library is installed, so `bar` and `float` are 94% fills on Android and on iOS before 26.
8. **Haptics:** every event in §10 is called and plays through `react-native-haptic-feedback` (added December 8, 2026). The assessment flow fires success, warning and error when its state becomes `saved` or `rejected`, or a save fails. Settings → Haptics → Vibrate on taps and results turns them off, on by default and kept on the phone. Still open: the haptics haven't been felt on a real phone (the emulator has no motor). (Also on December 8, 2026 the spec adopted the flow's wording and structure: **Save and score**, **Retake photo**, "No suitable species", one screen with phases.)
9. **From v0.3, still open:** set the white status-bar glyphs on artboard 05b; draw the §8 states and the §6 route map in Paper; draw History's select mode, Saved areas, Save this area with its progress and "Map not available here" (#95). The legend popover is gone: the filter card's suitability chips carry the legend.
10. **Map redesign (December 9, 2026):** the photo pin, the area pill and New area follow the reference screenshots in `brand/inspo/`, not a drawn Paper mock. Draw them in Paper (09 · Map), with the photo stack, the fan-out with its leader lines and the filter sheet's three heights, and check pins and stacks with full-size photos on a phone with many surveys; there are no thumbnails yet.

## 14. Brand mark

Assets live in [brand/](brand/): the app icon package in `brand/linaw-icon/`, logo lockups in `brand/logo/`, and the review sheet `brand/brand-sheet.png`.

- **Concept.** A lens (the camera, clear water) cut by a water-surface wave, with a fish seen plainly beneath it. *Linaw* means clarity.
- **App icon.** Solid Lagoon `#005A9C` field, white lens, Lagoon wave and fish, white eye. No gradient, glow or shadow (§12). Source spec: `brand/linaw-icon/tmp/work/spec.json`; regenerate with the `app-icon-gen` skill rather than editing the layers.
- **Logo.** The mark inverted for a light ground (Lagoon disc, white wave and fish) plus "Linaw" in Inter 700 at −0.022em, outlined to paths. Disc ≈ 1.5× cap height; gap ≈ 0.2× disc.
- **Dark.** Disc `#4DA3E8` with a black wave and fish, wordmark `#F5F5F7`.
- **Don'ts.** Don't recolour the disc with a suitability colour or lime, add a tagline inside the lockup, or set the wordmark in another family.
- **Launch screen.** The icon's Lagoon field (`fixedColors.brandField`, the same light and dark) with the mark, 120 pt, in the middle: `ios/ISDA/LaunchScreen.storyboard` (the `LaunchMark` vector image), Android's `Theme.App.Starting` (before 12: `drawable/launch_background`; 12+: the system splash with `drawable/launch_splash_icon`). Regenerate the mark with `node docs/brand/build-launch.js`. The root view is Lagoon too until React draws, so there's never a black or white flash. React then shows `components/LaunchSplash`, which starts as that exact picture and animates it while the app opens: the wave in the lens rolls and bobs, the fish glides, "Linaw" rises in under the mark (cap height 30, 24 below it); once the account is open and the appearance applied (at least 1.2 s, one roll; at most 3 s) the mark swells to 112% and the overlay fades in 320 ms (`motion.launch`, `launch` in layout). Under Reduce Motion the mark holds still and the overlay only fades.

