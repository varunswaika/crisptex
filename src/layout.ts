/**
 * Pixel maths layout: a small TeX subset, laid out on whole pixels.
 *
 * parse.ts turns TeX into a tree, through KaTeX's own parser; layoutNode
 * turns the tree into a box of placed glyphs and bars, every coordinate an
 * integer. Rows count up from the baseline (row 0 sits on it); x counts
 * right from the box's left edge.
 */
import { ITALIC_OF, METRICS, SCRIPT_GLYPHS, TEXT, type Glyph } from "./glyphs.ts"
import { accentGlyph, bigOperator, delimiter, radical } from "./shapes.ts"

// ---------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------

/** TeX command to symbol. */
// prettier-ignore
export const COMMANDS: Record<string, string> = {
  forall: "∀", exists: "∃", nexists: "∄", neg: "¬", lnot: "¬", land: "∧", wedge: "∧", lor: "∨", vee: "∨",
  to: "→", rightarrow: "→", leftarrow: "←", gets: "←", leftrightarrow: "↔", longrightarrow: "⟶",
  Rightarrow: "⇒", implies: "⇒", Leftarrow: "⇐", Leftrightarrow: "⇔", iff: "⇔", mapsto: "↦",
  uparrow: "↑", downarrow: "↓", vdash: "⊢", models: "⊨", top: "⊤", bot: "⊥",
  in: "∈", notin: "∉", ni: "∋", subseteq: "⊆", subset: "⊂", supseteq: "⊇", supset: "⊃", subsetneq: "⊊",
  not: "", cup: "∪", cap: "∩", emptyset: "∅", varnothing: "∅", times: "×", setminus: "∖", backslash: "\\",
  neq: "≠", ne: "≠", leq: "≤", le: "≤", geq: "≥", ge: "≥", equiv: "≡", approx: "≈", sim: "∼", cong: "≅",
  cdot: "·", div: "÷", pm: "±", mp: "∓", ast: "∗", circ: "∘", infty: "∞", partial: "∂", nabla: "∇",
  ldots: "…", dots: "…", cdots: "⋯", prime: "′", mid: "∣", vert: "|", lvert: "|", rvert: "|", Vert: "‖", "|": "‖",
  lfloor: "⌊", rfloor: "⌋", lceil: "⌈", rceil: "⌉", langle: "⟨", rangle: "⟩", "{": "{", "}": "}",
  lbrace: "{", rbrace: "}", "%": "%",
  sum: "∑", prod: "∏", int: "∫", bigcup: "⋃", bigcap: "⋂",
  sqcup: "⊔", blank: "⊔", head: "▾", Lmove: "◂", Rmove: "▸", Box: "□", square: "□", Diamond: "◇", lozenge: "◇", bigcirc: "○",
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η",
  theta: "θ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", omicron: "ο", pi: "π",
  rho: "ρ", sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ",
  omega: "ω", Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ",
  Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
  blacktriangledown: "▾", blacktriangleleft: "◂", blacktriangleright: "▸", lbrack: "[", rbrack: "]",
  lt: "<", gt: ">", colon: ":", ldotp: ".", cdotp: "·", mathellipsis: "…", lVert: "‖", rVert: "‖",
  lang: "⟨", rang: "⟩", leftrightarrows: "⇔", rightarrowtail: "→", vartriangleright: "▸", triangleright: "▸",
  ell: "ℓ", hbar: "ħ", aleph: "ℵ", angle: "∠", perp: "⊥", parallel: "∥", ll: "≪", gg: "≫", propto: "∝",
  star: "⋆", bullet: "•", oplus: "⊕", otimes: "⊗", vdots: "⋮", ddots: "⋱", triangle: "△", leqslant: "≤",
  geqslant: "≥", prec: "≺", succ: "≻", nmid: "∤", vartheta: "ϑ", varpi: "ϖ", varrho: "ϱ", Longrightarrow: "⟹",
  Longleftrightarrow: "⟺", longleftarrow: "⟵", Longleftarrow: "⟸", longmapsto: "⟼", hookrightarrow: "↪",
  rightleftharpoons: "⇌", nsubseteq: "⊈", supsetneq: "⊋", textunderscore: "_",
  textdollar: "$", textbackslash: "\\", vartriangle: "△", varkappa: "κ",
  bigtriangledown: "▾", textasteriskcentered: "∗", "#": "#", "&": "&", _: "_", $: "$",
}

