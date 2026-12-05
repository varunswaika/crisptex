/**
 * TeX as the oracle. The expected values come from The TeXbook, not from the
 * snapshots: the spacing table (chapter 18, p. 170), the atom rules for
 * binary signs (Appendix G, rules 5 and 6), and the sub/superscript shifts
 * (Appendix G, rules 18a to 18f) with the font parameters read from cmsy10 and
 * cmsy7 by real TeX (`\fontdimen`, in points), at 11 pixels to the em, so
 * 1 pt = 1.1 px.
 *
 * To read the parameters again: `\font\sy=cmsy10 \message{\the\fontdimen14\sy}`
 * under `tex -ini`, for cmsy10 and cmsy7.
 *
 * Whole pixels cannot equal TeX's lengths, so each expected length is TeX's
 * length rounded to the nearest pixel.
 */
import { test } from "node:test"
import assert from "node:assert/strict"
import { gap, layout, layoutNode, parse, type Cls } from "../src/index.ts"

const PX = 1.1

// ---------------------------------------------------------------------------
// The spacing table. 0 none, 1 thin, 2 medium, 3 thick. "*" cannot arise.
// A negative entry is parenthesised in the book: only in display and text.
// ---------------------------------------------------------------------------

const ORDER: Cls[] = ["ord", "op", "bin", "rel", "open", "close", "punct", "inner"]
const X = NaN
// prettier-ignore
const TABLE: number[][] = [
  /* ord   */ [0, 1, -2, -3, 0, 0, 0, -1],
  /* op    */ [1, 1, X, -3, 0, 0, 0, -1],
  /* bin   */ [-2, -2, X, X, -2, X, X, -2],
  /* rel   */ [-3, -3, X, 0, -3, 0, 0, -3],
  /* open  */ [0, 0, X, 0, 0, 0, 0, 0],
  /* close */ [0, 1, -2, -3, 0, 0, 0, -1],
  /* punct */ [-1, -1, X, -1, -1, -1, -1, -1],
  /* inner */ [-1, 1, -2, -3, -1, 0, -1, -1],
]

/** TeX's space, in mu, for a class (18 mu to the em). */
const MU = [0, 3, 4, 5]
const px = (mu: number) => Math.round((mu / 18) * 11)

function expected(l: Cls, r: Cls, style: "t" | "s"): number | undefined {
  const e = TABLE[ORDER.indexOf(l)][ORDER.indexOf(r)]
  if (Number.isNaN(e)) return undefined
  if (e < 0) return style === "s" ? 0 : -e
  return e
}

test("the spacing table: no space where TeX has none, and the same space for the same size", () => {
  for (const style of ["t", "s"] as const) {
    const byKind: Record<number, Set<number>> = { 0: new Set(), 1: new Set(), 2: new Set(), 3: new Set() }
    for (const l of ORDER)
      for (const r of ORDER) {
        const e = expected(l, r, style)
        if (e === undefined) continue
        const g = gap(l, r, style)
        if (e === 0) assert.equal(g, 0, `${l} then ${r} in ${style} style takes no space`)
        else byKind[e].add(g)
        if (e > 0)
          assert.ok(g > 0, `${l} then ${r} in ${style} style takes a ${["", "thin", "medium", "thick"][e]} space`)
      }
    for (const k of [1, 2, 3])
      assert.ok(
        byKind[k].size <= 1,
        `every ${["", "thin", "medium", "thick"][k]} space in ${style} style is one width: ${[...byKind[k]]}`,
      )
    if (style === "t") {
      const [thin, med, thick] = [1, 2, 3].map((k) => [...byKind[k]][0])
      assert.ok(thin < med && med <= thick, `thin ${thin} < medium ${med} <= thick ${thick}`)
      // The pixel before and after is one extra pixel of ink gap on top of TeX's space.
      for (const [k, v] of [
        [1, thin],
        [2, med],
        [3, thick],
      ] as const)
        assert.ok(
          Math.abs(v + 1 - px(MU[k])) <= 1,
          `${["", "thin", "medium", "thick"][k]}: ${v} + 1 pixel against ${px(MU[k])}`,
        )
    }
  }
})

// ---------------------------------------------------------------------------
// Binary signs (Appendix G, rules 5 and 6), through the real layout.
// ---------------------------------------------------------------------------

/** The pixels between each pair of neighbouring single-glyph atoms. */
function gaps(tex: string): number[] {
  const b = layout(parse(tex).node)
  const gs = [...b.glyphs].sort((p, q) => p.x - q.x)
  return gs.slice(1).map((p, i) => p.x - (gs[i].x + gs[i].g.w))
}

test("rule 5: a binary sign with nothing before it, or after an operator, relation, opening or punctuation, is ordinary", () => {
  assert.deepEqual(gaps("-x"), [1])
  assert.deepEqual(gaps("a=-b").slice(1), [1 + gap("rel", "ord", "t"), 1])
  assert.deepEqual(gaps("(-x)"), [1, 1, 1])
  assert.deepEqual(gaps("a,-b").slice(1), [1 + gap("punct", "ord", "t"), 1])
})

