# Components (v1.0)

Every component lives in `ISDA/src/components/` and is exported from `src/components/index.ts`. Measurements are the ones in code; the spec is `docs/DESIGN_SYSTEM.md` §5. `ComponentGalleryScreen` shows each one in light and dark.

## Contents
- Text, SectionHeader, SectionLabel
- Button, IconButton, Chip / ChipRow
- Card, ListGroup / ListRow, StatTile / StatGrid
- FishIllustration, FishTile, WaterScene, PhoneScene
- StatusBarScrim, FloatingTabBar, Sheet
- FieldGroup, SegmentedControl, SourceChoice, Stepper, TextField
- GpsChip, Camera chrome
- RecordBadge, Banner, LimitationsNote, AssumedChip
- PhotoPin (map)
- PhotoStack (map)
- SuitabilityGlyph, ScoreBar, SpeciesRow
- Material / ActionBar, EmptyState, Skeleton, Icon
- Composing screens

---

## Text
`<Text variant="body" color="ink|slate|accent|…" weight? tabular? selectable? align?>`
- Default variant `body`, default colour `ink`. `tint` takes a raw colour for the brand surface and illustrations (white on Lagoon); prefer `color` everywhere else.
- `maxFontSizeMultiplier` defaults to 2; `display` uses 1.5.
- Inline emphasis: nest `<Text weight="600">`.