/** Blackboard bold, by letter. */
export const BB: Record<string, string> = { N: "ℕ", Z: "ℤ", Q: "ℚ", R: "ℝ", C: "ℂ", P: "ℙ", B: "𝔹", E: "𝔼" }

/** Big operators: drawn large in display, with limits. */
export const BIG = new Set(["∑", "∏", "∫", "⋃", "⋂"])

export type Cls = "ord" | "op" | "bin" | "rel" | "open" | "close" | "punct" | "inner"

// ---------------------------------------------------------------------------
// Tree
// ---------------------------------------------------------------------------

export type Node =
  | { t: "sym"; ch: string; cls: Cls; upright?: boolean }
  | { t: "list"; items: Node[]; cls?: Cls }
  | { t: "scripts"; base: Node; sub?: Node; sup?: Node }
  | { t: "frac"; num: Node; den: Node; size?: "d" | "t" }
  | { t: "sqrt"; body: Node }
  | { t: "op"; ch: string; limits?: boolean }
  | { t: "word"; s: string; cls: Cls; limits?: boolean }
  | { t: "delim"; left: string; right: string; body: Node }
  | { t: "space"; w: number }
  | { t: "array"; rows: Node[][]; left: string; right: string; align: string; aligned?: boolean }
  | { t: "accent"; kind: string; base: Node }

// ---------------------------------------------------------------------------
// Boxes
// ---------------------------------------------------------------------------

export interface Placed {
  g: Glyph
  x: number
  /** Baseline shift: the glyph's row 0 lands on this row. */
  y: number
}
export interface Bar {
  x: number
  /** Top row of the bar. */
  y: number
  w: number
  h: number
}
export interface Box {
  w: number
  /** Rows above the baseline, counting row 0. */
  a: number
  /** Rows below the baseline. */
  d: number
  glyphs: Placed[]
  bars: Bar[]
  cls: Cls
}

/** "d" display, "t" text, "s" script. */
export type Style = "d" | "t" | "s"

const empty = (cls: Cls = "ord"): Box => ({ w: 0, a: 0, d: 0, glyphs: [], bars: [], cls })

function glyphBox(g: Glyph, cls: Cls): Box {
  return {
    w: g.w,
    a: Math.max(0, g.top + 1),
    d: Math.max(0, g.h - g.top - 1),
    glyphs: [{ g, x: 0, y: 0 }],
    bars: [],
    cls,
  }
}

/** Put b into a at (dx, dy). */
function add(a: Box, b: Box, dx: number, dy: number) {
  for (const p of b.glyphs) a.glyphs.push({ g: p.g, x: p.x + dx, y: p.y + dy })
  for (const r of b.bars) a.bars.push({ ...r, x: r.x + dx, y: r.y + dy })
  a.w = Math.max(a.w, dx + b.w)
  a.a = Math.max(a.a, b.a + dy)
  a.d = Math.max(a.d, b.d - dy)
}

const axisOf = (s: Style) => (s === "s" ? 2 : METRICS.axis)
const smaller = (s: Style): Style => (s === "d" ? "t" : "s")

function lookup(ch: string, s: Style): Glyph | undefined {
  if (s === "s") {
    const plain = Object.entries(ITALIC_OF).find(([, v]) => v === ch)?.[0]
    // Script italics n, m, i, k, j and x are drawn with entry and exit strokes, as cmmi7 does.
    return SCRIPT_GLYPHS[ch] ?? SCRIPT_GLYPHS[plain ?? ch] ?? TEXT[ch]
  }
  return TEXT[ch]
}

function symBox(ch: string, s: Style, cls: Cls, upright = false): Box {
  if (!ch) return empty(cls)
  let key = ch
  if (!upright && /^[A-Za-z]$/.test(ch)) key = ITALIC_OF[ch]
  const g = lookup(key, s) ?? lookup("?", s)!
  return glyphBox(g, cls)
}