test("rule 6: a binary sign before a relation, a closing or punctuation is ordinary", () => {
  const plain = gaps("a+b") // a, +, b: ord bin ord
  assert.ok(plain[0] > 1 && plain[1] > 1, "a + b is spaced")
  // `a+=b`: the + is ordinary, so it hugs the a and the = takes thick space.
  const g = gaps("a+=b")
  assert.equal(g[0], 1, "no medium space before an ordinary +")
  assert.equal(g[1], 1 + gap("ord", "rel", "t"))
  assert.equal(gaps("(a+)")[1], 1, "no space between + and )")
  assert.equal(gaps("a+,b")[0], 1, "no medium space before a comma")
  const pp = gaps("a++b")
  assert.equal(pp[0], 1 + gap("ord", "bin", "t"), "the first + after an ordinary a is binary")
  assert.equal(
    pp[1],
    1 + gap("bin", "ord", "t"),
    "the second + after a binary one is ordinary, so only the first is spaced as binary",
  )
  assert.equal(pp[2], 1)
})

// ---------------------------------------------------------------------------
// Sub and superscripts (Appendix G, rule 18). Shifts in pixels, from cmsy.
// ---------------------------------------------------------------------------

const SY10 = { sup1: 4.12892, sup2: 3.62892, sub1: 1.49998, sub2: 2.47217, supDrop: 3.86108, subDrop: 0.5 }
const SY7 = { sup1: 3.51779, sup2: 3.01779, sub1: 1.0, sub2: 1.99998, supDrop: 2.4722, subDrop: 0.49998 }
const r = (pt: number) => Math.round(pt * PX)

/** Baseline rows of the base, the superscript and the subscript, in layout order. */
function shifts(tex: string, display = false) {
  const b = layout(parse(tex).node, display)
  const ys = b.glyphs.map((p) => p.y)
  return ys
}

test("rule 18a, 18c: a letter with a superscript rises by sup2 in text and sup1 in display", () => {
  assert.equal(shifts("x^2")[1], r(SY10.sup2))
  assert.equal(shifts("x^2", true)[1], r(SY10.sup1))
})

test("rule 18b: a letter with a subscript drops by sub1", () => {
  assert.equal(shifts("x_i")[1], -r(SY10.sub1))
})

test("rule 18d: with both, the subscript drops by sub2", () => {
  const [, , sub] = shifts("x_i^2")
  assert.equal(sub, -r(SY10.sub2))
})

test("rule 18d: both scripts keep a clear row between them", () => {
  const b = layout(parse("x_i^2").node)
  const [, sup, sub] = b.glyphs
  const supBottom = sup.y // depth 0 for the digit 2
  const subTop = sub.y + sub.g.top
  assert.ok(supBottom - subTop >= 2, `sup bottom ${supBottom}, sub top ${subTop}`)
})

test("rule 18a: a composite nucleus drops its scripts by its own height and depth", () => {
  const base = layoutNode(parse("(x/y)").node, "t")
  const b = layout(parse("{(x/y)}^2").node)
  const sup = b.glyphs[b.glyphs.length - 1]
  assert.equal(
    sup.y,
    Math.max(base.a - r(SY7.supDrop), r(SY10.sup2)),
    "raised by height minus sup_drop (the script size font)",
  )
  const s = layout(parse("{(x/y)}_2").node)
  const sub = s.glyphs[s.glyphs.length - 1]
  assert.equal(sub.y, -Math.max(base.d + r(SY7.subDrop), r(SY10.sub1)), "dropped by depth plus sub_drop")
})

test("rule 18: a tall letter does not lift its script: only a composite nucleus has a drop", () => {
  assert.equal(shifts("P^2")[1], r(SY10.sup2))
  assert.equal(shifts("T_n")[1], -r(SY10.sub1))
})

test("scripts of scripts use the 7pt parameters", () => {
  const ys = shifts("x^{y^2}")
  assert.equal(ys[1], r(SY10.sup2))
  assert.equal(ys[2] - ys[1], r(SY7.sup2))
})

// ---------------------------------------------------------------------------
// Fractions (rule 15) and radicals (rule 11): clearances never below TeX's.
// ---------------------------------------------------------------------------

const AXIS = Math.round(2.5 * PX)
const THETA = 0.4 * PX // default rule thickness, 0.4pt

test("rule 15: the bar sits on the axis, the numerator above it and the denominator below", () => {
  for (const display of [false, true]) {
    const b = layout(parse("\\frac{a}{b}").node, display)
    assert.equal(b.bars[0].y, AXIS)
    const [num, den] = b.glyphs
    assert.ok(num.y - 0 > b.bars[0].y, "numerator baseline above the bar")
    assert.ok(
      num.y - (b.bars[0].y + 1) >= (display ? 3 : 1) * THETA,
      "numerator clear of the bar by 3 theta (display) or theta",
    )
    const denTop = den.y + den.g.top
    assert.ok(b.bars[0].y - denTop - 1 >= (display ? 3 : 1) * THETA, "denominator clear of the bar")
  }
})

test("rule 11: the radical bar clears the body by at least psi", () => {
  const b = layout(parse("\\sqrt{x}").node)
  const body = b.glyphs[b.glyphs.length - 1]
  const bodyTop = body.y + body.g.top
  const psi = THETA + THETA / 4
  assert.ok(b.bars[0].y - bodyTop - 1 >= psi)
})

test("rule 2: a braced group is one ordinary atom, so it takes no space beside a letter", () => {
  assert.deepEqual(gaps("a{bc}"), gaps("abc"))
  assert.deepEqual(gaps("{ab}c"), gaps("abc"))
})

test("operators: a function name takes no space before an opening bracket", () => {
  const g = gaps("\\sin(")
  assert.equal(g[g.length - 1], 1)
})
