"""Reference implementation of the Linaw optical model `optics-wacodi-1`.

This is the executable specification for docs/SCIENCE_MODEL.md section 1.
The TypeScript implementation (#91) must reproduce its outputs on the
fixtures in test_wacodi_reference.py. It is written from the published
equations of Novoa, Wernand & van der Woerd (2015, WACODI,
doi:10.1002/lom3.10059) and the FU hue-angle table of Novoa et al.
(2013, doi:10.2971/jeos.2013.13057). No third-party code is used.

Pure Python 3, standard library only. An image is a list of rows, each row
a list of (R, G, B) tuples of 8-bit sRGB integers.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

MODEL_VERSION = "optics-wacodi-1"

# --- Constants (Novoa 2015 unless stated) ----------------------------------

# Eq. 5: linear sRGB -> CIE XYZ (D65).
M_SRGB_TO_XYZ = (
    (0.4124, 0.3576, 0.1805),
    (0.2126, 0.7152, 0.0722),
    (0.0193, 0.1192, 0.9505),
)

# Eq. 6: Bradford cone-response matrix.
BRADFORD = (
    (0.8951, 0.2664, -0.1614),
    (-0.7502, 1.7135, 0.0367),
    (0.0389, -0.0685, 1.0296),
)

D65 = (0.95047, 1.0, 1.08883)
E = (1.0, 1.0, 1.0)

# Generic illumination vectors E_ill (p. 706). Each one is used as the
# source white W_s of the single Bradford adaptation to E (p. 704: E_ill
# "served as Ws (Eqs. 6, 7)"). D65 is not applied as a separate step.
ILLUMINATION = {
    "sunny": (0.96, 1.00, 0.99),     # also used for scattered cloud (< 4/8)
    "overcast": (0.98, 1.00, 1.05),
}

# Novoa 2013 Table 6: FU = first i with alpha > T[i-1]; otherwise FU 21.
FU_HUE_LIMITS = (
    227.168, 220.977, 209.994, 190.779, 163.084, 132.999, 109.054,
    94.037, 83.346, 74.572, 67.957, 62.186, 56.435, 50.665, 45.129,
    39.769, 34.906, 30.439, 26.337, 22.741,
)

# Tile-selection rules (Novoa 2015, p. 702-703).
TILE_P5_MIN = 21.0
TILE_P95_MAX = 230.0
TILE_SPREAD_MIN = 0.8
TILE_SPREAD_MAX = 4.0
TILE_SATURATION_MIN = 0.02
WACODI_TILE_PX = 41
WACODI_FRAME_WIDTH = 4608

# Engineering parameters (ours, not from the paper). Tune on the reference
# dataset, then freeze with the model version.
MIN_TILE_PX = 16
MIN_TILE_VALID_FRACTION = 0.5
MAX_GLARE_RATIO = 0.40   # PRD F-03: reject > 0.40; exactly 0.40 passes
MAX_DARK_RATIO = 0.40


# --- Colour conversion ------------------------------------------------------

def _mv(m, v):
    return tuple(sum(m[i][j] * v[j] for j in range(3)) for i in range(3))


def _mm(a, b):
    return tuple(
        tuple(sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3))
        for i in range(3)
    )


def _inv(m):
    (a, b, c), (d, e, f), (g, h, i) = m
    det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
    return (
        ((e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det),
        ((f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det),
        ((d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det),
    )


def bradford(ws, wd):
    """Eqs. 7-8: matrix adapting XYZ from source white ws to destination wd."""
    bs = _mv(BRADFORD, ws)
    bd = _mv(BRADFORD, wd)
    scale = ((bd[0] / bs[0], 0, 0), (0, bd[1] / bs[1], 0), (0, 0, bd[2] / bs[2]))
    return _mm(_inv(BRADFORD), _mm(scale, BRADFORD))


def decode_srgb(s: int) -> float:
    """IEC 61966-2-1 linearisation of one 8-bit channel."""
    c = s / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def encode_srgb(c: float) -> float:
    """Inverse of decode_srgb, on [0, 1], before 8-bit rounding."""
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


ADAPT_TO_E = {name: bradford(w, E) for name, w in ILLUMINATION.items()}


def pixel_chromaticity(rgb, illumination: str):
    """sRGB pixel -> (x, y) chromaticity after adaptation from E_ill to E."""
    lin = tuple(decode_srgb(c) for c in rgb)
    xyz = _mv(ADAPT_TO_E[illumination], _mv(M_SRGB_TO_XYZ, lin))
    total = sum(xyz)
    if total <= 0:
        return None
    return xyz[0] / total, xyz[1] / total


def hue_angle(x: float, y: float) -> float:
    """Eq. 13: degrees in [0, 360), counter-clockwise from +x, white = (1/3, 1/3)."""
    return math.degrees(math.atan2(y - 1 / 3, x - 1 / 3)) % 360.0


def saturation(x: float, y: float) -> float:
    return math.hypot(x - 1 / 3, y - 1 / 3)


def fu_from_hue(alpha: float) -> int:
    for i, limit in enumerate(FU_HUE_LIMITS):
        if alpha > limit:
            return i + 1
    return 21


# --- Image analysis ---------------------------------------------------------

def percentile(sorted_values, p: float) -> float:
    """Linear-interpolation percentile (same as numpy's default)."""
    n = len(sorted_values)
    if n == 1:
        return sorted_values[0]
    rank = (p / 100.0) * (n - 1)
    lo = math.floor(rank)
    hi = min(lo + 1, n - 1)
    return sorted_values[lo] + (sorted_values[hi] - sorted_values[lo]) * (rank - lo)


def tile_size(image_width: int) -> int:
    return max(MIN_TILE_PX, round(WACODI_TILE_PX * image_width / WACODI_FRAME_WIDTH))


@dataclass
class Result:
    ok: bool
    reason: str | None = None          # rejection code when ok is False
    fu_index: int | None = None
    hue_angle: float | None = None
    glare_ratio: float = 0.0
    dark_ratio: float = 0.0
    tiles_total: int = 0
    tiles_passed: int = 0
    illumination: str = "sunny"
    model_version: str = MODEL_VERSION


def analyse_roi(roi, illumination: str = "sunny", image_width: int | None = None) -> Result:
    """Run the full optics-wacodi-1 pipeline on an ROI (list of rows of RGB).

    Rejection codes: "glare", "dark", "no_valid_water". (SNAP's "> 232 deg is
    not water" check is not needed: every accepted tile has P95 < 230 deg.)
    """
    if illumination not in ILLUMINATION:
        raise ValueError(f"unknown illumination {illumination!r}")
    h = len(roi)
    w = len(roi[0]) if h else 0
    if h == 0 or w == 0:
        return Result(ok=False, reason="no_valid_water", illumination=illumination)

    # Steps 1-2: clipped-pixel ratios. A pixel with a channel at 255 is
    # over-exposed (glare); a channel at 0 is under-exposed or out of gamut.
    # Either way its hue is unreliable, so it is excluded.
    n = h * w
    high = sum(1 for row in roi for p in row if max(p) == 255)
    low = sum(1 for row in roi for p in row if min(p) == 0)
    glare_ratio, dark_ratio = high / n, low / n
    base = dict(glare_ratio=glare_ratio, dark_ratio=dark_ratio, illumination=illumination)
    if glare_ratio > MAX_GLARE_RATIO:
        return Result(ok=False, reason="glare", **base)
    if dark_ratio > MAX_DARK_RATIO:
        return Result(ok=False, reason="dark", **base)

    # Step 9: tile selection.
    size = tile_size(image_width or w)
    candidates = []
    total_tiles = 0
    for ty in range(0, h - size + 1, size):
        for tx in range(0, w - size + 1, size):
            total_tiles += 1
            hues, sats = [], []
            for row in roi[ty:ty + size]:
                for p in row[tx:tx + size]:
                    if max(p) == 255 or min(p) == 0:
                        continue
                    xy = pixel_chromaticity(p, illumination)
                    if xy is None:
                        continue
                    hues.append(hue_angle(*xy))
                    sats.append(saturation(*xy))
            if len(hues) < MIN_TILE_VALID_FRACTION * size * size:
                continue
            hues.sort()
            sats.sort()
            p5, p10, p50, p90, p95 = (percentile(hues, q) for q in (5, 10, 50, 90, 95))
            spread = p90 - p10
            if not (p5 > TILE_P5_MIN and p95 < TILE_P95_MAX):
                continue
            if not (TILE_SPREAD_MIN < spread < TILE_SPREAD_MAX):
                continue
            if percentile(sats, 50) <= TILE_SATURATION_MIN:
                continue
            candidates.append(p50)

    base.update(tiles_total=total_tiles, tiles_passed=len(candidates))
    if not candidates:
        return Result(ok=False, reason="no_valid_water", **base)
    alpha = min(candidates)
    return Result(ok=True, fu_index=fu_from_hue(alpha), hue_angle=round(alpha, 2), **base)


# --- Synthetic fixtures -----------------------------------------------------

# Novoa 2013 Table 4: CIE XYZ (illuminant E) of the FU 1-21 solutions.
FU_XYZ_E = (
    (0.23721, 0.20691, 0.79546), (0.21040, 0.21137, 0.63576),
    (0.19016, 0.21722, 0.49808), (0.17832, 0.22699, 0.38190),
    (0.17715, 0.24157, 0.30178), (0.18353, 0.25932, 0.24652),
    (0.20457, 0.28951, 0.20942), (0.23290, 0.32496, 0.18064),
    (0.27374, 0.37540, 0.16397), (0.33820, 0.44347, 0.14930),
    (0.39397, 0.49637, 0.12981), (0.35345, 0.42256, 0.10231),
    (0.30720, 0.34959, 0.08124), (0.25746, 0.27786, 0.06157),
    (0.22907, 0.23520, 0.04971), (0.19695, 0.19217, 0.03847),
    (0.17039, 0.15808, 0.03000), (0.15126, 0.13398, 0.02429),
    (0.13130, 0.11077, 0.01880), (0.11808, 0.09532, 0.01566),
    (0.10452, 0.08079, 0.01255),
)


def synthetic_fu_rgb(fu: int, luminance: float, illumination: str = "sunny"):
    """8-bit sRGB a camera would record for FU solution `fu` under E_ill.

    Inverts the pipeline: XYZ(E) -> adapt E to E_ill -> scale to luminance
    Y -> linear sRGB -> encode -> round. Channels outside [0, 1] clip to 0 or
    255, as in a real photo. Returns (rgb, clipped).
    """
    xyz = _mv(bradford(E, ILLUMINATION[illumination]), FU_XYZ_E[fu - 1])
    k = luminance / xyz[1]
    lin = _mv(_inv(M_SRGB_TO_XYZ), tuple(v * k for v in xyz))
    clipped = any(c < 0 or c > 1 for c in lin)
    rgb = tuple(round(encode_srgb(min(max(c, 0.0), 1.0)) * 255) for c in lin)
    clipped = clipped or any(c in (0, 255) for c in rgb)
    return rgb, clipped


def reference_hue(fu: int) -> float:
    x, y, z = FU_XYZ_E[fu - 1]
    s = x + y + z
    return hue_angle(x / s, y / s)


def synthetic_roi(rgb, size: int = 64, jitter: int = 2, seed: int = 1):
    """A size x size ROI of one colour with deterministic +/- jitter DN noise,
    giving the small hue spread WACODI expects of real water."""
    state = seed
    rows = []
    for _ in range(size):
        row = []
        for _ in range(size):
            px = []
            for c in rgb:
                state = (1103515245 * state + 12345) % (2 ** 31)
                px.append(min(255, max(0, c + (state % (2 * jitter + 1)) - jitter)))
            row.append(tuple(px))
        rows.append(row)
    return rows
