# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.1.2] - 2026-12-05

Layout now follows TeX's own tables. The expected values come from The TeXbook and from real TeX (`\fontdimen` of cmsy10 and cmsy7), in `tests/tex-oracle.test.ts`.

### Fixed

- Spacing follows the TeXbook's table (chapter 18, p. 170) for every pair of atoms, in text and script styles. Fixed cases: `\sin(x)` had a space before the bracket; a comma before a closing bracket or another comma had none; two relations in a row had a thick space; scripts had spacing that TeX leaves out.
- One thin space is one width. Commas used to take one pixel more than operators.
- A binary sign before a relation, closing bracket or punctuation is ordinary (Appendix G, rule 6), so `a+=b` and `(a+)` have no medium space.
- A braced group such as `{ab}` is one ordinary atom, not an inner one, so it no longer gets a thin space beside a letter.
- Sub and superscripts (Appendix G, rule 18): a lone letter takes no height-based lift; a superscript in display style rises by sup1, not sup2; with both scripts the subscript drops by sub2; a composite base drops its scripts by its height less sup_drop and its depth plus sub_drop.

### Changed

- 23 of the 45 golden snapshots changed, by one pixel in spacing or script position.
- `gap` and the `Cls` type are exported, for tests.

### Not changed

Fractions and radicals are still tighter than TeX's: numerators and denominators sit nearer the bar. The test keeps them above TeX's minimum clearances only.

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
