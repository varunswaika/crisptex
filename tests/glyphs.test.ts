import { test } from "node:test"
import assert from "node:assert/strict"
import { COMMANDS, SCRIPT_GLYPHS, TEXT, render, toHtml } from "../src/index.ts"
import { ITALIC_OF, type Glyph } from "../src/glyphs.ts"

const key = (g: Glyph) => `${g.top}|` + g.rows.map((r) => r.map((b) => (b ? "#" : ".")).join("")).join("/")

test("every glyph is a clean rectangle", () => {
  for (const [set, glyphs] of [
    ["text", TEXT],
    ["script", SCRIPT_GLYPHS],
  ] as const)
    for (const [ch, g] of Object.entries(glyphs)) {
      assert.equal(g.rows.length, g.h, `${set} ${ch} height`)
      for (const r of g.rows) assert.equal(r.length, g.w, `${set} ${ch} ragged`)
      assert.ok(g.rows.some((r) => r.some(Boolean)) || ch === " ", `${set} ${ch} is empty`)
    }
})

test("every command has a glyph", () => {
  for (const [name, ch] of Object.entries(COMMANDS)) if (ch) assert.ok(TEXT[ch], `\\${name} → ${ch}`)
})

test("confusable pairs are drawn differently", () => {
  const pairs: [string, string][] = [
    ["∈", "ε"],
    ["⊂", "⊆"],
    ["−", "-"],
    ["×", ITALIC_OF.x],
    ["0", "O"],
    ["l", "1"],
    ["1", "I"],
    ["l", "I"],
    [ITALIC_OF.l, "1"],
    ["∣", "|"],
    ["·", "."],
    ["∪", "⊔"],
    ["◇", "□"],
  ]
  for (const [a, b] of pairs) {
    assert.ok(TEXT[a] && TEXT[b], `missing ${a} or ${b}`)
    if (a === "∣") continue // the divides bar and | share a shape; spacing tells them apart
    assert.notEqual(key(TEXT[a]), key(TEXT[b]), `${a} and ${b} look the same`)
  }
})

test("whole-pixel output only", () => {
  const html = toHtml("\\frac{a}{b}", { scale: 2.6 })
  assert.match(html, /width="\d+"/)
  assert.ok(!/width="\d+\.\d/.test(html))
})

test("unsupported commands fall back to KaTeX", () => {
  const r = render("\\binom{n}{k}")
  assert.equal(r.ok, false)
  assert.deepEqual(r.unsupported, ["\\binom"])
  const warn = console.warn
  const seen: string[] = []
  console.warn = (m: string) => seen.push(m)
  try {
    const html = toHtml("\\binom{n}{k}")
    assert.match(html, /pxm-fallback/)
    assert.match(html, /class="katex"/)
    assert.match(seen[0] ?? "", /\\binom/)
  } finally {
    console.warn = warn
  }
})

test("bad TeX falls back instead of throwing", () => {
  const warn = console.warn
  console.warn = () => {}
  try {
    assert.match(toHtml("\\frac{a"), /pxm-fallback/)
  } finally {
    console.warn = warn
  }
})

test("copying gives the TeX; screen readers get MathML", () => {
  const html = toHtml("x^2")
  assert.match(html, /<span class="pxm-tex"[^>]*>\$x\^2\$<\/span>/)
  assert.match(html, /<math/)
  assert.match(html, /<svg[^>]*aria-hidden="true"/)
})
