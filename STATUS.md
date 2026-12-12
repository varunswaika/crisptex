# Status

Version 0.1.5. First on npm 28 November 2026.

- It does what it set out to do: TeX in, crisp pixel maths out, as SVG, canvas or a bitmap, with KaTeX as the fallback.
- Tested: golden snapshots for 45 formulas, TeX oracle tests (the TeXbook spacing table, Appendix G rules 5, 6, 11, 12, 13a, 15, 18 and 19, with values read from real TeX), glyph checks for confusable pairs, and the remark plugin (`npm test`). CI runs the tests on Node 22 and 24, the type check, the build, and a font build and check.
- The demo site is live at https://varunswaika.github.io/crisptex/.

Next releases publish from GitHub Actions: see Release in CONTRIBUTING.md.

Rule 19 tests check both size limits, axis centring and nested parentheses. CrispTeX uses pixel boxes and draws stretched delimiters in odd row counts. Sizes can differ from TeX's font variants.

Known gaps against TeX: no kerning, no optical sizes or stem weights for scripts, and script glyphs are one size.
