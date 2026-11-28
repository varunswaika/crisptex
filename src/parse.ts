/**
 * TeX to a layout tree, through KaTeX's own parser (`katex.__parse`), so the
 * input is exactly the TeX that KaTeX accepts. Anything the pixel layout
 * cannot draw is listed in `unsupported`; the renderers then fall back to
 * KaTeX for that formula.
 */
import katex from "katex"
import { CAL_OF } from "./glyphs.ts"
import { BB, BIG, COMMANDS, type Cls, type Node } from "./layout.ts"

/** Macros every formula can use: the theory-of-computation symbols. */
export const MACROS: Record<string, string> = {
  "\\blank": "\\sqcup",
  "\\head": "\\blacktriangledown",
  "\\Lmove": "\\blacktriangleleft",
  "\\Rmove": "\\blacktriangleright",
  "\\qacc": "q_{\\text{acc}}",
  "\\qrej": "q_{\\text{rej}}",
  "\\qstart": "q_0",
  "\\G": "\\mathbf{G}",
  "\\F": "\\mathbf{F}",
  "\\X": "\\mathbf{X}",
  "\\U": "\\mathbin{\\mathbf{U}}",
  "\\E": "\\mathbb{E}",
}

export interface Parsed {
  node: Node
  /** Commands or node types the pixel layout cannot draw. */
  unsupported: string[]
}

// KaTeX's parse tree is internal and untyped; read it loosely.
type K = { type: string; [k: string]: any }
type KatexInternal = { __parse(tex: string, opts: object): K[] }

const FAMILY: Record<string, Cls> = {
  bin: "bin",
  rel: "rel",
  open: "open",
  close: "close",
  punct: "punct",
  inner: "inner",
}
const MCLASS: Record<string, Cls> = {
  mord: "ord",
  mbin: "bin",
  mrel: "rel",
  mopen: "open",
  mclose: "close",
  mpunct: "punct",
  minner: "inner",
  mop: "op",
}

/** One symbol from KaTeX's name for it: "\\delta", "x", "\\{". */
export function symbolOf(text: string): string | undefined {
  if (!text.startsWith("\\")) return text === "-" ? "−" : text === "*" ? "∗" : text
  const c = COMMANDS[text.slice(1)]
  return c === undefined || c === "" ? undefined : c
}

/** Pixels for a TeX length: 1em is 11 pixels, 18mu make an em. */
function px(dim: { number: number; unit: string }): number {
  const em =
    dim.unit === "mu"
      ? dim.number / 18
      : dim.unit === "em"
        ? dim.number
        : dim.unit === "ex"
          ? dim.number * 0.45
          : dim.number / 10
  return Math.round(em * 11)
}

