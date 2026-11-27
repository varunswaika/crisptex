// Print the text-size glyphs as JSON, for the font build.
import { METRICS, TEXT } from "../src/glyphs.ts"

const glyphs = Object.entries(TEXT).map(([ch, g]) => ({
  ch,
  top: g.top,
  rows: g.rows.map((r) => r.map((b) => (b ? "#" : ".")).join("")),
}))
console.log(JSON.stringify({ metrics: METRICS, glyphs }, null, 1))
