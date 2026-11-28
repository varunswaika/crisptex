# Status

Version 0.1.0, ready for npm, as of 28 November 2026. Tagged `v0.1.0`; not yet published.

- It does what it set out to do: TeX in, crisp pixel maths out, as SVG, canvas or a bitmap, with KaTeX as the fallback.
- Tested: golden snapshots for 45 formulas, glyph checks for confusable pairs, and the remark plugin (`npm test`). CI runs the tests on Node 22 and 24, the type check, the build, and a font build and check.
- The demo site is live at https://varunswaika.github.io/crisptex/.

Next: `npm publish` (Varun does that, after `npm login`).
