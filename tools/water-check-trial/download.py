"""Rebuild the trial photos listed in sources.csv from Wikimedia Commons.

    python download.py

Uses Wikimedia's standard 1920 px copies, one every few seconds, and stops if
the server keeps refusing. Photos that already exist are skipped. Needs Pillow.
"""

import io
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request

from PIL import Image, ImageOps

from trial import PHOTOS, ROOT, read_csv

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


def standard_copy_url(page):
    title = urllib.parse.unquote(page.rsplit("/wiki/", 1)[1])
    query = urllib.parse.urlencode({
        "action": "query", "titles": title, "prop": "imageinfo", "iiprop": "url",
        "iiurlwidth": WIDTH, "format": "json", "formatversion": 2,
    })
    reply = json.loads(get(f"https://commons.wikimedia.org/w/api.php?{query}"))
    return reply["query"]["pages"][0]["imageinfo"][0]["thumburl"]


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
    for number, row in enumerate(sources, 1):
        target = PHOTOS / row["photo"]
        if target.exists():
            continue
        data = get(standard_copy_url(row["source"]))
        if row["crop"]:
            image, profile = aim(data, row["crop"])
            image.save(target, icc_profile=profile, compress_level=1)
        else:
            target.write_bytes(data)
        print(f"{number}/{len(sources)} {row['photo']}")


if __name__ == "__main__":
    main()