function wordBox(str: string, s: Style, cls: Cls): Box {
  const b = empty(cls)
  let x = 0
  for (const ch of str) {
    if (ch === " ") {
      x += 3
      continue
    }
    const g = lookup(ch, s) ?? lookup("?", s)!
    add(b, glyphBox(g, "ord"), x, 0)
    x += g.w + 1
  }
  b.w = Math.max(0, x - 1)
  b.cls = cls
  return b
}

/**
 * The TeXbook's spacing table (chapter 18): the row is the atom on the left,
 * the column the atom on the right. 0 none, 1 thin, 2 medium, 3 thick. A
 * negative entry is spaced in display and text styles only; NaN cannot arise.
 */
const N = NaN
// prettier-ignore
const SPACING: Record<Cls, number[]> = {
  //         ord op bin rel open close punct inner
  ord:   [0, 1, -2, -3, 0, 0, 0, -1],
  op:    [1, 1, N, -3, 0, 0, 0, -1],
  bin:   [-2, -2, N, N, -2, N, N, -2],
  rel:   [-3, -3, N, 0, -3, 0, 0, -3],
  open:  [0, 0, N, 0, 0, 0, 0, 0],
  close: [0, 1, -2, -3, 0, 0, 0, -1],
  punct: [-1, -1, N, -1, -1, -1, -1, -1],
  inner: [-1, 1, -2, -3, -1, 0, -1, -1],
}
const CLASS_COLUMN: Cls[] = ["ord", "op", "bin", "rel", "open", "close", "punct", "inner"]
/**
 * Pixels for thin, medium and thick: 3, 4 and 5 mu at 11 pixels to the em are
 * 1.8, 2.4 and 3.1. One pixel of the gap is ink gap that every pair keeps, so
 * the extra space is one less than the rounded length for thin, and equal to
 * it for medium and thick: 1, 2 and 3 on top of the 1 that hlist adds.
 */
const SPACE_PX = [0, 1, 2, 3]

/** Extra pixels between two atoms, on top of the one-pixel gap. */
export function gap(l: Cls, r: Cls, s: Style): number {
  const e = SPACING[l][CLASS_COLUMN.indexOf(r)]
  if (!e) return 0
  if (e < 0) return s === "s" ? 0 : SPACE_PX[-e]
  return SPACE_PX[e]
}

function hlist(items: Node[], s: Style): Box {
  const boxes: Box[] = []
  for (const n of items) {
    if (n.t === "space") {
      boxes.push({ ...empty("ord"), w: n.w, cls: "ord", glyphs: [], bars: [], a: 0, d: 0, space: true } as Box)
      continue
    }
    boxes.push(layoutNode(n, s))
  }
  // Appendix G rules 5 and 6: a binary sign with nothing on its left, or after an
  // operator, relation, opening or punctuation, is ordinary; so is one before a
  // relation, closing or punctuation.
  let prev: Box | undefined
  for (const b of boxes) {
    if ((b as Box & { space?: boolean }).space) continue
    if (prev?.cls === "bin" && (b.cls === "rel" || b.cls === "close" || b.cls === "punct")) prev.cls = "ord"
    if (b.cls === "bin" && (!prev || ["bin", "op", "rel", "open", "punct"].includes(prev.cls))) b.cls = "ord"
    prev = b
  }
  if (prev?.cls === "bin") prev.cls = "ord"
  const out = empty()
  let x = 0
  let last: Box | undefined
  for (const b of boxes) {
    const sp = (b as Box & { space?: boolean }).space
    if (sp) {
      x += b.w
      continue
    }
    if (last) x += 1 + gap(last.cls, b.cls, s)
    add(out, b, x, 0)
    x += b.w
    last = b
  }
  out.w = Math.max(0, x)
  if (boxes.length === 1) out.cls = boxes[0].cls
  else if (boxes.length) out.cls = "ord"
  return out
}

