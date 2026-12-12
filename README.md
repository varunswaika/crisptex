# crisptex

Write normal TeX and get the maths back as crisp pixel art, as SVG or on a canvas.

![TeX to pixels: for all epsilon greater than 0, there exists delta greater than 0](https://raw.githubusercontent.com/varunswaika/crisptex/main/docs/banner.svg)

## Install

From [npm](https://www.npmjs.com/package/crisptex):

```sh
npm install crisptex katex
```

## Use

```js
import { toHtml } from "crisptex"

toHtml("\\delta(q, a) = (q', b, R)", { scale: 3 })
```

[The live demo](https://varunswaika.github.io/crisptex/): edit TeX, compare the pixels with KaTeX and save a transparent SVG or PNG. Turn on Grid to inspect the baseline and pixel cells. React, web component, Markdown, reveal.js and the full list of supported TeX: [docs/usage.md](https://github.com/varunswaika/crisptex/blob/main/docs/usage.md).

## Build and test

You need Node 22.18 or newer.

```sh
npm install
make check    # types, ESLint and Prettier, tests, the package build
make demo     # the demo site, into demo/dist/
```

Layout is checked against TeX itself: `tests/tex-oracle.test.ts` holds the TeXbook's spacing table and the fraction, limit, radical, accent and sub/superscript rules of Appendix G, with font values read from real TeX.

CI runs make check on Node 22 and 24, and rebuilds the font to check it matches the glyphs.

Releases: [CHANGELOG.md](https://github.com/varunswaika/crisptex/blob/main/CHANGELOG.md). Status: [STATUS.md](https://github.com/varunswaika/crisptex/blob/main/STATUS.md). MIT licence. The glyph drawings in `src/glyphs.ts` and the font files in `font/` are also under the SIL Open Font License 1.1 ([font/OFL.txt](https://github.com/varunswaika/crisptex/blob/main/font/OFL.txt)).
