"""Build the bitmap-style font from the glyph dump.

    python3 scripts/build-font.py font/glyphs.json font [Family]

One art pixel is 100 units and the em is 11 pixels, so the font is pixel-exact
at a font size of 11px, 22px, 33px and so on. Writes TTF and WOFF, and WOFF2
when the brotli module is installed.
"""
import json
import sys
from collections import defaultdict
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

PX = 100
EM = 11 * PX
ASCENT = 9 * PX   # rows 0..8 above the baseline
DESCENT = 2 * PX  # rows -1, -2


def outlines(rows, top):
    """Trace a pixel set into closed contours, clockwise outside (TrueType)."""
    on = set()
    for i, r in enumerate(rows):
        for j, c in enumerate(r):
            if c == "#":
                on.add((j, top - i))
    # Each pixel adds four clockwise edges in font coordinates (y up); shared edges cancel.
    edges = set()
    for x, y in on:
        for a, b in (((x, y), (x, y + 1)), ((x, y + 1), (x + 1, y + 1)), ((x + 1, y + 1), (x + 1, y)), ((x + 1, y), (x, y))):
            if (b, a) in edges:
                edges.remove((b, a))
            else:
                edges.add((a, b))
    out = defaultdict(list)
    for a, b in edges:
        out[a].append(b)
    contours = []
    while out:
        start = next(iter(out))
        first = out[start].pop()
        if not out[start]:
            del out[start]
        path = [start]
        prev, cur = start, first
        while cur != start:
            path.append(cur)
            nxt = out[cur]
            if len(nxt) == 1:
                b = nxt.pop()
            else:
                # Two pixels touching at a corner: take the right turn, so they stay separate.
                d = (cur[0] - prev[0], cur[1] - prev[1])
                right = (d[1], -d[0])
                b = next((n for n in nxt if (n[0] - cur[0], n[1] - cur[1]) == right), nxt[0])
                nxt.remove(b)
            if not nxt:
                del out[cur]
            prev, cur = cur, b
        # Drop points in the middle of straight runs.
        pts = [p for k, p in enumerate(path)
               if (path[k - 1][0] - p[0]) * (path[(k + 1) % len(path)][1] - p[1])
               != (path[k - 1][1] - p[1]) * (path[(k + 1) % len(path)][0] - p[0])]
        contours.append(pts)
    return contours


def main():
    src, outdir = Path(sys.argv[1]), Path(sys.argv[2])
    family = sys.argv[3] if len(sys.argv) > 3 else "Pixelmath"
    data = json.loads(src.read_text())
    names, cmap, glyphs, metrics = [".notdef", "space"], {32: "space"}, {}, {}

    pen = TTGlyphPen(None)
    for x0, y0, x1, y1 in ((0, 0, 5, 7), (1, 1, 4, 6)):
        pts = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)] if x0 == 0 else [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        pen.moveTo((pts[0][0] * PX, pts[0][1] * PX))
        for p in pts[1:]:
            pen.lineTo((p[0] * PX, p[1] * PX))
        pen.closePath()
    glyphs[".notdef"] = pen.glyph()
    metrics[".notdef"] = (6 * PX, 0)
    glyphs["space"] = TTGlyphPen(None).glyph()
    metrics["space"] = (4 * PX, 0)

    for g in data["glyphs"]:
        ch = g["ch"]
        if len(ch) != 1 or ord(ch) == 32:
            continue
        name = f"u{ord(ch):04X}"
        pen = TTGlyphPen(None)
        contours = outlines(g["rows"], g["top"])
        xmin = min((p[0] for c in contours for p in c), default=0) * PX
        for c in contours:
            pen.moveTo((c[0][0] * PX, c[0][1] * PX))
            for p in c[1:]:
                pen.lineTo((p[0] * PX, p[1] * PX))
            pen.closePath()
        names.append(name)
        cmap[ord(ch)] = name
        glyphs[name] = pen.glyph()
        # The left side bearing must equal the outline's xMin, or renderers shift the glyph.
        metrics[name] = ((len(g["rows"][0]) + 1) * PX, xmin)

    fb = FontBuilder(EM, isTTF=True)
    fb.setupGlyphOrder(names)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=ASCENT, descent=-DESCENT)
    fb.setupNameTable({
        "familyName": family,
        "styleName": "Regular",
        "copyright": "Copyright 2026 Varun Agarwal",
        "licenseDescription": "This Font Software is licensed under the SIL Open Font License, Version 1.1.",
        "licenseInfoURL": "https://openfontlicense.org",
        "version": "Version 0.1",
    })
    fb.setupOS2(sTypoAscender=ASCENT, sTypoDescender=-DESCENT, sTypoLineGap=0, usWinAscent=ASCENT, usWinDescent=DESCENT,
                sxHeight=5 * PX, sCapHeight=7 * PX, fsType=0)
    fb.setupPost()
    stem = family.lower().replace(" ", "-")
    outdir.mkdir(parents=True, exist_ok=True)
    fb.save(outdir / f"{stem}.ttf")
    fb.font.flavor = "woff"
    fb.save(outdir / f"{stem}.woff")
    try:
        import brotli  # noqa: F401
        fb.font.flavor = "woff2"
        fb.save(outdir / f"{stem}.woff2")
    except ImportError:
        print("brotli not installed: skipped WOFF2", file=sys.stderr)
    print(f"{len(names)} glyphs -> {outdir}/{stem}.ttf")


if __name__ == "__main__":
    main()