/** Pixels to the pt: 11 to the em. */
const PX = 1.1
/** cmex10's big-operator spacings (xi9 to xi12), in pt. */
const XI9 = 1.11111
const XI10 = 1.66666
const XI11 = 1.99998
const XI12 = 6.0
/** cmsy10 and cmsy7 fraction parameters (num1, num2, denom1, denom2, axis), in pt. */
const FRAC_PT = {
  d: { num: 6.76508, den: 6.85951, axis: 2.5 },
  t: { num: 3.93732, den: 3.44841, axis: 2.5 },
  s: { num: 2.68732, den: 2.4095, axis: 1.75 },
}
const THETA_PT = 0.39998 // default rule thickness, cmex10
const XHEIGHT_PT = 4.30554

function scripts(n: Extract<Node, { t: "scripts" }>, s: Style): Box {
  const ss = s === "d" ? "s" : "s"
  const baseNode = n.base
  // Big operators and limit names in display take limits above and below.
  const isOp = baseNode.t === "op" || (baseNode.t === "word" && baseNode.cls === "op")
  const limits = isOp && s === "d" && (baseNode.t === "op" ? baseNode.ch !== "∫" : baseNode.limits)
  const base = layoutNode(baseNode, s)
  const sup = n.sup ? layoutNode(n.sup, ss) : undefined
  const sub = n.sub ? layoutNode(n.sub, ss) : undefined
  const out = empty(base.cls)
  if (limits) {
    const w = Math.max(base.w, sup?.w ?? 0, sub?.w ?? 0)
    add(out, base, Math.floor((w - base.w) / 2), 0)
    // Rule 13a: the kern above the nucleus is max(xi9, xi11 - depth of the limit),
    // and below it max(xi10, xi12 - height of the limit); cmex10, in pixels.
    if (sup)
      add(out, sup, Math.floor((w - sup.w) / 2), base.a + sup.d + Math.round(Math.max(XI9, XI11 - sup.d / PX) * PX))
    if (sub)
      add(out, sub, Math.floor((w - sub.w) / 2), -(base.d + sub.a + Math.round(Math.max(XI10, XI12 - sub.a / PX) * PX)))
    out.w = w
    return out
  }
  add(out, base, 0, 0)
  const small = s === "s"
  const x = base.w + (isOp && baseNode.t === "op" && baseNode.ch === "∫" ? 0 : 1)
  // Appendix G rule 18, at 11 pixels to the em (cmsy10, and cmsy7 inside a script).
  // 18a: a lone character has no drop; any other nucleus drops its scripts by its
  // own height less sup_drop and depth plus sub_drop, taken at script size.
  const lone = baseNode.t === "sym"
  let u = lone ? 0 : base.a - (small ? 2 : 3)
  let v = lone ? 0 : base.d + 1
  const SUP = small ? 3 : s === "d" ? 5 : 4 // sup2 (sup1 in display)
  const SUB1 = small ? 1 : 2
  const SUB2 = small ? 2 : 3
  const XQUARTER = 1 // a quarter of the x-height
  if (sup && !sub)
    u = Math.max(u, SUP, sup.d + XQUARTER) // 18c
  else if (sub && !sup)
    v = Math.max(v, SUB1, sub.a - Math.round(0.8 * 4.74)) // 18b
  else if (sup && sub) {
    // 18d and 18e: keep two pixels (4 theta) between the scripts, then the
    // superscript's foot at least four fifths of an x-height up.
    u = Math.max(u, SUP, sup.d + XQUARTER)
    v = Math.max(v, SUB2)
    const clear = u - sup.d - (sub.a - v)
    if (clear < 2) v += 2 - clear
    const psi = Math.round(0.8 * 4.74) - (u - sup.d)
    if (psi > 0) {
      u += psi
      v -= psi
    }
  }
  if (sup) add(out, sup, x, u)
  if (sub) add(out, sub, x, -v)
  out.w = Math.max(base.w, x + Math.max(sup?.w ?? 0, sub?.w ?? 0))
  return out
}

