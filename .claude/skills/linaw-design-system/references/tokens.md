# Tokens (v1.0)

Code: `ISDA/src/theme/`. RN names are camelCase on `theme.colors` and the exported objects (`space`, `radius`, …). Contrast ratios are WCAG, measured against `bg` unless stated.

## Contents
1. Colour roles (light and dark)
2. Signal, Lagoon and ink: who spends which colour
3. Suitability classes
4. Species tints and illustration colours
5. Typography
6. Space, touch, shape, lanes, nav
7. Elevation
8. Materials and the status bar

## 1. Colour roles (`colors.ts`)

| Key | Light | Dark | Contrast (light / dark) | Use |
| --- | --- | --- | --- | --- |
| `bg` | #F4F3EE | #0A1312 | — | Page ground (warm paper) |
| `card` | #FFFFFF | #152120 | — | Cards, list groups, fields, sheets, header icon buttons |
| `surface` | #EBEAE3 | #1E2C2A | — | Sunken: secondary buttons, tracks, skeletons, icon wells, notes |
| `raised` | #FFFFFF | #2B3B39 | — | The selected segment on its track |
| `ink` | #0F1E1C | #EEF3F0 | 15.5:1 / 16.8:1 (17.2:1 on `card`) | Primary text, every key value |
| `slate` | #45514F | #B4C2BE | 7.4:1 / 10.2:1 (8.3:1 on `card`, 6.8:1 on `surface`) | Secondary text. Never lighter |
| `hairline` | #DDDCD4 | #273634 | — | Separators. Never text |
| `accent` | #00548F | #5AAEEA | 7.1:1 / 7.8:1 (7.9:1 on `card`) | Lagoon text: links, plain buttons, selection, focus |
| `accentSoft` | #E3EEF7 | #102A3C | — | Selected pill fill, explanatory icon wells |
| `onAccent` | #FFFFFF | #04121F | — | Text on an accent fill (Home's step numbers) |
| `primary` / `onPrimary` | #0F1E1C / #FFFFFF | #EEF3F0 / #0A1312 | 17.2:1 / 16.8:1 | The primary button |
| `signal` / `onSignal` | #CBEA5B / #0F1E1C | same | 12.6:1 | Lime: capture, active tab, progress |
| `brand` / `onBrand` | #005A9C / #FFFFFF | #0B4E84 / #FFFFFF | 7.1:1 / 8.6:1 | Brand surface and the text on it |
| `onBrandSecondary` | #D3E5F4 | #CFE2F2 | 5.5:1 / 6.5:1 on `brand` | Supporting lines on the brand surface only |
| `warningBg` / `warningFg` | #FFF1D2 / #5C3D00 | #3A2A00 / #FFD878 | 8.8:1 / 10.2:1 | "Not saved yet", "Camera access is off" |
| `errorBg` / `errorFg` | #FBE9DD / #8A3B00 | #3D1F0A / #FFB38A | 6.6:1 / 8.6:1 | "Couldn't save", "Backup failed" |
| `destructive` | #B3261E | #FF6961 | 5.9:1 / 6.7:1 (6.5:1 on `card`) | Delete only |
| `pressed` | #ECEBE4 | #1E2C2A | — | Row press highlight |
| `navBar` | #0F1E1C | #1A2827 | — | Floating tab bar fill |
| `navInactive` | #C3CEC9 | #AEBDB8 | 10.6:1 / 7.8:1 on `navBar` | Inactive tab icon and label |
| `navIndicator` | rgba(203,234,91,0.18) | rgba(203,234,91,0.16) | lime on it 7.9:1 / 7.4:1 | Pill behind the active tab's icon |
| `navEdge` | transparent | #2E403E | — | Hairline around the bar in dark mode |

Under 7:1 on purpose: `onBrandSecondary` (supporting lines next to a 7.1:1 white headline). Under 7:1 and open (DESIGN_SYSTEM §13): `errorFg` and `destructive`, which always come with an icon and words.

Why `accent` isn't the brand hex: on the paper ground #005A9C is 6.4:1, so interactive text uses the deeper #00548F (7.1:1). The brand *surface* keeps #005A9C, the app icon's colour.

Resolve every colour through `useTheme()`. Pass plain strings into animated styles, never theme objects.

## 2. Who spends which colour

