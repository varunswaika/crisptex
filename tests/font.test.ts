import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { METRICS, TEXT } from "../src/glyphs.ts"

// The committed font must draw every text glyph exactly as the source does.
// After changing src/glyphs.ts, run `npm run font` and commit font/crisptex.*.
test("font/crisptex.ttf agrees with the glyph source", (t) => {
  const have = spawnSync("python3", ["-c", "import PIL, fontTools"])
  if (have.status !== 0) return t.skip("python3 with pillow and fonttools is not installed")
  const glyphs = Object.entries(TEXT).map(([ch, g]) => ({
    ch,
    top: g.top,
    rows: g.rows.map((r) => r.map((b) => (b ? "#" : ".")).join("")),
  }))
  const json = join(mkdtempSync(join(tmpdir(), "crisptex-font-")), "glyphs.json")
  writeFileSync(json, JSON.stringify({ metrics: METRICS, glyphs }))
  const r = spawnSync("python3", ["scripts/check-font.py", json, "font/crisptex.ttf"], { encoding: "utf8" })
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /; 0 wrong/, `the font is out of date: ${r.stdout}`)
})