## SectionHeader
The heading of a section on a content screen (Home's "Latest checks", "The five fish").
- `title3`, sentence case, `accessibilityRole="header"`; optional `subtitle` in `subhead` 400 slate under it (gap 2).
- Optional trailing `action`: label in `callout` 600 Lagoon + an 18 chevron, a 44-tall target with `hitSlop` 8, opacity 0.6 when pressed. Label "See all" unless the section needs something else.
- Aligned to the title's baseline end (`alignItems: 'flex-end'`), gap 12.

## SectionLabel
The caps label above a grouped list in Settings ("BACKUP"): `caption`, weight 600, slate. Only for grouped lists; content screens use `SectionHeader`.

## Button
| Variant | Fill | Label | Use |
| --- | --- | --- | --- |
| `primary` | `primary` (ink; near-white in dark) | `onPrimary` | One per screen, at the bottom |
| `signal` | `signal` (lime) | `onSignal` (ink) | Capture actions, and the forward button on the brand surface |
| `secondary` | `surface` | `ink` | Beside or below the primary |
| `plain` | none | `accent` | Text actions. `tone="onBrand"` or `"onDark"` makes the label white |
| `destructive` | none | `destructive` | Never next to a primary; confirmed in an action sheet |

- **Shape:** pill (`radius.full`), continuous corners. Regular: min height 56, padding 24. `size="compact"`: min height 44, padding 18 (header actions: Select, Cancel, Skip). `fit` hugs the label; otherwise it fills the row.
- **Label:** `headline`, centred, up to two lines. `icon` adds a 22 glyph (stroke 2.2) before it, gap 8.
- **Press:** scale 0.97 over 120 ms on press-in (native driver); opacity 0.85 under Reduce Motion.
- **Busy:** keeps its colour, swaps the label for a spinner plus `busyLabel` ("Saving…"), sets `accessibilityState.busy`, ignores presses. Back isn't blocked; a save already in flight still finishes.
- **Disabled:** rare: prefer saying why the action isn't ready. A disabled button keeps its label at 40% opacity.
- Two-button bars: gap 10; the secondary is `fit`, the primary fills.

## IconButton
A round button with only an icon. `accessibilityLabel` is required.
- Size 44 (default) or 56; glyph 22 (26 at 56), stroke 2.1. Press scale 0.94 (opacity under Reduce Motion).
- Tones: `card` (white, card shadow in light mode: header actions on paper) · `surface` (inside a white card) · `glass` (dark material, over pictures and photos) · `signal` (lime; capture only) · `onBrand` (white 14% on Lagoon: the guide's Back and Close).
- Home's header uses `help` (How Linaw works) and `user` (Settings). A fish's page pins a `chevronLeft` Back.

## Chip / ChipRow
A filter chip. First used by the Map's filter card (in a `ChipRow` under the card's pill tabs); History by water body is planned.
- Pill, min height 44, padding 16, gap 8, `callout`. Unselected: white (`card`), weight 500, optional 18 icon. Selected: ink fill (`primary`), a check icon, weight 600, so it never rests on colour. Optional `count` in tabular 400 (slate, or `onPrimary` when selected).
- Selecting fires `haptics.selection()`. Pressed (unselected): `pressed` fill.
- `leading`: a picture that stays beside the label selected or not (the Map's filters: a suitability glyph, a fish circle). Decorative; the label carries the meaning.
- In dark mode an unselected chip has a hairline edge, since sheets use the card colour there too.
- `ChipRow` scrolls sideways with the 20 gutter inside it, gap 8.

## Card
- White (`card`), radius 24 (`shape="hero"`: 32), continuous corners, `elevation.card` in light mode. No border.
- Padding: `content` 16 with gap 12 (default) · `list` 6 vertical / 18 horizontal (rows bring their own) · `none`.
- Tones: `surface` (sunken, no shadow: quiet notes) · `plain` (paper fill + hairline) · `brand` (Lagoon, clips its children).
- Rows inside a card are separated by a hairline; to clip their press highlight to the corners, put `overflow: 'hidden'` on an inner view, not on the card that carries the shadow (as `ListGroup` does).

## ListGroup / ListRow
The Settings pattern. A white group, radius 24, card shadow, with an inner view that clips the rows. Optional caps `label` above and a `footer` note below. Rows are at least 56, padding 16, hairlines between them, and highlight with `pressed` (no scale). Row kinds: value, chevron, toggle (with a busy state that keeps the switch's footprint), and centred `action` rows (accent or destructive).

## StatTile / StatGrid
A labelled reading: Survey detail's "Saved conditions", sample in the gallery.
- A 40 round well (`surface`, ink icon 20) or a 24 colour swatch (water colour), then the label in `subhead` 400 slate over the value in `headline` tabular. Children (an `AssumedChip`) go under the value.
- `selectable` makes the value copyable (the tile is then not one accessibility element, so the text can be selected); otherwise the tile reads "Label: value".
- `StatGrid`: two per row, wrapping, equal widths (`flexBasis` 46%, grow), row gap 16, column gap 12. Put a long value (location) last so it gets a row of its own. From 130% text, one per row.

## FishIllustration
`<FishIllustration species={id} width={w} animated? flip? accessibilityLabel? />`
- Draws the species' art from `species.ts` with Skia; the height is half the width (240 × 120 grid). Unknown ids draw a neutral fish.
- `animated` plays the species' own Lottie routine. Use it only on a fish's page hero. It's still under Reduce Motion.
- Decorative unless you pass `accessibilityLabel` (a fish's page hero: "Illustration of a Common Carp").

## FishTile
The fish on its species tint in a square: `size` 56 (default; `lanes.fish`) in result, survey and Home rows, 44 in compact result rows. Radius 12 (or `shape="circle"`). Hidden from screen readers: the row's label names the fish.

## WaterScene / PhoneScene
Brand pictures, drawn for the Lagoon surface (put them inside a `brand` card or page, which clips them).
- `WaterScene`: a Lottie of a sun (top right), rolling water and a tilapia that leaps. `animated` (Home's hero and the guide's first page only) plays it; without it, it's still. `waterline` sets where the water starts (0.45 by default; Home's hero uses 0.52).
- `PhoneScene`: a Lottie of a phone over the water that hunts, locks onto a tilapia and takes the photo. Used on the guide's second page and the camera primer.
- Both look the same in light and dark and are decorative.

## LottiePicture
`<LottiePicture name="water" width height scale x? y? playing? stillFrame? />`
- Loops a Lottie from `src/assets/lottie` with Skia's Skottie. `scale`, `x` and `y` place the file's units on the canvas; the placement numbers live in `lottieLayout.ts`.
- Lays a fine grain over whatever the file draws.
- Redraws at the file's frame rate, holds its frame while another screen is in front, and shows `stillFrame` under Reduce Motion.
- Screens use `WaterScene`, `PhoneScene`, `FishIllustration` and `EmptyState`, not this.

## StatusBarScrim
`<StatusBarScrim visible? />` paints `bg` behind the status bar (height = top safe-area inset; nothing when it's 0). Render it **last**, as a sibling after the scroll view, inside a `flex: 1` wrapper that carries the screen background.
- Without `visible` it always shows: Home, Fish, History (list state), Settings.
- With `visible` (an Animated 0→1 value driven by scroll) it fades in: a fish's page, where it reaches 1 as the sheet's top meets the status bar.
- Not for screens with a system header, a full-bleed top (map, camera) or the brand surface (the guide).

## FloatingTabBar
Linaw's tab bar for Android and iOS before 26 (`src/app/navigation/FloatingTabBar.tsx`, used through `tabBar.tsx`).
- The iOS 26 tab bar's layout, solid instead of Liquid Glass: a capsule (`navBar`, radius full, `shape.continuous`), 64 tall, `nav.inset` (4) padding, 16 from the screen sides, max 520 wide, on the bottom safe-area line (`floatingBarBottom`: at least 8 from the edge; 8 above Android's 3-button bar, which gets a `bg` strip behind it), with a `navEdge` hairline and `elevation.float`.
- Five equal tabs (`PressableScale`, 0.92): a 24 icon (stroke 1.9, selected 2.4) over a `label`. Selected: `accent` icon and label at 700. Unselected: `navInactive` (ink) at 500. Labels stop at 120% font scale. `haptics.navigate()` on a switch.
- `SelectionLozenge`: one `navIndicator` capsule, a tab wide, that springs (`withSpring`, 400 ms, damping 0.8) to the selected tab; it jumps under Reduce Motion. It is mounted with its background and only its opacity and position change: on Android, a background added to a rounded view after mount draws square.
- Capture: the middle tab, camera icon over **Capture**, never selected; `accessibilityRole="button"`, label "Start assessment", hint "Opens the camera". Its press is routed to the Capture tab's listener, which opens the assessment.

## Sheet
Linaw's bottom sheet (`src/components/Sheet.tsx`), the same on iOS and Android. Use it through `SheetRoute` in `MainNavigator.tsx`; don't use the system `formSheet`, which floats inset from the sides on iOS 26.
- Full width, running to the bottom edge; top corners radius 32; `bg` in light mode, `card` in dark; `elevation.sheet`. Sized to content, never taller than the screen minus the status bar and 8, so long content scrolls.
- Backdrop `materials.dark`, fading with the sheet's position. Tapping it closes ("Close" button, hidden from screen readers; the grabber is the accessible close).
- A 24-tall opaque grab strip with a 32 × 4 `hairline` pill, laid over the content's top padding; its touch area reaches 44 via `hitSlop`. Drag it down to close.
- Content: no background of its own, a top padding of at least 24 (under the grab strip), and the bottom safe area plus 16 at the end.

## FieldGroup
The header of an input group on Confirm conditions: label in `headline` ink, optional "Required" in `subhead` slate on the right. Gap 10 for the segmented control, 12 for pills and the stepper.

## SegmentedControl (water body)
- **Pond · River · Lake · Coastal.** Track: `surface`, radius 16, padding 4, gap 4 (outer height 56).
- Segments: flex 1, min height 48, radius 12 (concentric). Selected: `raised` fill + `elevation.segment`, `callout` 600 ink. Unselected: no fill, `callout` 500 slate.
- **Starts with nothing selected** (`value: null`, decision D-07).
- Selecting fires `haptics.tap()`; the fill swaps instantly. Select on `onPress`, never `onPressIn` alone: TalkBack's double tap only sends `onPress`.
- Past 110% text the segments sit two per row.
- `accessibilityRole="radiogroup"`, each segment `radio` with `checked`.

## SourceChoice (temperature and salinity source)
- Pills "Measured" / "Use assumed 28 °C" (salinity: "Use assumed 0 ppt"). One must be chosen; no default.
- Each pill: min height 44, padding 16, gap 8, radius full, border 1.5. Unselected: hairline border, `callout` 500 ink. Selected: `accentSoft` fill, Lagoon border, `callout` 600 Lagoon and an 18 check icon.

## Stepper
- Row, gap 12: [− 56×56] [field, flex, 56 tall] [+ 56×56] [unit in a 40 lane].
- Buttons: radius 16, `surface` fill (pressed: `hairline`), Lagoon glyph. Field: radius 16, 1.5 hairline border, value in `title2` 600 tabular, centred. Unit outside the field in `body` 500.
- Range helper below in `subhead` slate. Decimal keypad on tap. Press-and-hold repeats after 400 ms, then every 80 ms, with a selection tick per step. Limits disable that edge's button.
- `accessibilityRole="adjustable"` with increment and decrement actions. The buttons step on press-in for touch and on `onPress` for screen readers.
- A typed value counts as it's typed, not on blur. `onBlankChange` says when the field holds no number, so the form can't save it.
- From 130% text (`useTextScale().large`) the unit moves under the row.

## TextField
- Label above in `headline` (never placeholder-only). Field: min height 56, radius 16, 1.5 hairline border, paper fill, `body` input, padding 16.
- Focus: Lagoon border. Error: `errorFg` border plus a warning icon and an `errorFg` `subhead` message, which replaces the helper. Validate on blur or submit; clear as soon as the user edits.
- `secure` adds a "Show"/"Hide" text toggle (44 target).

## GpsChip
- Searching: `location` icon, "Finding location…" (`subhead` 600), "±34 m · 12 s" (tabular; pass `searchingSince` and the seconds count live, left out of the spoken label), then a 4-tall Lagoon progress bar animating `scaleX` only, and "Need ±20 m to save". Ready: `checkCircle` + "Location ready ±14 m", no bar.
- Radius 16, min height 44. Light screens: `surface` fill, `hairline` track. On the camera (`on="dark"`): dark material, white text, #E5E5EA secondary, `materialDarkTrack`.
- `haptics.light()` once when accuracy first reaches 20 m. GPS never blocks the shutter. Photo review waits for ±20 m before **Continue** hands the photo to the flow.

## Camera chrome
- `CameraIconButton`: 44 round dark-material button (Cancel). `CameraIconSlot`: an empty 44 slot.
- `Reticle`: a 290 square, four white corner brackets (arm 44, stroke 3, corner radius 16).
- `CameraHint`: one hint line on a dark-material pill.
- `Shutter`: an 80 white ring (4) around a 62 disc; spinner while busy.
- Bottom bar: `Material kind="dark"` with Photo tips (`plain`, `tone="onDark"`) · Shutter · an empty slot.

## RecordBadge
| State | Icon | Text | Fill |
| --- | --- | --- | --- |
| `local` | phone | Saved on this phone | `surface` |
| `backedUp` | cloudCheck | Backed up | `surface` |
| `pending` | clock | Will back up when connected | `surface` |
| `failed` | warning | Backup failed · safe on phone | `errorBg` / `errorFg` |

Pill, 32 tall (not interactive), padding 10, gap 6, a 16 icon, `subhead`. Each state has its own icon.

## Banner
- `warning` (warningBg / warningFg) or `error` (errorBg / errorFg): an icon, a `headline` title, optional `body` detail and an optional plain action (44 target).
- Radius 16, padding 16, gap 10. Fades in with an 8 pt rise over 200 ms (fade only under Reduce Motion). `accessibilityRole="alert"`, live region.

## LimitationsNote
- Inline under every fresh result list (Results, the Fish tab, a fish's page); never collapsed there. An info icon, then `body` ink text with the not-measured clause in 600.
- `tone="plain"`: on the page, padding 20/20/24. `tone="surface"`: a sunken card, radius 24, padding 20 (Fish tab, a fish's page).
- `tone="compact"`: a saved survey, where the readings lead. An ⓘ and the short lead ("A screening estimate, not a lab test.") in `subhead` slate on a 44-tall button with a chevron; a tap opens the rest in place (`expanded` state). It sits at the end of Survey detail's recommendations card.

## AssumedChip
An ink 1.5 outline, radius 8, 32 tall, padding 10, gap 6: "ASSUMED" in `caption` + the value in `subhead` 500 tabular. An outline, never a fill: it's a label, not a button.

## SuitabilityGlyph / ScoreBar
- Glyph lane 28; glyph 26 in detailed rows, 24 in compact rows and next to class words. Highly: green circle + white check; Moderately: blue ring, right half filled; Marginally: orange triangle; Unsuitable: red-orange rounded square + white ✖ (symbol geometry, exempt from the radius scale). Its label is the class name; it never stands alone.
- ScoreBar: a 6-tall `surface` track, radius full; the class-colour fill at `score × 100%`, **rendered at its final width**; slate ticks at 0.25 / 0.50 / 0.75; the score in a 36 lane, `callout` 600 tabular, two decimals.

## SpeciesRow
Fixed lanes so columns line up across all five rows: rank 12 · lead · content · score 36, gap 12. The rank and score lanes grow with the text size (`useTextScale().scale`); from 130% a compact row's score sits under its class.
- **Lead:** with `speciesId`, a `FishTile` (56 detailed, 44 compact) and the class glyph moves next to the class words; without it, the glyph in its 28 lane (v0.3 layout).
- **Detailed** (ranks 1–2): title in `title3` (common name in parentheses, 400 slate); class line in `callout` 500 ("Highly suitable · Best match": rank 1 only, never when all are unsuitable); the ScoreBar; "Limited by: **cloudiness**" or "No factor limiting" in `subhead` slate.
- **Compact** (ranks 3–5): title in `headline`, then "Marginally suitable · cloudiness"; the score lane at the right.
- Rows sit in a `Card padding="list"`, with hairlines between rows only: pass `separator` on every row but the last. Pressable rows highlight with `pressed`; they don't scale. One accessibility element per row: rank, species, class, score, limiting factor.

## PhotoPin
The Map's survey pin (09 · Map, after `docs/brand/inspo/`). `<PhotoPin photo species cls selected? tip? accessibilityLabel accessibilityHint? onAccessibilityTap?>` inside a MapLibre `Marker` with `anchor="bottom"`; geometry is the `pin` token group in `layout.ts`. The frame and tip are one Skia shape with one shadow (`PinShape`/`PinSilhouette` in `pinParts.tsx`, outline from `pinShape.ts`); the photo sits on it unframed. Never draw a pin's frame and tip as separate shapes. `silhouette={false}` keeps the room but draws no frame: a fanned-out pin (`screens/MapScreen/FannedPin`) draws frame and tail itself (`pinTailPath`): the tail leaves from the middle of the side facing the spot, never a corner, and curves to a hub on the spot (`pin.stemBase`, `pin.stemNeck`, `pin.hub`, `pin.spot`).
- A 56 card-coloured square (radius 16, 4 frame) holding the photo at radius 12, or a camera icon on `surface`; a pointed tip (16 × 10, Skia) under it. The pin is laid out symmetrically, so the tip is the anchor.
- Fish bubbles: 28 `FishTile` circles with a 2 card ring on the top edge, best first, overlapping by 10; past `pin.maxBubbles` (2), a "+N" disc in `primary`. Decorative: the label names the fish.
- The class glyph in a 28 card disc on the bottom-left corner; `info` when no result is stored. Never colour alone.
- `selected`: Lagoon frame and tip.
- One accessible element: "Pond, Today 9:41 AM · ±9 m. Tilapia · Highly suitable. Also suits Bangus and Carp." (`markerLabel` in `MapScreen/mapFormat.ts`).

## Material / ActionBar
- `<Material kind="bar|float|dark" bottomInset? edge?>`: the theme's material fill. `bar` is 94% paper (action bars), `float` is 94% white, or `card` in dark (map chrome, History's export bar), and `dark` is the camera material. No blur is installed. Under Reduce Transparency, or with `edge` (Increase Contrast, which also draws a 1 pt ink top edge), every kind is solid: `bg`, `card`, or the solid dark material.
- `ActionBar`: `Material kind="bar"` with padding 12 top and 20 sides plus the bottom safe area; an optional `fit` secondary and the one primary, gap 10; optional status `above` the buttons.

## EmptyState
Optional moving `picture`: `checks` (a camera over a tilapia: no assessments yet), `areas` (a pin on a map, a milkfish: no saved areas), `trouble` (a rain cloud over a catfish: something would not load) and `missing` (a magnifier hunting a snakehead: not found). It shrinks to 70% on a short phone or with large text. Then the `title2` title; `body` slate message; then the primary action. Defaults: "No assessments yet" / "Your first takes about 2 minutes." / **Start assessment**.

## Skeleton
`SkeletonBlock` (`surface`, radius from the scale, no shimmer) and `ResultsSkeleton` (title bar, 4 chip blocks, 2 tall rows, 3 short rows). A skeleton matches the real layout.

## Icon
`<Icon name size color|tint strokeWidth?>`: stroked 24-grid paths drawn with Skia, round caps and joins, default stroke 1.8.
Names: `star` (the Map's default area), `check`, `checkCircle`, `close`, `plus`, `minus`, `chevronLeft`, `chevronRight`, `chevronDown`, `arrowLeft`, `arrowRight`, `info`, `warning`, `help`, `phone`, `clock`, `history`, `calendar`, `cloud`, `cloudCheck`, `cloudOff`, `wifiOff`, `location`, `locate`, `map`, `layers`, `legend`, `camera`, `cameraWater`, `image`, `frame`, `tilt`, `standBack`, `sun`, `notMeasured`, `species`, `fish`, `home`, `user`, `settings`, `sliders`, `search`, `folder`, `download`, `share`, `thermometer`, `droplet`, `waves`, `ruler`, `scale`, `name`, `note`, `pencil`, `trash`, `refresh`, `book`, `shield`, `lock`, `signOut`.
New icons go on the 24 grid with stroke 1.8 and round joins. No emoji in chrome, ever.

## Composing screens
- **Tab screen:** paper ground; content in a `ScrollView` padded with `useTabScreenInsets()` (top safe area + 8, bottom = bar + 24) and `{...insets.scroll}`; 20 gutters; gap 24 between sections; `<StatusBarScrim />` last.
- **Headers:** Home has a greeting row with IconButtons and one `display` question. Other tab screens open with a `largeTitle` and, if needed, one `body` slate line. Pushed screens without a system header put a `card` IconButton Back at the top left.
- **Sections:** `SectionHeader` (sentence case) over a white `Card`, a rail or a list.
- **Lists:** rows inside a white `Card` with hairlines between them, or white cards per item (History, Fish). Row titles `headline`, secondary lines `subhead` 400 slate.
- **Bottom actions:** `ActionBar` with one primary. On a tab screen, pin floating controls with `AboveTabBar` instead.
- **The Results order** (as built) is fixed: `largeTitle` "Assessment results", the record badge, the all-unsuitable banner or the tie note, the species list in a card, "Conditions and provenance" (Assumed where relevant), the limitations note, then the action bar (New survey · **Done**). The survey is already saved by then: **Save and score** on Conditions does both.
- **All unsuitable:** a warning banner "No suitable species" replaces the ranking emphasis, and no row is Best match. Survey detail and the map word the same case "None of the 5 species suit these conditions".

## PhotoStack
The Map's cluster (09 · Map): pins that would overlap at this zoom. `<PhotoStack photos count accessibilityLabel accessibilityHint? onAccessibilityTap?>` inside a MapLibre `Marker` with `anchor="bottom"`. Shares the frame, photo and tip with PhotoPin (`pinParts.tsx`), so a stack and a pin line up on the map.
- Up to `pin.stackPhotos` (3) photos, newest in front; the two behind shift `pin.stackOffset` and tilt `pin.stackTilt` degrees either way.
- The count sits in an ink (`primary`) disc with a card ring on the top corner, tabular, "99+" past 99. No glyph or fish: the label (`clusterLabel`) says the count and the classes in words.
- Tapping zooms in until every pin that can stand alone does (`clusterZoom`), leaving any at one spot as a smaller stack. Only a stack whose pins all share a spot (`sameSpot`) fans out instead (`fanOffsets`).

## Map filter sheet
`screens/MapScreen/MapFilterCard.tsx`. Always up, full width, from the bottom edge behind the tab bar (`TabBarSpacer` from `app/navigation/tabBar` pads its content above the bar), `float` material, `radius.hero` on top, `elevation.sheet`.
- Head: a 32×4 grabber, **Filters** in `title2` weight 700 with the summary ("12 of 30 surveys" / "All surveys") in `subhead` slate, and **Clear filters** when any are on.
- Three detents in the `mapFilters.ts` store (`useFilterCard().detent`, `stepDetent`): `closed` (head), `peek` (plus Suitability, the legend; the default), `open` (Suitability, Suits this fish, Water body). Chips wrap (`flexWrap`, gap 8); no `ChipRow`, no tabs. Past 75% of the screen the body scrolls.
- Drag the head (PanResponder capture on vertical moves, so taps still reach the title and Clear), or tap it: closed→peek→open→peek. Release picks the detent from `projectRelease`, springs with `motion.sheetRelease`, fires `haptics.selection()`. Reduce Motion: a short timing.
- Groups below the current height fade with the drag and are hidden from VoiceOver and touch. The head button carries `expand`/`collapse` accessibility actions ("Show more filters", "Show fewer filters").
- `above`: content riding on the sheet's top edge (the map's attribution, a banner). `onRestHeight` gives the map its framing padding.
