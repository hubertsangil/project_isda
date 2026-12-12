"""Shared paths and photo grouping for the water-check trial."""

import csv
import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PHOTOS = ROOT / "photos"
WORK = ROOT / "work"
PREPARED = WORK / "prepared"
MANIFEST = WORK / "manifest.csv"
RESULTS = ROOT / "results"
CATEGORIES = ("water", "objects", "lookalikes")
EXTENSIONS = {".jpg", ".jpeg", ".png"}


def sha256_of(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def photo_id(path: Path) -> str:
    return f"{path.parent.name}__{path.stem}"


def category_of(photo: str) -> str:
    return photo.split("__", 1)[0]


def scene_of(photo: str) -> str:
    """pond1_a and pond1_b are the same scene. A name with no "_" is its own scene."""
    return photo.split("__", 1)[1].split("_", 1)[0]


def find_photos():
    found = {}
    for category in CATEGORIES:
        for path in sorted((PHOTOS / category).iterdir()):
            if path.name.startswith("."):
                continue
            if path.suffix.lower() not in EXTENSIONS:
                raise SystemExit(f"Not a JPEG or PNG: {path}. Export the original as JPEG first.")
            key = photo_id(path)
            if key in found:
                raise SystemExit(f"Two photos share the name {path.stem} in {category}. Rename one.")
            found[key] = path
    if not found:
        raise SystemExit(f"No photos in {PHOTOS}")
    return found


def split(photos):
    """{photo: "tune" | "test"}: half of each category, never splitting a scene.

    Depends only on the file names, so nobody can pick the halves.
    """
    sides = {}
    for category in CATEGORIES:
        scenes = {}
        for photo in photos:
            if category_of(photo) == category:
                scenes.setdefault(scene_of(photo), []).append(photo)
        counts = {"tune": 0, "test": 0}
        for scene in sorted(scenes, key=lambda s: hashlib.sha256(f"{category}/{s}".encode()).hexdigest()):
            side = "tune" if counts["tune"] < counts["test"] else "test"
            counts[side] += len(scenes[scene])
            sides.update({photo: side for photo in scenes[scene]})
    return sides


def read_csv(path: Path):
    with path.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))
