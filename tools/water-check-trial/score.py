"""Step 3. Choose labels on one half of the photos, then score the other half.

    python score.py tune      # label tables from the tuning half; edit rules.json
    python score.py report    # the held-out half; run it once, after rules.json is final

Reads work/current_rules.csv and whichever of work/android.csv and
work/ios.csv exist. The limits are the ones in the approved plan.
"""

import json
import sys
from collections import defaultdict

from trial import CATEGORIES, ROOT, WORK, category_of, find_photos, read_csv, split

MAX_FALSE_WARNINGS = 0.05   # 1 in 20 water photos
MIN_CAUGHT = 0.70           # of the objects today's colour rules accept
MIN_WATER, MIN_OBJECTS = 20, 10   # fewer held-out photos than this decide nothing
VIEWS = ("full", "square")
SHOW_FROM = 0.5   # the tuning table leaves out weaker guesses


def load_labels(platform, photos):
    """{photo: {view: [(label, confidence, precise)]}}, or None if it hasn't been run."""
    path = WORK / f"{platform}.csv"
    if not path.exists():
        return None
    seen = defaultdict(dict)
    for row in read_csv(path):
        photo, view = row["file"].removesuffix(".jpg").rsplit("__", 1)
        found = seen[photo].setdefault(view, [])
        if row["label"]:
            found.append((row["label"], float(row["confidence"]), row["precise"] == "1"))
    expected = {(p, v) for p in photos for v in VIEWS}
    actual = {(p, v) for p, views in seen.items() for v in views}
    if expected != actual:
        raise SystemExit(f"{path.name} doesn't match the photos. Run prepare.py and the labeler again.")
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
    print(f"Held-out half: {len(photos)} photos\n\nAccepted by today's colour rules:")
    for c in CATEGORIES:
        print(f"  {c:11} {percent(len(accepted[c]), sum(category_of(p) == c for p in photos))}")

    checks = {"tile share (no ML)": lambda p: current[p]["accepted"]
              and current[p]["share"] < rules["tile_share_below"]}
    for platform, seen in labels.items():
        if not rules[platform]["labels"]:
            print(f"\n{platform}: no labels in rules.json yet, so it isn't scored.")
            continue
        checks[platform] = lambda p, r=rules[platform], s=seen: label_warns(r, s[p])

    enough = len(water) >= MIN_WATER and len(accepted["objects"]) >= MIN_OBJECTS
    for name, warns in checks.items():
        false = [p for p in water if warns(p)]
        caught = [p for p in accepted["objects"] if warns(p)]
        lookalikes = [p for p in accepted["lookalikes"] if warns(p)]
        print(f"\n{name}")
        print(f"  water photos warned (max {MAX_FALSE_WARNINGS:.0%})      {percent(len(false), len(water))}")
        print(f"  accepted objects caught (min {MIN_CAUGHT:.0%})  {percent(len(caught), len(accepted['objects']))}")
        print(f"  accepted lookalikes caught          {percent(len(lookalikes), len(accepted['lookalikes']))}")
        for photo in false:
            print(f"    false warning: {photo}")
        if not enough:
            print("  NOT ENOUGH PHOTOS to decide")
        elif len(false) <= MAX_FALSE_WARNINGS * len(water) and len(caught) >= MIN_CAUGHT * len(accepted["objects"]):
            print("  WITHIN THE LIMITS")
        else:
            print("  OUTSIDE THE LIMITS")
    if not enough:
        print(f"\nDeciding needs {MIN_WATER} held-out water photos and {MIN_OBJECTS} held-out objects "
              "that today's rules accept.")
    print("\nA labeler must also clearly beat the tile share check. The team decides that.")


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in ("tune", "report"):
        raise SystemExit(__doc__)
    photos = find_photos()
    current = {r["photo"]: {"accepted": r["accepted"] == "1", "share": float(r["tile_share"])}
               for r in read_csv(WORK / "current_rules.csv")}
    if set(current) != set(photos):
        raise SystemExit("The photos changed. Run prepare.py and the labelers again.")
    labels = {}
    for platform in ("android", "ios"):
        seen = load_labels(platform, photos)
        if seen is None:
            print(f"work/{platform}.csv is missing: {platform} is not scored.")
        else:
            labels[platform] = seen
    sides = split(photos)
    rules = json.loads((ROOT / "rules.json").read_text(encoding="utf-8"))
    if sys.argv[1] == "tune":
        tune([p for p in photos if sides[p] == "tune"], current, labels, rules)
    else:
        report([p for p in photos if sides[p] == "test"], current, labels, rules)


if __name__ == "__main__":
    main()
