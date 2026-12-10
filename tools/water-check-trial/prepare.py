"""Step 1. Make upright sRGB copies for the labelers and run today's colour rules.

    python prepare.py

Writes work/prepared/*.jpg (the whole photo and the framing square) and
work/current_rules.csv. Needs Pillow. The colour rules read the original
pixels through docs/science/wacodi_reference.py, never the re-saved copies.
"""

import csv
import functools
import io
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor

from PIL import Image, ImageCms, ImageOps

from trial import PREPARED, ROOT, WORK, find_photos

sys.path.insert(0, str(ROOT.parents[1] / "docs" / "science"))
import wacodi_reference as wacodi  # noqa: E402

# The app's 290 pt square on a ~900 pt tall phone showing a 4:3 photo with
# "cover" covers about 43% of the photo's short side. It is taken as centred.
SQUARE_SHARE = 0.43
LABEL_PX = 1024

# Same maths, without repeating it for each identical pixel.
wacodi.pixel_chromaticity = functools.lru_cache(maxsize=None)(wacodi.pixel_chromaticity)


def load_srgb(path):
    with Image.open(path) as image:
        profile = image.info.get("icc_profile")
        upright = ImageOps.exif_transpose(image).convert("RGB")
    if profile:
        source = ImageCms.ImageCmsProfile(io.BytesIO(profile))
        upright = ImageCms.profileToProfile(upright, source, ImageCms.createProfile("sRGB"))
    return upright


def framing_square(image):
    side = round(min(image.size) * SQUARE_SHARE)
    left, top = (image.width - side) // 2, (image.height - side) // 2
    return image.crop((left, top, left + side, top + side))


def save_for_labeler(image, name):
    copy = image.copy()
    copy.thumbnail((LABEL_PX, LABEL_PX))
    copy.save(PREPARED / name, quality=95)


def process(item):
    photo, path = item
    image = load_srgb(path)
    square = framing_square(image)
    save_for_labeler(image, f"{photo}__full.jpg")
    save_for_labeler(square, f"{photo}__square.jpg")
    data = square.tobytes()
    width, height = square.size
    pixels = list(zip(data[0::3], data[1::3], data[2::3]))
    roi = [pixels[y * width:(y + 1) * width] for y in range(height)]
    result = wacodi.analyse_roi(roi, "sunny", image.width)
    wacodi.pixel_chromaticity.cache_clear()
    total = result.tiles_total or 0
    return {
        "photo": photo,
        "accepted": int(result.ok),
        "reason": result.reason or "",
        "fu": result.fu_index or "",
        "tile_share": round(result.tiles_passed / total, 4) if total else 0,
    }


def main():
    photos = find_photos()
    if PREPARED.exists():
        shutil.rmtree(PREPARED)
    PREPARED.mkdir(parents=True)
    # Label results from an earlier photo set must not be scored against this one.
    for platform in ("android", "ios"):
        old = WORK / f"{platform}.csv"
        if old.exists():
            old.replace(WORK / f"{platform}.old.csv")
            print(f"Moved an earlier {old.name} to {platform}.old.csv. Run that labeler again.")
    with ProcessPoolExecutor() as pool:
        rows = list(pool.map(process, photos.items()))
    with (WORK / "current_rules.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    print(f"{len(rows)} photos prepared; current rules accept {sum(r['accepted'] for r in rows)}.")


if __name__ == "__main__":
    main()
