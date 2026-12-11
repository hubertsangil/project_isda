# Style guide: Linaw CS 413 video board

Source: `docs/DESIGN_SYSTEM.md` v1.0 (the app is the reference build), `docs/brand/lottie/*.mjs` (the Lotties already in the app), `docs/storyboard_7min/` (the previous board). There is no website, so nothing is captured. The Linaw design system wins over the motion-reel "one accent" rule.

## 1. Palette
| Token | Hex | Source |
|---|---|---|
| `--bg` paper | #F4F3EE | design system 2.1 `bg` |
| `--ink` | #0F1E1C | `ink` |
| `--ink-2` slate | #45514F | `slate` (nothing lighter for text) |
| `--accent` Lagoon | #00548F | `accent` (links, selection) |
| brand surface | #005A9C | `brand`: opening, closing, capture hero |
| dark ground | #0A1312 | `bg` dark, scene 6 and the pond |
| `--card` | #FFFFFF | `card` |
| signal lime | #CBEA5B | capture, progress, forward button only. Never text on paper, never data |
| suitability | #009E73 #0072B2 #E69F00 #D55E00 | data only, always with glyph and label |
| water ramp | #0A4A80 #1E73B5 #5FA3DA #A9CDEB | `fixedColors`, Lotties only |
| speaker | San Gil #00548F, Busque #2E5650, Cuasay #566A26 | previous board |

## 2. Type
- One family: Linaw Rounded (400, 600, 700) in `assets/fonts/`. Display 700 at -0.03em; no other face. Technical names and logo are not retyped: the logo is the outlined SVG.
- Sizes at 1080p: titles 96 to 160 px, card titles 64 px, supporting 30 px, nothing that must be read under 28 px; diagram text at least 24 pt per the course checklist.
- Sentence case. Lagoon on the key word only, and only on paper. Tabular numerals on every number.

## 3. Rhythm
120 BPM (0.5 s per beat, grid only; no music). Each narrated sentence brings a new element; no hold over 4.5 s without a second event. Covers land on a half-beat. The end card holds under 2 s and keeps moving.

## 4. Transitions
Only Lottie covers (L1 to L9 in the shotlist) and hard cuts on a half-beat. Never a crossfade, spin, glitch, light leak or particle burst. Each Lottie has one fully covered frame; the scene swaps there and the incoming scene starts before the cover lifts.

## 5. Camera
Every held frame drifts 1.00 to 1.04. Punch-ins on phone UI up to 2x and 4x with a concentric mask. Perspective only for the phone dive, with a deep soft shadow.

## 6. Texture
Pictures (fish, water, Lotties) use the grainy gradient style of the app's illustrations; UI is clean. Shadows from the elevation table (`card`, `float`). Never glow.

## 7. Text in and out
Enter: rise through a mask, or grow out of the object it names (scale 0.88 to 1, opacity snaps in within 4 frames). Exit: lift through the mask or get covered. Never a fade. Swaps are sequential.

## 8. Lotties
Authored in code with `docs/brand/lottie/lottie.mjs` (Scene, bake, track), `fish.mjs`, `parts.mjs` (bubbles, splash), `water.mjs` (wave bands). 1920x1080, 30 fps, baked keyframes, gradients only, no images, fonts or expressions. Fish use the `playful` spring character; covers use `heavy`. Played by lottie-web canvas via `goToAndStop(frame, true)` from `seek(t)`, so they stay deterministic.

## 9. Sound
Transition SFX only (whoosh on cover entry, bubble pops, shutter, ticks, stamp slam). No music. -14 LUFS on the transition clips; the narration is recorded separately.
