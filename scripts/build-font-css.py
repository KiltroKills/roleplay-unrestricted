"""Writes src/styles/fonts.css and src/styles/font-previews.css.

fonts.css declares every file in src/assets/fonts; browsers fetch one only when
it is used. font-previews.css holds, for each font, a cut with just the letters
of its own name, so the font picker shows all of them without fetching any.

Run: uv run --with 'fonttools[woff]' scripts/build-font-css.py
"""

import base64
import io
import re
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
FILES = ROOT / "src/assets/fonts"
FONTS = re.findall(
    r"\{ id: '([^']+)', label: '([^']+)', group", (ROOT / "src/data/fonts.ts").read_text()
)
ON_DEVICE = {"sf-pro", "verdana"}
# Declared in tokens.css, where the logo uses it.
ELSEWHERE = {"onest": ROOT / "src/assets/onest.woff2"}
# x-height of the app's own font, as a part of the font size.
X_HEIGHT = 0.526
# The longest name in the picker: its preview stays small enough for one line.
PREVIEW_ADJUST = {"cormorant-garamond": " size-adjust: 106%;"}


def size_adjust(font: TTFont) -> str:
    """Brings fonts that run very small or large about halfway to the app's size."""
    # Measured on the letter: the height some of these files state is wrong.
    pen = BoundsPen(font.getGlyphSet())
    font.getGlyphSet()[font.getBestCmap()[ord("x")]].draw(pen)
    ratio = X_HEIGHT / (pen.bounds[3] / font["head"].unitsPerEm)
    if 0.86 < ratio < 1.14:
        return ""
    return f" size-adjust: {round(100 * min(1.25, max(0.86, 1 + (ratio - 1) * 0.55)))}%;"


faces, previews = [], []
for font_id, label in FONTS:
    if font_id in ON_DEVICE:
        continue
    files = [ELSEWHERE[font_id]] if font_id in ELSEWHERE else sorted(
        p for p in FILES.glob(f"{font_id}-*.woff2")
        if re.fullmatch(rf"{re.escape(font_id)}-(latin|\d+(_\d+)?)", p.stem)
    )
    assert files, f"no file for {label}"
    adjust = size_adjust(TTFont(files[0]))

    if font_id not in ELSEWHERE:
        for path in files:
            weight = path.stem.rsplit("-", 1)[1].replace("_", " ")
            if weight == "latin":
                weight = "400 700" if "fvar" in TTFont(path) else "400"
            faces.append(
                f'@font-face {{ font-family: "{label}"; font-weight: {weight}; font-display: swap;{adjust}'
                f' src: url("../assets/fonts/{path.name}") format("woff2"); }}'
            )

    font = TTFont(files[0])
    if "fvar" in font:
        limits = {a.axisTag: (400 if a.axisTag == "wght" else a.defaultValue) for a in font["fvar"].axes}
        font = instantiateVariableFont(font, limits)
    options = Options()
    options.flavor = "woff2"
    options.hinting = False
    options.layout_features = ["kern", "liga", "calt"]
    subsetter = Subsetter(options)
    subsetter.populate(text=label)
    subsetter.subset(font)
    font.flavor = "woff2"
    out = io.BytesIO()
    font.save(out)
    data = base64.b64encode(out.getvalue()).decode()
    previews.append(
        f'@font-face {{ font-family: "{label} Preview";{PREVIEW_ADJUST.get(font_id, adjust)}'
        f' src: url("data:font/woff2;base64,{data}") format("woff2"); }}'
    )
    print(f"{label:22} {len(out.getvalue()):6} bytes {adjust}")

NOTE = "/* Written by scripts/build-font-css.py. */\n"
(ROOT / "src/styles/fonts.css").write_text(NOTE + "\n".join(faces) + "\n")
(ROOT / "src/styles/font-previews.css").write_text(NOTE + "\n".join(previews) + "\n")
print(len(faces), "faces,", len(previews), "previews,", sum(map(len, previews)) // 1024, "KB")
