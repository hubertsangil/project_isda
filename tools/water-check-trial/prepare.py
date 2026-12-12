"""Step 1. Make upright sRGB copies for the labelers and run today's colour rules.

    python prepare.py

Writes work/prepared/*.jpg (the whole photo and the framing square),
work/current_rules.csv and work/manifest.csv, the SHA-256 of every original and
prepared image. Photos listed in sources.csv must match its SHA-256. Needs Pillow. The colour rules read the original
pixels through docs/science/wacodi_reference.py, never the re-saved copies.
"""

import csv
import functools
import hashlib
import io
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor

from PIL import Image, ImageCms, ImageOps

from trial import MANIFEST, PREPARED, ROOT, WORK, find_photos, read_csv, sha256_of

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
    """Saves the labeler's copy and returns its SHA-256."""
    copy = image.copy()
    copy.thumbnail((LABEL_PX, LABEL_PX))
    buffer = io.BytesIO()
    copy.save(buffer, "JPEG", quality=95)
    (PREPARED / name).write_bytes(buffer.getvalue())
    return hashlib.sha256(buffer.getvalue()).hexdigest()


def process(item):
    photo, path = item
    hashes = {"photo": photo, "original_sha256": sha256_of(path)}
    image = load_srgb(path)
    square = framing_square(image)
    hashes["full_sha256"] = save_for_labeler(image, f"{photo}__full.jpg")
    hashes["square_sha256"] = save_for_labeler(square, f"{photo}__square.jpg")
    data = square.tobytes()
    width, height = square.size
    pixels = list(zip(data[0::3], data[1::3], data[2::3]))
    roi = [pixels[y * width:(y + 1) * width] for y in range(height)]
    result = wacodi.analyse_roi(roi, "sunny", image.width)
    wacodi.pixel_chromaticity.cache_clear()
    total = result.tiles_total or 0
    return hashes, {
        "photo": photo,
        "accepted": int(result.ok),
        "reason": result.reason or "",
        "fu": result.fu_index or "",
        "tile_share": round(result.tiles_passed / total, 4) if total else 0,
    }


def write_csv(path, rows):
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def check_sources(photos):
    """A photo listed in sources.csv must be the very file the trial used."""
    listed = {row["photo"]: row["sha256"] for row in read_csv(ROOT / "sources.csv")}
    differ = []
    for path in photos.values():
        name = f"{path.parent.name}/{path.name}"
        if name in listed and listed[name] != sha256_of(path):
            differ.append(name)
    if differ:
        raise SystemExit("These photos have the name of a trial photo but different bytes. "
                         "Rename them, or get the trial's copies:\n  " + "\n  ".join(differ))


def main():
    photos = find_photos()
    check_sources(photos)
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
        manifest, rows = zip(*pool.map(process, photos.items()))
    write_csv(WORK / "current_rules.csv", rows)
    write_csv(MANIFEST, manifest)
    print(f"{len(rows)} photos prepared; current rules accept {sum(r['accepted'] for r in rows)}.")


if __name__ == "__main__":
    main()