/**
 * Appendix G rule 15. Display style takes num1 and denom1, text and script
 * style num2 and denom2 (script from cmsy7). The pixel axis is the middle of
 * the "=" row, 0.75 px above TeX's, so each shift is TeX's distance from the
 * axis added to the pixel axis, then rounded to a row. Rule 15d then keeps a
 * clearance of 3 theta (display) or theta between the bar and the ink.
 */
function frac(n: Extract<Node, { t: "frac" }>, s: Style): Box {
  const es: Style = n.size ?? s
  const inner = smaller(es)
  const num = layoutNode(n.num, inner)
  const den = layoutNode(n.den, inner)
  const ax = axisOf(es)
  const p = FRAC_PT[es]
  const centre = ax + 0.5
  const phi = (es === "d" ? 3 : 1) * THETA_PT * PX
  const up = (x: number) => Math.ceil(x - 1e-9)
  const u = Math.max(Math.round(centre + (p.num - p.axis) * PX), up(num.d + ax + 1 + phi))
  const v = Math.max(Math.round((p.den + p.axis) * PX - centre), up(den.a + phi - ax))
  const w = Math.max(num.w, den.w) + 2
  const out = empty("inner")
  out.bars.push({ x: 0, y: ax, w, h: 1 })
  out.w = w
  out.a = ax + 1
  out.d = 0
  add(out, num, Math.floor((w - num.w) / 2), u)
  add(out, den, Math.floor((w - den.w) / 2), -v)
  return out
}

/**
 * Appendix G rule 11. The bar clears the body by psi = theta + phi/4, where phi
 * is the x-height in display and theta otherwise; one row at least.
 */
function sqrtBox(n: Extract<Node, { t: "sqrt" }>, s: Style): Box {
  const body = layoutNode(n.body, s)
  const phi = s === "d" ? XHEIGHT_PT : THETA_PT
  const psi = Math.max(1, Math.round((THETA_PT + phi / 4) * PX))
  const a = body.a + psi - 1
  const d = Math.max(body.d, 0)
  const barRow = a + 1
  const h = barRow + d + 1
  const sign = radical(h, barRow)
  const out = empty("ord")
  add(out, glyphBox(sign, "ord"), 0, 0)
  add(out, body, sign.w + 1, 0)
  out.bars.push({ x: sign.w - 1, y: barRow, w: body.w + 3, h: 1 })
  out.w = sign.w + 2 + body.w
  out.a = barRow + 1
  return out
}

function accentBox(n: Extract<Node, { t: "accent" }>, s: Style): Box {
  const base = layoutNode(n.base, s)
  const out = empty(base.cls)
  add(out, base, 0, 0)
  // Italic letters lean right, so their accent sits one pixel right of centre.
  const lean = n.base.t === "sym" && /^[a-zA-Z]$/.test(n.base.ch) && !n.base.upright ? 1 : 0
  const wide = n.kind === "overline" || n.kind === "underline" || n.kind === "widehat"
  const g = accentGlyph(n.kind, wide ? base.w : Math.min(base.w, 5))
  if (!g) return out
  const top = Math.max(base.a, s === "s" ? 3 : 5)
  if (n.kind === "underline") add(out, glyphBox({ ...g, top: -base.d - 2 + g.h - 1 }, "ord"), 0, 0)
  else add(out, glyphBox({ ...g, top: top + g.h }, "ord"), wide ? 0 : Math.floor((base.w - g.w) / 2) + lean, 0)
  return out
}

function delimGlyph(ch: string, a: number, d: number, s: Style): Glyph | undefined {
  if (!ch) return undefined
  const ax = axisOf(s)
  const small = s === "s" ? SCRIPT_GLYPHS[ch] : undefined
  const one = small ?? TEXT[ch]
  // Rule 19 with plain TeX's delimiter factor and 5 pt shortfall.
  const centre = ax + 0.5
  const delta = Math.max(a - centre, d + centre)
  const minimum = Math.max(2 * delta * 0.901, 2 * delta - 5 * PX)
  if (one && one.h >= minimum) return one
  // Smallest odd height that meets the minimum, centred on the axis row.
  const half = Math.ceil((minimum - 1) / 2)
  return delimiter(ch, 2 * half + 1, ax + half) ?? one
}

