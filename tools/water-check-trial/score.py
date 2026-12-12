"""Step 3. Choose labels on one half of the photos, then score the other half.

    python score.py tune      # label tables from the tuning half; edit rules.json
    python score.py report    # the held-out half; run it once, after rules.json is final

Reads work/current_rules.csv, work/manifest.csv and whichever of work/android.csv
and work/ios.csv exist. It stops unless every photo still has the SHA-256 that
prepare.py recorded and every labeler read exactly the images prepare.py made.
The report and the files it scored are saved in results/, to commit. The limits
are the ones in the approved plan, plus a proposed one for lookalikes.
"""

import contextlib
import datetime
import io
import json
import shutil
import sys
from collections import defaultdict

from trial import (CATEGORIES, MANIFEST, RESULTS, ROOT, WORK, category_of, find_photos,
                   read_csv, sha256_of, split)

MAX_FALSE_WARNINGS = 0.05      # 1 in 20 water photos
MIN_CAUGHT = 0.70              # of the objects today's colour rules accept
MIN_LOOKALIKES_CAUGHT = 0.50   # of the lookalikes they accept. Proposed: the team must agree it.
MIN_WATER, MIN_OBJECTS, MIN_LOOKALIKES = 20, 10, 10   # fewer held-out photos than this decide nothing
VIEWS = ("full", "square")
SHOW_FROM = 0.5   # the tuning table leaves out weaker guesses


def load_manifest(photos):
    """{photo: hashes}, once every photo is shown to be the one prepare.py read."""
    if not MANIFEST.exists():
        raise SystemExit("work/manifest.csv is missing. Run prepare.py and the labelers again.")
    manifest = {row["photo"]: row for row in read_csv(MANIFEST)}
    if set(manifest) != set(photos):
        raise SystemExit("The photos changed. Run prepare.py and the labelers again.")
    changed = [path.relative_to(ROOT).as_posix() for photo, path in photos.items()
               if sha256_of(path) != manifest[photo]["original_sha256"]]
    if changed:
        raise SystemExit("These photos changed after prepare.py ran. Run prepare.py and the "
                         "labelers again:\n  " + "\n  ".join(changed))
    return manifest


def load_labels(platform, photos, manifest):
    """{photo: {view: [(label, confidence, precise)]}}, or None if it hasn't been run."""
    path = WORK / f"{platform}.csv"
    if not path.exists():
        return None
    rows = read_csv(path)
    if rows and "sha256" not in rows[0]:
        raise SystemExit(f"{path.name} doesn't say which images it read. Run that labeler again.")
    seen = defaultdict(dict)
    read = {}
    for row in rows:
        photo, view = row["file"].removesuffix(".jpg").rsplit("__", 1)
        found = seen[photo].setdefault(view, [])
        read.setdefault(row["file"], set()).add(row["sha256"])
        if row["label"]:
            found.append((row["label"], float(row["confidence"]), row["precise"] == "1"))
    expected = {(p, v) for p in photos for v in VIEWS}
    actual = {(p, v) for p, views in seen.items() for v in views}
    if expected != actual:
        raise SystemExit(f"{path.name} doesn't match the photos. Run prepare.py and the labeler again.")
    differ = sorted(f"{p}__{v}.jpg" for p, v in expected
                    if read[f"{p}__{v}.jpg"] != {manifest[p][f"{v}_sha256"]})
    if differ:
        raise SystemExit(f"{path.name} labelled other images than prepare.py made. Run prepare.py "
                         "and the labeler again:\n  " + "\n  ".join(differ))
    return seen


def label_warns(rule, views):
    return any(
        label in rule["labels"] and confidence >= rule["labels"][label]
        and (precise or not rule["apple_filter"])
        for view in rule["views"] for label, confidence, precise in views[view]
    )


def percent(part, whole):
    return f"{part}/{whole} ({part / whole:.0%})" if whole else "0/0"


def tune(photos, current, labels, rules):
    print(f"Tuning half: {len(photos)} photos\n\nTile share of accepted photos:")
    for category in CATEGORIES:
        shares = sorted(current[p]["share"] for p in photos
                        if category_of(p) == category and current[p]["accepted"])
        print(f"  {category:11}", " ".join(f"{s:.2f}" for s in shares) or "none accepted")
    for platform, seen in labels.items():
        apple = rules[platform]["apple_filter"]
        shown = "that pass Apple's precision filter" if apple else f"with confidence from {SHOW_FROM}"
        print(f"\n{platform}: labels {shown}. Photos per label (highest confidence)")
        best = defaultdict(lambda: defaultdict(dict))
        for photo in photos:
            for views in seen[photo].values():
                for label, confidence, precise in views:
                    if not (precise if apple else confidence >= SHOW_FROM):
                        continue
                    group = best[label][category_of(photo)]
                    group[photo] = max(confidence, group.get(photo, 0))
        print(f"  {'label':26}" + "".join(f"{c:>14}" for c in CATEGORIES))
        order = sorted(best, key=lambda l: (-len(best[l]["objects"]), len(best[l]["water"]), l))
        for label in order:
            cells = (best[label][c] for c in CATEGORIES)
            print(f"  {label:26}" + "".join(
                f"{f'{len(c)} ({max(c.values()):.2f})' if c else '-':>14}" for c in cells))


