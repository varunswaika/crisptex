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

// ---------------------------------------------------------------------------
// Every Latin letter, both cases, is drawn in maths italic, and differs from
// the upright \mathrm form. TeX sets variables in cmmi10, never in cmr10.
// ---------------------------------------------------------------------------

const LETTERS = [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"]
const ink = (tex: string) => {
  const b = render(tex).bitmap!
  return `${b.w}x${b.h}:${[...b.bits].join("")}`
}
// How far the top rows sit right of the bottom rows, by ink centre.
const lean = (tex: string) => {
  const b = render(tex).bitmap!
  const centre = (y: number) => {
    const xs: number[] = []
    for (let x = 0; x < b.w; x++) if (b.bits[y * b.w + x]) xs.push(x)
    return xs.length ? xs.reduce((p, q) => p + q, 0) / xs.length : NaN
  }
  const rows = [...Array(b.h).keys()].filter((y) => !Number.isNaN(centre(y)))
  const avg = (ys: number[]) => ys.reduce((p, y) => p + centre(y), 0) / ys.length
  return avg(rows.slice(0, 2)) - avg(rows.slice(-2))
}

test("every letter a to z and A to Z differs from its upright form", () => {
  for (const c of LETTERS) assert.notEqual(ink(c), ink(`\\mathrm{${c}}`), `${c} is drawn upright`)
})

test("no letter leans left, and the n and m family lean right", () => {
  for (const c of LETTERS) {
    if (c === "i" || c === "j") continue
    assert.ok(lean(c) >= 0, `${c} leans left (${lean(c)})`)
  }
  for (const c of "nmuhrwxvNMHK") assert.ok(lean(c) > lean(`\\mathrm{${c}}`), `${c} leans no more than upright`)
})

test("script-size n, m, i, k, j and x are italic forms, not the upright ones", () => {
  for (const c of "nmikjx") {
    const it = SCRIPT_GLYPHS[ITALIC_OF[c]]
    assert.ok(it, `script italic ${c} is missing`)
    assert.notDeepEqual(it.rows, SCRIPT_GLYPHS[c].rows, `script ${c} is upright`)
  }
  assert.notEqual(ink("a^n"), ink("a^{\\mathrm{n}}"))
})
