"""Check the font draws every glyph exactly like its source bitmap, at 11px and 33px.

    python3 scripts/check-font.py font/glyphs.json font/pixelmath.ttf
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

data = json.load(open(sys.argv[1]))
bad = []
for size in (11, 33):
    k = size // 11
    font = ImageFont.truetype(sys.argv[2], size)
    for g in data["glyphs"]:
        rows, top = g["rows"], g["top"]
        im = Image.new("1", ((len(rows[0]) + 4) * k, 20 * k), 0)
        draw = ImageDraw.Draw(im)
        draw.fontmode = "1"
        draw.text((2 * k, 12 * k), g["ch"], font=font, fill=1, anchor="ls")
        for i, r in enumerate(rows):
            for j, c in enumerate(r):
                lit = im.getpixel(((2 + j) * k + k // 2, (11 - top + i) * k + k // 2))
                if (c == "#") != bool(lit):
                    bad.append(f"{g['ch']}@{size}px")
                    break
            else:
                continue
            break
print(f"{len(data['glyphs'])} glyphs checked; {len(bad)} wrong {' '.join(bad)}")
sys.exit(1 if bad else 0)