def report(photos, current, labels, rules):
    water = [p for p in photos if category_of(p) == "water"]
    accepted = {c: [p for p in photos if category_of(p) == c and current[p]["accepted"]]
                for c in CATEGORIES}
    print(f"Held-out half: {len(photos)} photos, each checked against work/manifest.csv\n\n"
          "Accepted by today's colour rules:")
    for c in CATEGORIES:
        print(f"  {c:11} {percent(len(accepted[c]), sum(category_of(p) == c for p in photos))}")

    checks = {"tile share (no ML)": lambda p: current[p]["accepted"]
              and current[p]["share"] < rules["tile_share_below"]}
    for platform, seen in labels.items():
        if not rules[platform]["labels"]:
            print(f"\n{platform}: no labels in rules.json yet, so it isn't scored.")
            continue
        checks[platform] = lambda p, r=rules[platform], s=seen: label_warns(r, s[p])

    enough = (len(water) >= MIN_WATER and len(accepted["objects"]) >= MIN_OBJECTS
              and len(accepted["lookalikes"]) >= MIN_LOOKALIKES)
    for name, warns in checks.items():
        false = [p for p in water if warns(p)]
        caught = [p for p in accepted["objects"] if warns(p)]
        lookalikes = [p for p in accepted["lookalikes"] if warns(p)]
        print(f"\n{name}")
        for what, part, whole in (
                (f"water photos warned (max {MAX_FALSE_WARNINGS:.0%})", false, water),
                (f"accepted objects caught (min {MIN_CAUGHT:.0%})", caught, accepted["objects"]),
                (f"accepted lookalikes caught (min {MIN_LOOKALIKES_CAUGHT:.0%})", lookalikes,
                 accepted["lookalikes"])):
            print(f"  {what:38} {percent(len(part), len(whole))}")
        for photo in false:
            print(f"    false warning: {photo}")
        if not enough:
            print("  NOT ENOUGH PHOTOS to decide")
        elif (len(false) <= MAX_FALSE_WARNINGS * len(water)
              and len(caught) >= MIN_CAUGHT * len(accepted["objects"])
              and len(lookalikes) >= MIN_LOOKALIKES_CAUGHT * len(accepted["lookalikes"])):
            print("  WITHIN THE LIMITS")
        else:
            print("  OUTSIDE THE LIMITS")
    if not enough:
        print(f"\nDeciding needs {MIN_WATER} held-out water photos, and {MIN_OBJECTS} held-out objects "
              f"and {MIN_LOOKALIKES} held-out lookalikes that today's rules accept.")
    print("\nA labeler must also clearly beat the tile share check. The team decides that.")


def already_scored():
    """The results/ folder that already scored exactly these images, if any."""
    manifest = read_csv(MANIFEST)
    for earlier in sorted(RESULTS.glob("*/manifest.csv")):
        if read_csv(earlier) == manifest:
            return earlier.parent
    return None


def save_results(text, platforms):
    RESULTS.mkdir(exist_ok=True)
    today = datetime.date.today().isoformat()
    folder = RESULTS / today
    number = 2
    while folder.exists():
        folder, number = RESULTS / f"{today}-{number}", number + 1
    folder.mkdir()
    for name in ("current_rules.csv", "manifest.csv", *(f"{p}.csv" for p in platforms)):
        shutil.copyfile(WORK / name, folder / name)
    shutil.copyfile(ROOT / "rules.json", folder / "rules.json")
    (folder / "report.txt").write_text(text, encoding="utf-8")
    print(f"\nSaved the report and the files it scored in {folder.relative_to(ROOT).as_posix()}/. Commit that folder.")


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in ("tune", "report"):
        raise SystemExit(__doc__)
    photos = find_photos()
    manifest = load_manifest(photos)
    current = {r["photo"]: {"accepted": r["accepted"] == "1", "share": float(r["tile_share"])}
               for r in read_csv(WORK / "current_rules.csv")}
    if set(current) != set(photos):
        raise SystemExit("The photos changed. Run prepare.py and the labelers again.")
    labels = {}
    for platform in ("android", "ios"):
        seen = load_labels(platform, photos, manifest)
        if seen is None:
            print(f"work/{platform}.csv is missing: {platform} is not scored.")
        else:
            labels[platform] = seen
    sides = split(photos)
    rules = json.loads((ROOT / "rules.json").read_text(encoding="utf-8"))
    if sys.argv[1] == "tune":
        tune([p for p in photos if sides[p] == "tune"], current, labels, rules)
        return
    earlier = already_scored()
    if earlier:
        raise SystemExit(f"These photos were already scored, in {earlier.relative_to(ROOT).as_posix()}. "
                         "Scoring them again after changing the rules proves nothing: use new photos.")
    output = io.StringIO()
    with contextlib.redirect_stdout(output):
        report([p for p in photos if sides[p] == "test"], current, labels, rules)
    print(output.getvalue(), end="")
    save_results(output.getvalue(), labels)


if __name__ == "__main__":
    main()
