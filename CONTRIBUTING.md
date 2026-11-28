# Contributing

Thanks for helping. Bug reports with the TeX that went wrong are the most useful thing you can send.

## Set up

You need Node 22.18 or later. Node runs the TypeScript sources directly, so there is no build step for tests.

```sh
npm install
npm test
```

Run `make check` before you push: types, ESLint, Prettier, tests and the build. `npm run format` fixes the formatting.

## Preview a formula

```sh
node scripts/ascii.ts '\frac{a}{b}' --display
```

The script prints the formula as `#` and `.` characters. The `<` marks the baseline.

## Draw or change a glyph

Glyphs live in `src/glyphs.ts` as text blocks. Each block starts with the character and the row of its top line, counted up from the baseline (caps start at row 6), then one line per pixel row:

```
δ 6
.###
#...
.##.
#..#
#..#
#..#
.##.
```

Keep to the grid: caps 7 rows, x-height 5, descenders 2, maths axis at row 3. Script glyphs are 5 rows tall and live in the script section. Draw them yourself. Do not trace or copy another font.

After a change, run the tests. If a golden snapshot changes on purpose, accept it and check the diff:

```sh
npm run test:update
git diff tests/snapshots
```

## Add a command

1. Map the command to its character in `COMMANDS` in `src/layout.ts`.
2. Draw the character in `src/glyphs.ts` if it has no glyph.
3. Add a formula that uses it to `tests/golden.ts`.
4. Run `npm run demo` to refresh the command table in docs/usage.md.

## Rebuild the font

The font build needs Python 3 with `fontTools`, plus Pillow for the check. Install `brotli` too if you want WOFF2.

```sh
npm run font
python3 scripts/check-font.py font/glyphs.json font/crisptex.ttf
```

## Release

1. Set the new version in `package.json` and `package-lock.json` (`npm version --no-git-tag-version <version>`), and add it to CHANGELOG.md.
2. Commit, then tag and push: `git tag v<version> && git push origin main v<version>`.
3. The Release workflow checks the tag matches `package.json`, runs `make check` and publishes to npm. npm trusts this workflow directly (trusted publishing), so no token is needed.

## Pull requests

Keep each pull request to one change, with tests. By contributing, you agree that your code is released under the MIT License and your glyphs under the SIL Open Font License 1.1.
