# Brief

Preset: `linaw` (Linaw). Fields it did not fill still say `?`.

Fill every field before building. `?` means "ask the user". A default is used only if the user says "your call".

| Input | Value | Default if "your call" |
|---|---|---|
| Product | Linaw | — (required) |
| URL | ? | — (required; the source of real UI, fonts and colours) |
| One-line promise | Image-based water assessment and fish habitat suitability mapping. Offline. | the site's H1, shortened |
| Audience / platform | CS 413 final project video, 1080p MP4, 7:20, narrated by the team | social feed (sound-off readable) |
| Duration (s) | 440 | 15–20 |
| Formats | 16x9 | 16x9 + 9x16 (also available: 1x1, 4x5) |
| Brand colours | bg #F4F3EE, ink #0F1E1C, ink2 #45514F, accent #00548F, card #FFFFFF | measured from the site (capture.mjs) → one accent |
| Fonts | display: Linaw Rounded · UI: Linaw Rounded | the site's own faces (capture.mjs downloads them) |
| Reference film | ? | none: rhythm from the house rules |
| Music | none | `synth` (scripts/music.py) or a supplied file path |
| Voiceover | none | none, or Fish Audio (voice id / name) |
| CTA / end card | Linaw: clarity for fishponds | "Try it at <domain>" |
| Must show | the 8 script scenes, speaker and face-cam state per sentence, the nine Lottie transitions | the 3 features the site leads with |
| Must avoid | claiming surveys upload to the cloud; claiming Linaw identifies fish from photos; lime as text or data colour | — |

## Messages, in order
1.
2.
3.

## Notes
- Palette: paper #F4F3EE, ink #0F1E1C, slate #45514F, Lagoon #00548F, brand surface #005A9C, dark ground #0A1312, lime #CBEA5B (signal only).
- Illustration water ramp #0A4A80 #1E73B5 #5FA3DA #A9CDEB, sun #F6C445. Suitability colours are data only.
- Shape lock 8/12/16/24/32/full. Shadows from the elevation table. Never glow.
- Pictures (fish, water, Lotties) are grainy; they move only at transitions and hero moments, never in lists or around data.
- Face-cams are dashed placeholders until the real clips exist.
