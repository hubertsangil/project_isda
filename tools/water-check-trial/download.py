"""Rebuild the trial photos listed in sources.csv from Wikimedia Commons.

    python download.py

Uses Wikimedia's standard 1920 px copies, one every few seconds, and stops if
the server keeps refusing. Photos that already exist aren't downloaded again,
but every photo is checked against the SHA-256 in sources.csv. Needs Pillow.
"""

import io
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request

from PIL import Image, ImageOps

from trial import PHOTOS, ROOT, read_csv, sha256_of

HEADERS = {"User-Agent": "water-photo-trial/1.0 (one-off research script)"}
WIDTH = 1920
PAUSE_S = 3
MAX_REFUSALS = 4


def get(url):
    for attempt in range(MAX_REFUSALS):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=180) as response:
                data = response.read()
            time.sleep(PAUSE_S)
            return data
        except urllib.error.HTTPError as error:
            if error.code not in (429, 503):
                raise
            retry = error.headers.get("Retry-After", "")
            wait = max(30, int(retry) if retry.isdigit() else 60)
            print(f"Server busy ({error.code}); waiting {wait} s")
            time.sleep(wait)
    raise SystemExit("The server keeps refusing. Try again later.")


def commons_file(page):
    """(url of the 1920 px copy, SHA-1 of the uploaded original) for the file's latest upload."""
    title = urllib.parse.unquote(page.rsplit("/wiki/", 1)[1])
    query = urllib.parse.urlencode({
        "action": "query", "titles": title, "prop": "imageinfo", "iiprop": "url|sha1",
        "iiurlwidth": WIDTH, "format": "json", "formatversion": 2,
    })
    reply = json.loads(get(f"https://commons.wikimedia.org/w/api.php?{query}"))
    info = reply["query"]["pages"][0]["imageinfo"][0]
    return info["thumburl"], info["sha1"]


def aim(data, crop):
    """Cut the window that puts open water in the middle, as someone aiming the phone would."""
    x, y, size = (float(n) for n in re.findall(r"\d*\.\d+|\d+", crop))
    with Image.open(io.BytesIO(data)) as image:
        profile = image.info.get("icc_profile")
        upright = ImageOps.exif_transpose(image).convert("RGB")
    width, height = upright.width * size, upright.height * size
    left = min(max(0, upright.width * x - width / 2), upright.width - width)
    top = min(max(0, upright.height * y - height / 2), upright.height - height)
    return upright.crop(tuple(map(round, (left, top, left + width, top + height)))), profile


def main():
    sources = read_csv(ROOT / "sources.csv")
    differ = []
    for number, row in enumerate(sources, 1):
        target = PHOTOS / row["photo"]
        if not target.exists():
            url, sha1 = commons_file(row["source"])
            if sha1 != row["commons_sha1"]:
                raise SystemExit(f"{row['photo']}: someone uploaded a new version on Commons since the "
                                 "trial, so it is a different photo. Ask for the trial's copy instead.")
            data = get(url)
            if row["crop"]:
                image, profile = aim(data, row["crop"])
                image.save(target, icc_profile=profile, compress_level=1)
            else:
                target.write_bytes(data)
            print(f"{number}/{len(sources)} {row['photo']}")
        if sha256_of(target) != row["sha256"]:
            differ.append(row["photo"])
    if differ:
        raise SystemExit(
            f"{len(differ)} of the photos aren't byte for byte the ones the trial used, so prepare.py will "
            "refuse them. Commons may have remade its 1920 px copies, or Pillow saved a crop "
            "differently. Ask for the trial's copies instead:\n  " + "\n  ".join(differ))
    print(f"All {len(sources)} photos match the trial's.")


if __name__ == "__main__":
    main()
