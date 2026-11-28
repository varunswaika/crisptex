# crisptex

Write normal TeX and get the maths back as crisp pixel art, as SVG or on a canvas.

<img src="https://raw.githubusercontent.com/varunswaika/crisptex/main/docs/banner.svg" alt="TeX to pixels: for all epsilon greater than 0, there exists delta greater than 0" width="100%">

## Try it

[The live demo](https://varunswaika.github.io/crisptex/): type TeX on the left and see pixels on the right.

Install it [from npm](https://www.npmjs.com/package/crisptex):

```sh
npm install crisptex katex
```

```js
import { toHtml } from "crisptex"

toHtml("\\delta(q, a) = (q', b, R)", { scale: 3 })
```

React, web component, Markdown, reveal.js and the full list of supported TeX: [docs/usage.md](https://github.com/varunswaika/crisptex/blob/main/docs/usage.md).

## Build and test

You need Node 22.18 or newer.

```sh
npm install
make check      # types, lint, tests and the package build
make demo       # the demo site, into demo/dist/
```

Code: MIT. Glyphs and font: SIL Open Font License 1.1, see [font/OFL.txt](https://github.com/varunswaika/crisptex/blob/main/font/OFL.txt).
