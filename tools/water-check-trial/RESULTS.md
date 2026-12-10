# Trial results, December 11, 2026

**ML Kit narrowly missed the limits, so it is not approved for Linaw on this evidence.** Apple Vision has not been run.

## Held-out photos (71), scored once

| Check | Water photos with a false warning (max 5%) | Accepted objects caught (min 70%) | Accepted lookalikes caught | Result |
| --- | --- | --- | --- | --- |
| ML Kit 17.0.9 | 2 of 28 (7%) | 19 of 26 (73%) | 1 of 10 | Outside the limits |
| Tile share, no ML | 8 of 28 (29%) | 11 of 26 (42%) | 4 of 10 | Outside the limits |
| Apple Vision | Not run | Not run | Not run | Needs a Mac |

"Accepted" means that today's colour rules (`optics-wacodi-1`) give the photo an FU reading.

- With 28 water photos, the 5% limit allows one false warning. ML Kit gave two: "Chair" (0.79) on a river with a moored boat, and "Wall" (0.86) on smooth brown water.
- ML Kit missed seven objects: five photos of wood or cardboard, one wood-chip board and one laptop covered in stickers.
- ML Kit does not solve grass, soil, walls or duckweed.

## Today's colour rules, all 141 photos

| Group | Accepted as water |
| --- | --- |
| Water | 45 of 56 (80%) |
| Objects | 51 of 59 (86%) |
| Lookalikes | 20 of 26 (77%) |

On these photos the colour rules do not separate water from other things. One accepted tile is enough to accept a photo.

## How it was done

- 141 freely licensed photos from Wikimedia Commons, listed with authors and licences in `sources.csv`. They were chosen by eye before any check ran. 31 of the 56 water photos are crops that put open water in the middle.
- The labels and limits in `rules.json` were chosen on 70 photos, then fixed. On those 70, ML Kit gave no false warnings on 28 water photos and caught 22 of 25 accepted objects.
- ML Kit ran on an Android emulator. The median time was 21 ms per image and the first image took 1.6 s. Phone times were not measured.

## Limits of this evidence

- These are not Linaw photos. Wikimedia's 1920 px copies are resized and compressed again, which removes noise that the colour rules depend on. Treat the colour-rule and tile-share figures as indicative.
- The sample is small. 2 of 28 is compatible with a true false-warning rate from about 1% to 24% (95% interval).
- The held-out half is now used. New rules need new photos.
