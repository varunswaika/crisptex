# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.1.6] - 2026-12-12

### Fixed

- Stretchy delimiters now use both TeX size limits and centre on the maths axis. This corrects bracket heights around matrices, cases and nested expressions.

### Changed

- The live demo exports the current formula as transparent SVG or PNG. Grid and baseline guides stay out of the exported image.

## [0.1.5] - 2026-12-05

### Fixed

- `font/crisptex.ttf` and `.woff` were built before the 0.1.4 italics and drew the old n, m, v, w and x. They are rebuilt from the glyph source. A test (`tests/font.test.ts`) and the CI font job now fail when the committed font and `src/glyphs.ts` disagree.
- Script-size n, m, i, k, j and x are italic forms, with an entry stroke and an exit hook, as in cmmi7, since four rows cannot lean. Other script letters stay upright.

### Changed

- 8 golden snapshots changed.

## [0.1.4] - 2026-12-05

Maths italic for every variable, and larger display operators.

### Fixed

- Italic `n`, `m`, `v`, `w` and `x` were drawn almost upright. They now lean like the other italic letters. A test renders a to z and A to Z against `\mathrm` and checks that none matches its upright form or leans left.
- Display-style big operators follow cmex10's larger variant: sum, product and union are 15 rows (from 13), 1.6 times their text size as in TeX; the integral is 19 rows (from 15), twice its text size. A test compares the ratios with TeX's.

### Changed

- 20 golden snapshots changed.

## [0.1.3] - 2026-12-05

Fractions, limits and radicals follow TeX's rules. The oracle tests read the parameters from cmsy10, cmsy7 and cmex10 by `\fontdimen`.

### Fixed

- Fractions (Appendix G, rule 15): numerator and denominator shifts are num1 and denom1 in display, num2 and denom2 in text, and the cmsy7 values in script. The pixel axis is the middle of its row, 0.75 px above TeX's, so each shift keeps TeX's distance from the axis, rounded to a row. Rule 15d then clears the bar by 3 theta in display and theta otherwise. Display fractions are taller (numerator 8 rows up, denominator 7 down, from 6 and 6).
- Limits (rule 13a): the limit above an operator clears it by max(xi9, xi11 minus the limit's depth), the one below by max(xi10, xi12 minus its height). Both are now two rows, from one.
- Radicals (rule 11): the bar clears the body by psi = theta + phi/4, two rows in display and one in text. The old floor on the body's height is gone, so `\sqrt{x}` sits lower than `\sqrt{b}`, as in TeX.

### Checked, not changed

- Accents (rule 12): an accent rises by the body's height less min(height, x-height). The old placement already did this; a test now says so.

### Changed

- 7 of the 45 golden snapshots changed.

### Not changed

Delimiter sizes (rule 19) are not compared with TeX. Optical sizes for scripts, stem weight and kerning are not attempted.

## [0.1.2] - 2026-12-05

Layout now follows TeX's own tables. The expected values come from The TeXbook and from real TeX (`\fontdimen` of cmsy10 and cmsy7), in `tests/tex-oracle.test.ts`.

### Fixed

- Spacing follows the TeXbook's table (chapter 18, p. 170) for every pair of atoms, in text and script styles. Fixed cases: `\sin(x)` had a space before the bracket; a comma before a closing bracket or another comma had none; two relations in a row had a thick space; scripts had spacing that TeX leaves out.
- One thin space is one width. Commas used to take one pixel more than operators.
- A binary sign before a relation, closing bracket or punctuation is ordinary (Appendix G, rule 6), so `a+=b` and `(a+)` have no medium space.
- A braced group such as `{ab}` is one ordinary atom, not an inner one, so it no longer gets a thin space beside a letter.
- Sub and superscripts (Appendix G, rule 18): a lone letter takes no height-based lift; a superscript in display style rises by sup1, not sup2; with both scripts the subscript drops by sub2; a composite base drops its scripts by its height less sup_drop and its depth plus sub_drop.

### Changed

- 23 of the 45 golden snapshots changed, by one or two pixels in spacing or script position (the integral's lower limit moved two rows).
- `gap` and the `Cls` type are exported, for tests.

### Not changed

Fractions and radicals were still tighter than TeX's. Fixed in 0.1.3.

## [0.1.1] - 2026-11-28

### Changed

- Released from GitHub Actions by npm trusted publishing, with provenance.
- Development dependencies updated within their versions. remark-math now shares the main KaTeX copy (GHSA-238p-pmpm-9mq7 affected the old one, in development only).
- A security policy, contributing notes, and issue and pull request templates.

## [0.1.0] - 2026-11-28

### Added

- Pixel layout for TeX parsed by KaTeX: scripts, fractions, roots, big operators with limits, stretchy brackets, matrices, `cases`, `aligned`, accents, `\text`, `\mathbb`, `\mathcal` and spacing.
- About 330 hand-drawn text glyphs and a separate script-size set, on a 7-pixel cap grid.
- Output as SVG, canvas or a raw bitmap, at whole-number scales.
- Accessible HTML: hidden MathML for screen readers, and the TeX as invisible text so copying gives the source.
- KaTeX fallback, with a development warning that lists unsupported commands.
- React component, `<crisp-tex>` custom element, remark plugin and reveal.js plugin.
- Bitmap font in TTF and WOFF, under the SIL Open Font License 1.1.
- Golden snapshot tests for 45 formulas, and glyph checks for confusable pairs.
