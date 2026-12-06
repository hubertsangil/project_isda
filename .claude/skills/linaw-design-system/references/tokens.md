# Tokens

Code: `ISDA/src/theme/`. CSS-style names (`--color-accent`) are the Paper/HTML token names. The RN names are camelCase on `theme.colors`.

## Contents
1. Colour roles (light and dark)
2. Suitability classes
3. Accent rules
4. Typography
5. Space, touch, shape
6. Elevation
7. Materials

## 1. Colour roles

| RN key | CSS token | Light | Dark | Notes |
| --- | --- | --- | --- | --- |
| `bg` | `--color-bg` | #FFFFFF | #000000 | iOS systemBackground |
| `surface` | `--color-surface` | #F5F5F7 | #1C1C1E | Grouped surface; secondary button fill; card fill |
| `ink` | `--color-ink` | #1D1D1F | #F5F5F7 | Primary text. 16.8:1 / 19.3:1 |
| `slate` | `--color-slate` | #424245 | #C7C7CC | Secondary text. ≥ 10:1 on bg in both themes, 9.2:1 on surface |
| `hairline` | `--color-hairline` | #D2D2D7 | #38383A | Separators and card borders. Never text |
| `accent` | `--color-accent` | #005A9C | #4DA3E8 | Lagoon. 7.1:1 / 7.7:1 on bg |
| `accentSoft` | `--color-accent-soft` | #E8F1F9 | #0E2A40 | Selected tint |
| `onAccent` | `--color-on-accent` | #FFFFFF | #000000 | Text and icons on accent fill |
| `warningBg` / `warningFg` | `--color-warning-bg/-fg` | #FFF4DC / #5C3D00 | #3A2A00 / #FFD878 | "Not saved yet". 9.1:1 / 10.2:1 |
| `errorBg` / `errorFg` | `--color-error-bg/-fg` | #FBEDE3 / #8A3B00 | #3D1F0A / #FFB38A † | "Backup failed", "Couldn't save". 6.8:1 / 8.6:1 |
| `destructive` | `--color-destructive` | #B3261E | #FF6961 † | Delete only. 6.5:1 / 7.5:1 |
| `materialDarkSecondary` | — | #E5E5EA | #E5E5EA | Secondary text on the dark camera material |

† **Provisional.** The spec lists the dark error and destructive values as "to add" (DESIGN_SYSTEM.md §11 item 3). These values were chosen to meet the same contrast as their light pairs. Confirm them in Paper, then remove this mark.

Resolve all colours through `useTheme()`. Pass plain strings into animated styles, never theme objects.

## 2. Suitability classes (data colours)

| Class | Key | Score | Colour | Glyph | SF Symbol | Material Symbol |
| --- | --- | --- | --- | --- | --- | --- |
| Highly suitable | `highly` | ≥ 0.75 | #009E73 | filled circle with ✔ | `checkmark.circle.fill` | `check_circle` |
| Moderately suitable | `moderately` | 0.50–0.74 | #0072B2 | half-filled circle | `circle.lefthalf.filled` | `contrast` |
| Marginally suitable | `marginally` | 0.25–0.49 | #E69F00 | filled triangle | `triangle.fill` | `change_history` (filled) |
| Unsuitable | `unsuitable` | < 0.25 | #D55E00 | filled rounded square with ✖ | `xmark.square.fill` | `disabled_by_default` |

These come from the Okabe-Ito colour-blind-safe set and are the same in both themes. `classifyScore(score)` in `src/theme/suitability.ts` holds the thresholds, so never re-implement them.

