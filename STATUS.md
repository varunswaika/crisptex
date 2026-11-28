# Status

Working, pre-release, as of 28 November 2026. Not on npm yet.

- It does what it set out to do: TeX in, crisp pixel maths out, as SVG, canvas or a bitmap, with KaTeX as the fallback.
- Tested: golden snapshots for 45 formulas, glyph checks for confusable pairs, and the remark plugin (`npm test`). CI runs the tests on Node 22 and 24, the type check, the build, and a font build and check.
- The demo site is live at https://varunswaika.github.io/crisptex/.

Next: publish to npm (Varun does that).
