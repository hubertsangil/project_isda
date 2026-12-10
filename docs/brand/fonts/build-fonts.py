"""Build Linaw Rounded, the app's typeface, for iOS and Android.

Linaw Rounded is Google Sans Flex (SIL OFL 1.1, see OFL.txt) with its ROND axis
at 100, cut into the weights the type ramp uses. It is renamed because it is a
modified version and "Google Sans" is a trademark.

    pip install fonttools
    python docs/brand/fonts/build-fonts.py <GoogleSansFlex[ROND,opsz,slnt,wdth,wght].ttf>

Source: https://github.com/google/fonts/tree/main/ofl/googlesansflex
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ISDA = Path(__file__).resolve().parents[3] / "ISDA"
IOS = ISDA / "ios" / "ISDA" / "Fonts"
ANDROID = ISDA / "android" / "app" / "src" / "main" / "res" / "font"

FAMILY = "Linaw Rounded"
POSTSCRIPT = "LinawRounded"
# (style, weight, slant). Scientific names, the only italics, are always 400.
CUTS = [
    ("Regular", 400, 0),
    ("Italic", 400, -10),
    ("Medium", 500, 0),
    ("SemiBold", 600, 0),
    ("Bold", 700, 0),
]
# Latin with extensions and accents, punctuation, currency, arrows, maths.
# Anything else falls back to the phone's own font.
UNICODES = [*range(0x20, 0x370), *range(0x1E00, 0x1F00), *range(0x2000, 0x2300), 0x3C0]


def build(source, style, weight, slant):
    font = instantiateVariableFont(
        TTFont(source), {"ROND": 100, "opsz": 18, "wdth": 100, "wght": weight, "slnt": slant}
    )
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.notdef_outline = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=UNICODES)
    subsetter.subset(font)

    # iOS picks a cut by family name and weight, so all five share name 16.
    basic = style in ("Regular", "Italic", "Bold")
    name = font["name"]
    for name_id in (1, 2, 3, 4, 6, 7, 16, 17, 21, 22, 25):
        name.removeNames(nameID=name_id)
    names = {
        1: FAMILY if basic else f"{FAMILY} {style}",
        2: style if basic else "Regular",
        3: f"{POSTSCRIPT}-{style}",
        4: f"{FAMILY} {style}",
        6: f"{POSTSCRIPT}-{style}",
        16: FAMILY,
        17: style,
    }
    for name_id, value in names.items():
        name.setName(value, name_id, 3, 1, 0x409)
    if "STAT" in font:
        del font["STAT"]

    italic, bold = slant != 0, weight == 700
    os2 = font["OS/2"]
    os2.usWeightClass = weight
    os2.fsSelection = (os2.fsSelection & ~0b1100001) | (
        (1 if italic else 0) | (1 << 5 if bold else 0) | (0 if italic or bold else 1 << 6)
    )
    font["head"].macStyle = (1 if bold else 0) | (2 if italic else 0)
    font["post"].italicAngle = slant

    font.save(IOS / f"{POSTSCRIPT}-{style}.ttf")
    font.save(ANDROID / f"linaw_rounded_{style.lower()}.ttf")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    IOS.mkdir(parents=True, exist_ok=True)
    ANDROID.mkdir(parents=True, exist_ok=True)
    for cut in CUTS:
        build(sys.argv[1], *cut)