function delimBox(left: string, right: string, body: Box, s: Style): Box {
  const out = empty("inner")
  let x = 0
  const l = delimGlyph(left, body.a, body.d, s)
  if (l) {
    add(out, glyphBox(l, "open"), 0, 0)
    x = l.w + 1
  }
  add(out, body, x, 0)
  x += body.w
  const r = delimGlyph(right, body.a, body.d, s)
  if (r) {
    add(out, glyphBox(r, "close"), x + 1, 0)
    x += 1 + r.w
  }
  out.w = x
  return out
}

function arrayBox(n: Extract<Node, { t: "array" }>, s: Style): Box {
  const cells = n.rows.map((r) =>
    r.map((c) => {
      return layoutNode(c, s === "d" ? "t" : s)
    }),
  )
  const cols = Math.max(...cells.map((r) => r.length))
  const colW = Array.from({ length: cols }, (_, j) => Math.max(0, ...cells.map((r) => r[j]?.w ?? 0)))
  const rowGap = 2
  // About 0.75em between columns, so 0.9 and 0.1 read as two entries.
  const colGap = 8
  const out = empty("inner")
  // Rows stack downwards; each row's height is its tallest cell, at least a text line.
  const rowA = cells.map((r) => Math.max(7, ...r.map((c) => c.a)))
  const rowD = cells.map((r) => Math.max(2, ...r.map((c) => c.d)))
  const total = rowA.reduce((t, v, i) => t + v + rowD[i], 0) + rowGap * (cells.length - 1)
  // Centre the stack on the axis.
  const ax = axisOf(s)
  let top = ax + Math.ceil(total / 2)
  const body = empty("inner")
  cells.forEach((r, i) => {
    const base = top - rowA[i]
    let x = 0
    r.forEach((c, j) => {
      const al = n.align[j] ?? n.align[n.align.length - 1] ?? "c"
      const dx = al === "l" ? 0 : al === "r" ? colW[j] - c.w : Math.floor((colW[j] - c.w) / 2)
      add(body, c, x + dx, base + 1)
      x += colW[j] + (n.aligned && j % 2 === 0 ? 0 : colGap)
    })
    top -= rowA[i] + rowD[i] + rowGap
  })
  body.w =
    colW.reduce((t, v) => t + v, 0) + colW.slice(1).reduce((t, _, j) => t + (n.aligned && j % 2 === 0 ? 0 : colGap), 0)
  if (!n.left && !n.right) return body
  // A pixel of air inside the brackets.
  const padded = empty("inner")
  add(padded, body, 1, 0)
  padded.w = body.w + 2
  const box = delimBox(n.left, n.right, padded, s)
  add(out, box, 0, 0)
  return out
}

export function layoutNode(n: Node, s: Style): Box {
  switch (n.t) {
    case "sym":
      return symBox(n.ch, s, n.cls, n.upright)
    case "list": {
      const b = hlist(n.items, s)
      if (n.cls) b.cls = n.cls
      return b
    }
    case "accent":
      return accentBox(n, s)
    case "scripts":
      return scripts(n, s)
    case "frac":
      return frac(n, s)
    case "sqrt":
      return sqrtBox(n, s)
    case "op": {
      const g = s === "d" ? (bigOperator(n.ch, axisOf(s)) ?? TEXT[n.ch]) : TEXT[n.ch]
      return glyphBox(g, "op")
    }
    case "word":
      return wordBox(n.s, s, n.cls)
    case "delim":
      return delimBox(n.left, n.right, layoutNode(n.body, s), s)
    case "space":
      return { ...empty(), w: n.w }
    case "array":
      return arrayBox(n, s)
  }
}

/** Lay out a formula. Display style draws big operators large, with limits. */
export function layout(node: Node, display = false): Box {
  const box = layoutNode(node, display ? "d" : "t")
  // Every formula keeps at least a full text line, so inline ones share a baseline and height.
  box.a = Math.max(box.a, METRICS.cap + 1)
  box.d = Math.max(box.d, METRICS.desc)
  return box
}