- Orange is about 2:1 on white. That's acceptable only because it always comes with its glyph and label.
- Moderately blue (#0072B2) sits close to Lagoon. It's kept for colour-blind safety, but round-1 usability testing must confirm users don't read a Moderately bar as tappable. So never put a Moderately colour on anything interactive.

## 3. Accent rules

Lagoon is spent on three things only:
1. the primary action (filled), plus accent text on secondary and plain buttons;
2. the active or selected state (selected segment text, selected pill, active tab);
3. progress (the GPS acquisition bar).

Not allowed: accent icons as decoration, accent headings, accent card borders, or accent links inside body copy. A second accent hue is never allowed. Gradients are never allowed.

## 4. Typography

Inter (variable, optical size), set like SF Pro. On iOS the system font (SF Pro) is an accepted swap because its ramp is identical. The ramp is one step larger than iOS text styles, for outdoor legibility.

| Variant | CSS token | Size | Line | Weight | Tracking (em) | Tracking (RN pt) | Use |
| --- | --- | --- | --- | --- | --- | --- | --- |
| *display* | `--text-display` | 64 | 64 | 700 | −0.035 | — | Docs only, never in the app |
| `largeTitle` | `--text-large-title` | 34 | 40 | 700 | −0.022 | −0.75 | One per screen |
| `title1` | `--text-title-1` | 28 | 34 | 700 | −0.020 | −0.56 | Flow-step titles; all-unsuitable headline |
| `title2` | `--text-title-2` | 22 | 28 | 600 | −0.017 | −0.37 | Section and sheet titles |
| `title3` | `--text-title-3` | 20 | 28 | 600 | −0.014 | −0.28 | Species row titles |
| `headline` | — | 18 | 24 | 600 | 0 | 0 | Emphasised body, compact row titles, button labels |
| `body` | `--text-body` | 18 | 26 | 400 | 0 | 0 | Minimum for reading text, including the limitations note |
| `callout` | `--text-callout` | 16 | 22 | 400 | 0 | 0 | Helpers ("0–45 °C"), score numbers (600), rank numbers (600) |
| `subhead` | `--text-subhead` | 15 | 20 | 500 | 0 | 0 | Chips, secondary row lines (rows use 400) |
| `footnote` | `--text-footnote` | 14 | 20 | 400 | 0 | 0 | Small print only ‡ |
| `caption` | `--text-caption` | 13 | 18 | 700, uppercase | +0.06 | +0.78 | ASSUMED and section labels (section labels use 600) |

‡ `footnote` is used in the HTML screens (Species small print, the Capture first-run hint) but isn't yet in the spec's ramp table. It's allowed only for small print that isn't key information.

Rules:
- RN `letterSpacing` is in points, so pt = em × size. The variants already carry it; don't set `letterSpacing` by hand.
- Use tabular numerals (`fontVariant: ['tabular-nums']`, `<Text tabular>`) for every reading, score, distance, accuracy (±m) and count.
- Respect font scaling up to 200% (`maxFontSizeMultiplier={2}` is the `Text` default). Rows must reflow, not truncate. Never `numberOfLines={1}` on a key value.
- Emphasis uses weight within the family: `<Text weight="600">` inline. Never italics or a second family.
- Readings on the Survey detail screen are `selectable`.
- Secondary text inside a title (for example the common name in "Tilapia (Nile Tilapia)") drops to weight 400 in `slate`.

## 5. Space, touch, shape

- `space`: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64. The HTML prototype also uses 6, 10, 14, 18 and 20 for internal paddings. These are allowed only as the named constants in `layout.ts` (`space.gutter` = 20 and `inset.*`), never as fresh literals.
- Screen gutter is 20. Card inner padding is 18 horizontal. Row vertical padding is 16 for detailed rows and 14 for compact rows.
- `touch.min` 44 · `touch.primary` 56 · `touch.segment` 48 · `touch.stepper` 56.
- `radius.chip` 8 · `radius.control` 14 · `radius.segment` 10 (concentric) · `radius.card` 22 · `radius.full` 999.
- `shape.continuous` = `{ borderCurve: 'continuous' }` on every rounded view. It's iOS-only and Android ignores it.
- Hairlines are `StyleSheet.hairlineWidth` in `hairline` colour. Outlined chips (Assumed) use a 1.5 ink border.

## 6. Elevation

| Token | boxShadow | Where |
| --- | --- | --- |
| `elevation.segment` | `0 1px 3px rgba(0,0,0,0.12)` | Selected segment only |
| `elevation.floatControl` | `0 2px 10px rgba(0,0,0,0.14)` | Map controls, offline pill |
| `elevation.sheet` | `0 -6px 24px rgba(0,0,0,0.12)` | Map preview sheet |

Cards never get a shadow; they use a hairline border. The bigger the surface, the deeper its shadow. Nothing else casts one.

## 7. Materials

| Kind | Light | Dark theme | Where |
| --- | --- | --- | --- |
| `bar` | rgba(255,255,255,0.78) + blur 20, saturate 180% | rgba(28,28,30,0.78) † | Tab bar, Confirm bottom bar, Results action bar |
| `float` | rgba(255,255,255,0.84) + blur | rgba(28,28,30,0.84) † | Map offline pill, map control stack |
| `dark` | rgba(0,0,0,0.42) + blur | same | Camera: Cancel, GPS chip, tilt hint, bottom bar |

† Provisional: the spec defines the light materials only. The dark values are `surface` dark (#1C1C1E) at the same alpha.

- Content scrolls under bars. Don't put a hairline above or below a bar; the material itself separates. A screen with nothing behind its bar looks borderless, and that's correct.
- History and Species position the tab bar absolutely over the list.
- Never put a light material on another light material.
- On the dark material, text is weight 500 or more and secondary text is #E5E5EA (`materialDarkSecondary`).
- **Reduce Transparency:** materials become solid (`bg`; dark material → rgba(0,0,0,0.82)). **Increase Contrast:** solid, plus a 1 pt `ink` top edge.
- Blur isn't installed in this app yet, so `Material` currently renders the solid fallback everywhere. See `react-native.md`.