| Colour | Spent on | Never |
| --- | --- | --- |
| Ink (`primary`) | The one primary button per screen; key values | Decoration |
| Lagoon text (`accent`) | Links ("See all", "How Linaw works"), plain buttons, the selected pill's text and border, focus, Home's numbered steps | Headings, card borders, decoration |
| Lagoon surface (`brand`) | The capture hero, the guide's pages, the camera primer's picture | Buttons on paper |
| Lime (`signal`) | Capture (the tab bar's centre disc, the hero's shutter), the active tab, the guide's progress, the forward button on the brand surface | Text or icons on a light ground (1.2:1 on paper); data |
| Suitability colours | Glyphs and score bars | Chrome of any kind |
| Species tints | Behind fish illustrations | Chrome; meaning suitability |

Icon wells: an `accent` icon in an `accentSoft` circle marks an explanatory row (camera primer); an `ink` icon in a `surface` circle marks a data row (StatTile, the range cards on a fish's page).

## 3. Suitability classes (data colours, unchanged)

| Class | Key | Score | Colour | Glyph | SF Symbol | Material Symbol |
| --- | --- | --- | --- | --- | --- | --- |
| Highly suitable | `highly` | ≥ 0.75 | #009E73 | filled circle with ✔ | `checkmark.circle.fill` | `check_circle` |
| Moderately suitable | `moderately` | 0.50–0.74 | #0072B2 | half-filled circle | `circle.lefthalf.filled` | `contrast` |
| Marginally suitable | `marginally` | 0.25–0.49 | #E69F00 | filled triangle | `triangle.fill` | `change_history` (filled) |
| Unsuitable | `unsuitable` | < 0.25 | #D55E00 | filled rounded square with ✖ | `xmark.square.fill` | `disabled_by_default` |

Okabe-Ito, the same in both themes. `classifyScore(score)` in `src/theme/suitability.ts` holds the thresholds; never re-implement them. Orange is about 2:1 on paper, so it always comes with its glyph and label. Moderately blue sits near Lagoon, so never put it on anything interactive.

The Forel-Ule water-colour scale (`forelUleScale`, FU 1–21) is data too: swatches only.

## 4. Species tints and illustration colours

`speciesTintFor(id, scheme)` (`species.ts`):

| Id | Local name | Light | Dark |
| --- | --- | --- | --- |
| `tilapia_nile` | Tilapia | #DCE8EE | #182A33 |
| `milkfish` | Bangus | #D9ECEA | #16302D |
| `catfish_african` | Hito | #E8E2D4 | #2A261D |
| `snakehead_striped` | Dalag | #E2E6D0 | #23291A |
| `carp_common` | Carpa | #F3E4C6 | #33291A |
| `generic` (unknown ids) | — | #E3EEF7 | #102A3C |

`fixedColors` (don't flip with the theme): `waterDeep` #0A4A80 · `waterMid` #1E73B5 · `waterLight` #5FA3DA · `waterFoam` #A9CDEB · `sun` #F6C445 · `sand` #E9D9B4 · `reed` #5E8B4A · `ink` #0F1E1C (device frames) · `white` · `black` · `brandRaised` rgba(255,255,255,0.14) (panels and round buttons on Lagoon) · `brandTrack` rgba(255,255,255,0.30) (unfilled progress on Lagoon) · `photoScrim` rgba(10,19,18,0.55) · `materialDarkSecondary` #E5E5EA · `materialDarkTrack` rgba(255,255,255,0.30).

## 5. Typography (`typography.ts`)

Linaw Rounded (Google Sans Flex with rounded stroke ends), bundled in 400, 400 italic, 500, 600 and 700. One step larger than iOS text styles.

| Variant | Size | Line | Weight | Tracking (em) | RN pt | Use |
| --- | --- | --- | --- | --- | --- | --- |
| `display` | 40 | 44 | 700 | −0.03 | −1.2 | Home's question, the guide's first page. One per screen. Max scale 150% (`DISPLAY_FONT_SCALE`) |
| `largeTitle` | 34 | 40 | 700 | −0.022 | −0.75 | Tab screen titles |
| `title1` | 28 | 34 | 700 | −0.020 | −0.56 | Hero title, guide pages, flow steps, primer, survey title |
| `title2` | 22 | 28 | 600 | −0.017 | −0.37 | Sheet titles, empty states, all-unsuitable |
| `title3` | 20 | 28 | 600 | −0.014 | −0.28 | Section headers, card titles, species names |
| `headline` | 18 | 24 | 600 | 0 | 0 | Emphasised body, row titles, button labels, stat values |
| `body` | 18 | 26 | 400 | 0 | 0 | Minimum for reading text |
| `callout` | 16 | 22 | 400 | 0 | 0 | Helpers, scores (600), links (600) |
| `subhead` | 15 | 20 | 500 | 0 | 0 | Chips, secondary row lines (400 in rows) |
| `footnote` | 14 | 20 | 400 | 0 | 0 | Small print only |
| `caption` | 13 | 18 | 700, caps | +0.06 | +0.78 | ASSUMED and grouped-list labels |
| `label` | 13 | 18 | 500 (700 active) | 0 | 0 | Tab bar labels; max scale 120% |

- `letterSpacing` is built into each variant; never set it by hand.
- `tabular` on every reading, score, distance, accuracy and count.
- Font scale to 200% (`MAX_FONT_SCALE`). Rows reflow; never `numberOfLines={1}` on a key value.
- Emphasis: `<Text weight="600">` inline. Italics only for scientific names.

## 6. Space, touch, shape, lanes, nav (`layout.ts`)

- `space`: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64; `space.gutter` 20.
- `inset`: `tight` 10 · `rowCompact` 14 · `card` 18 · `cardList` 6 · `chipGap` 6 · `chip` 10. Never as fresh literals.
- `touch`: `min` 44 · `primary` 56 · `segment` 48 · `chip` 32 (non-interactive height).
- `radius`: `chip` 8 · `thumb` 12 · `segment` 12 · `control` 16 · `card` 24 · `hero` 32 · `full` 999.
- `shape.continuous` = `{ borderCurve: 'continuous' }` on every rounded view (iOS; Android ignores it).
- `hairline` = `StyleSheet.hairlineWidth`; `outline` 1.5 for outlined chips, pills and fields.
- `lanes` (species rows): `rank` 12 · `glyph` 28 · `score` 36 · `unit` 40 · `fish` 56.
- `nav` (floating bar): `height` 68 · `capture` 58 · `side` 16 · `lift` 8 · `indicatorWidth` 52 · `indicatorHeight` 30.
- `camera`: `reticle` 290 · `bracket` 44 · `bracketStroke` 3 · `shutter` 80 · `shutterRing` 4 · `shutterInner` 62.

## 7. Elevation

| Token | boxShadow | Where |
| --- | --- | --- |
| `elevation.card` | `0 1px 2px rgba(15,30,28,0.06), 0 6px 20px rgba(15,30,28,0.05)` | Cards, list groups, header icon buttons, fish cards. **Light mode only** |
| `elevation.segment` | `0 1px 3px rgba(15,30,28,0.14)` | Selected segment |
| `elevation.floatControl` | `0 2px 10px rgba(15,30,28,0.16)` | Map controls, the hero's shutter disc |
| `elevation.float` | `0 10px 28px rgba(15,30,28,0.24), 0 2px 6px rgba(15,30,28,0.12)` | The floating tab bar |
| `elevation.sheet` | `0 -6px 24px rgba(15,30,28,0.12)` | In-app bottom sheets |

In dark mode a card is lighter than the ground and casts no shadow. The bigger the surface, the deeper the shadow.

## 8. Materials and the status bar

| Kind | Light | Dark theme | Where |
| --- | --- | --- | --- |
| `bar` | rgba(244,243,238,0.94) | rgba(10,19,18,0.94) | Bottom action bars |
| `float` | rgba(255,255,255,0.94) | rgba(21,33,32,0.94) | Map chrome, the History export bar |
| `dark` | rgba(0,0,0,0.42) | same | Camera chrome; `glass` icon buttons |

- No blur library is installed: `Material` renders solid (`bg`, or the dark material). The iOS 26 tab bar is the system's own glass.
- Never a light material on a light material. On the dark material, text is 500+ and secondary text is #E5E5EA.
- **Reduce Transparency:** solid (dark → `materials.darkSolid` rgba(0,0,0,0.82)). **Increase Contrast:** solid plus a 1 pt ink top edge.
- **Status bar:** `StatusBarScrim` paints `bg` behind the status bar (height = top safe area) on screens that scroll under it. Pass `visible` (an Animated 0→1 value) to fade it in over a tinted hero.
