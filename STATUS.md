# Status

Version 0.1.2. First on npm 28 November 2026.

- It does what it set out to do: TeX in, crisp pixel maths out, as SVG, canvas or a bitmap, with KaTeX as the fallback.
- Tested: golden snapshots for 45 formulas, TeX oracle tests (the TeXbook spacing table, Appendix G rules 5, 6, 11, 15 and 18, with values read from real TeX), glyph checks for confusable pairs, and the remark plugin (`npm test`). CI runs the tests on Node 22 and 24, the type check, the build, and a font build and check.
- The demo site is live at https://varunswaika.github.io/crisptex/.

Next releases publish from GitHub Actions: see Release in CONTRIBUTING.md.

Known gaps against TeX: fraction and radical clearances are tighter than TeX; limits (rule 13) and delimiter sizes (rule 19) have no oracle test yet; there is no kerning, and script glyphs are one size.