export function parse(tex: string, macros: Record<string, string> = {}): Parsed {
  const unsupported = new Set<string>()
  const tree = (katex as unknown as KatexInternal).__parse(tex, {
    strict: "ignore",
    macros: { ...MACROS, ...macros },
    throwOnError: true,
  })

  const list = (items: K[] | undefined, cls?: Cls): Node => {
    const out = (items ?? []).map(conv).filter((n): n is Node => !!n)
    if (out.length === 1 && !cls) return out[0]
    return { t: "list", items: out, cls }
  }

  const word = (n: K | K[]): string => {
    const items = Array.isArray(n) ? n : n.type === "ordgroup" ? n.body : [n]
    let s = ""
    for (const it of items) {
      if (it.type === "spacing") s += " "
      // Text keeps its characters as typed: a hyphen stays a hyphen.
      else if (it.type === "textord" || it.type === "mathord")
        s += it.text.startsWith("\\") ? (symbolOf(it.text) ?? (unsupported.add(it.text), "?")) : it.text
      else if (it.type === "ordgroup" || it.type === "text" || it.type === "font") s += word(it.body)
      else unsupported.add(it.type)
    }
    return s
  }

  function sym(text: string, cls: Cls, upright = false): Node | undefined {
    const ch = symbolOf(text)
    if (ch === undefined) {
      unsupported.add(text)
      return undefined
    }
    if (BIG.has(ch)) return { t: "op", ch }
    return { t: "sym", ch, cls, upright }
  }

  function font(f: string, body: K): Node | undefined {
    const items: K[] = body.type === "ordgroup" ? body.body : [body]
    const letters = (map: (c: string) => string | undefined): Node =>
      list(
        items.map((it) => {
          const c = it.text && map(it.text)
          return c ? ({ type: "__sym", ch: c } as K) : it
        }),
      )
    switch (f) {
      case "mathbb":
        return letters((c) => BB[c])
      case "mathcal":
      case "mathscr":
        return letters((c) => CAL_OF[c])
      case "mathrm":
      case "mathbf":
      case "mathsf":
      case "mathtt":
      case "textrm":
      case "textbf":
      case "boldsymbol":
        return items.every((it) => it.type === "mathord" || it.type === "textord" || it.type === "spacing")
          ? { t: "word", s: word(items), cls: "ord" }
          : list(items)
      case "mathit":
      case "mathnormal":
        return list(items)
    }
    unsupported.add("\\" + f)
    return list(items)
  }

  function conv(n: K): Node | undefined {
    switch (n.type) {
      case "__sym":
        return { t: "sym", ch: n.ch, cls: "ord", upright: true }
      case "mathord":
        return sym(n.text, "ord")
      case "textord":
        return sym(n.text, "ord", true)
      case "atom":
        return sym(n.text, FAMILY[n.family] ?? "ord", true)
      case "spacing":
        return n.text === "\\allowbreak" || n.text === "\\nobreak" ? undefined : { t: "space", w: 3 }
      case "kern":
        // A negative kern may close the one-pixel gap between glyphs, never overlap them.
        return { t: "space", w: Math.max(-1, px(n.dimension)) }
      case "ordgroup":
        return list(n.body)
      case "styling":
      case "sizing":
      case "color":
        return list(n.body)
      case "htmlmathml":
        return list(n.mathml)
      case "mathchoice":
        return list(n.text)
      case "mclass":
        return list(n.body, MCLASS[n.mclass] ?? "ord")
      case "text":
        return { t: "word", s: word(n.body), cls: "ord" }
      case "font":
        return font(n.font.replace(/^\\/, ""), n.body)
      case "supsub":
        return {
          t: "scripts",
          base: (n.base && conv(n.base)) ?? { t: "list", items: [] },
          sup: n.sup ? conv(n.sup) : undefined,
          sub: n.sub ? conv(n.sub) : undefined,
        }
      case "genfrac":
        if (!n.hasBarLine) {
          unsupported.add("\\binom")
          return undefined
        }
        return {
          t: "frac",
          num: conv(n.numer)!,
          den: conv(n.denom)!,
          size: n.size === "display" ? "d" : n.size === "text" ? "t" : undefined,
        }
      case "sqrt":
        if (n.index) unsupported.add("\\sqrt[n]")
        return { t: "sqrt", body: conv(n.body)! }
      case "op":
        if (n.symbol) return sym(n.name, "op")
        if (n.name) return { t: "word", s: n.name.replace(/^\\/, ""), cls: "op", limits: n.limits }
        return { t: "word", s: word(n.body), cls: "op", limits: n.limits }
      case "operatorname":
        return { t: "word", s: word(n.body), cls: "op", limits: n.limits }
      case "leftright":
      case "middle": {
        const left = n.left === "." ? "" : symbolOf(n.left)
        const right = n.right === "." ? "" : symbolOf(n.right)
        if (left === undefined || right === undefined) unsupported.add(`${n.left} ${n.right}`)
        const body = list(n.body)
        if (body.t === "array" && !body.left && !body.right) return { ...body, left: left ?? "", right: right ?? "" }
        return { t: "delim", left: left ?? "", right: right ?? "", body }
      }
      case "array": {
        const align = (n.cols ?? [])
          .filter((c: K) => c.type === "align")
          .map((c: K) => c.align)
          .join("")
        const rows: Node[][] = n.body.map((r: K[]) => r.map((c) => conv(c) ?? { t: "list", items: [] }))
        if (n.hLinesBeforeRow?.some((l: unknown[]) => l.length)) unsupported.add("\\hline")
        return { t: "array", rows, left: "", right: "", align: align || "c", aligned: n.colSeparationType === "align" }
      }
      case "accent":
        return { t: "accent", kind: n.label.replace(/^\\/, ""), base: conv(n.base)! }
      case "overline":
        return { t: "accent", kind: "overline", base: conv(n.body)! }
      case "underline":
        return { t: "accent", kind: "underline", base: conv(n.body)! }
      case "delimsizing":
        return sym(n.delim, MCLASS[n.mclass] ?? "ord", true)
      case "cr":
        return undefined
    }
    unsupported.add(n.type)
    return undefined
  }

  return { node: list(tree), unsupported: [...unsupported] }
}
