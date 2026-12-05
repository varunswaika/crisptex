/**
 * Shapes drawn by rule on the pixel-maths grid, at any height: tall
 * delimiters, radicals and display-size big operators. Each returns a glyph
 * in the same form as glyphs.ts, so the layout treats them alike.
 */
import type { Glyph } from "./glyphs.ts"

function blank(w: number, h: number, top: number) {
  const rows = Array.from({ length: h }, () => Array<boolean>(w).fill(false))
  const set = (x: number, y: number) => {
    if (x >= 0 && x < w && y >= 0 && y < h) rows[y][x] = true
  }
  return { rows, set, glyph: (): Glyph => ({ rows, top, w, h }) }
}

function mirror(g: Glyph): Glyph {
  return { ...g, rows: g.rows.map((r) => [...r].reverse()) }
}

function flip(g: Glyph, top: number): Glyph {
  return { ...g, top, rows: [...g.rows].reverse() }
}

/** Width of a round bracket of h rows: the widest whose two curved ends take at most 60% of it. */
function parenWidth(h: number) {
  let w = 3
  while ((w + 1) * w <= 0.6 * h) w++
  return w
}

/** A delimiter `h` rows tall whose top row is `top`. */
export function delimiter(ch: string, h: number, top: number): Glyph | undefined {
  switch (ch) {
    case "(":
    case ")": {
      const w = parenWidth(h)
      const b = blank(w, h, top)
      let y = 0
      for (let i = 1; i < w; i++) {
        for (let k = 0; k < i; k++) {
          b.set(w - i, y)
          b.set(w - i, h - 1 - y)
          y++
        }
      }
      for (let yy = 0; yy < h; yy++) if (!b.rows[yy].some(Boolean)) b.set(0, yy)
      return ch === "(" ? b.glyph() : mirror(b.glyph())
    }
    case "[":
    case "]":
    case "⌊":
    case "⌋":
    case "⌈":
    case "⌉": {
      const b = blank(3, h, top)
      for (let y = 0; y < h; y++) b.set(0, y)
      if (ch === "[" || ch === "]" || ch === "⌈" || ch === "⌉") (b.set(1, 0), b.set(2, 0))
      if (ch === "[" || ch === "]" || ch === "⌊" || ch === "⌋") (b.set(1, h - 1), b.set(2, h - 1))
      return ch === "[" || ch === "⌊" || ch === "⌈" ? b.glyph() : mirror(b.glyph())
    }
    case "{":
    case "}": {
      const w = h >= 20 ? 5 : 4
      const b = blank(w, h, top)
      const mid = Math.floor((h - 1) / 2)
      const hook = w - 2
      for (let x = hook; x < w; x++) (b.set(x, 0), b.set(x, h - 1))
      for (let y = 1; y < h - 1; y++) if (y !== mid) b.set(hook - 1, y)
      for (let x = 0; x < hook - 1; x++) b.set(x, mid)
      return ch === "{" ? b.glyph() : mirror(b.glyph())
    }
    case "⟨":
    case "⟩": {
      const half = Math.floor((h - 1) / 2)
      const w = Math.ceil(half / 2) + 1
      const b = blank(w, h, top)
      for (let y = 0; y < h; y++) {
        const d = Math.abs(y - half)
        b.set(Math.min(w - 1, Math.round((d * (w - 1)) / half)), y)
      }
      return ch === "⟨" ? b.glyph() : mirror(b.glyph())
    }
    case "|":
    case "∣": {
      const b = blank(1, h, top)
      for (let y = 0; y < h; y++) b.set(0, y)
      return b.glyph()
    }
    case "‖": {
      const b = blank(3, h, top)
      for (let y = 0; y < h; y++) (b.set(0, y), b.set(2, y))
      return b.glyph()
    }
  }
  return undefined
}

/**
 * A radical sign whose bar is the top row and whose foot is h rows down.
 * The bar itself is drawn by the layout, over the radicand.
 */
export function radical(h: number, top: number): Glyph {
  const w = 4
  const b = blank(w, h, top)
  for (let y = 0; y < h - 1; y++) b.set(3, y)
  b.set(2, h - 1)
  b.set(1, h - 2)
  b.set(0, h - 3)
  b.set(3, 0)
  return b.glyph()
}

/**
 * Display-size big operators, centred on the axis: 15 rows (cmex10 draws
 * these 1.6 times its text size, 16 pt against 10 pt), the integral 19 rows
 * (22 pt against 11 pt).
 */
export function bigOperator(ch: string, axis: number): Glyph | undefined {
  const h = 15
  const top = axis + 7
  switch (ch) {
    case "∑": {
      const w = 9
      const b = blank(w, h, top)
      for (let x = 0; x < w; x++) (b.set(x, 0), b.set(x, h - 1))
      ;(b.set(w - 1, 1), b.set(w - 1, h - 2))
      ;(b.set(0, 1), b.set(0, h - 2))
      for (let i = 0; i <= 6; i++) {
        b.set(1 + i, 1 + i)
        b.set(1 + i, h - 2 - i)
      }
      return b.glyph()
    }
    case "∏": {
      const w = 9
      const b = blank(w, h, top)
      for (let x = 0; x < w; x++) b.set(x, 0)
      for (let y = 0; y < h; y++) (b.set(1, y), b.set(w - 2, y))
      ;(b.set(0, h - 1), b.set(2, h - 1), b.set(w - 1, h - 1), b.set(w - 3, h - 1))
      return b.glyph()
    }
    case "∫": {
      const tall = 19
      const b = blank(5, tall, axis + 9)
      ;(b.set(3, 0), b.set(4, 0))
      b.set(2, 1)
      for (let y = 1; y < tall - 1; y++) b.set(2, y)
      b.set(2, tall - 2)
      ;(b.set(0, tall - 1), b.set(1, tall - 1))
      return b.glyph()
    }
    case "⋃":
    case "⋂": {
      const w = 9
      const b = blank(w, h, top)
      for (let y = 0; y < h - 2; y++) (b.set(0, y), b.set(w - 1, y))
      ;(b.set(1, h - 2), b.set(w - 2, h - 2))
      for (let x = 2; x < w - 2; x++) b.set(x, h - 1)
      return ch === "⋃" ? b.glyph() : flip(b.glyph(), top)
    }
  }
  return undefined
}

/** An accent `w` pixels wide at most (bars take the full width). */
export function accentGlyph(kind: string, w: number): Glyph | undefined {
  const rows = (...r: string[]): Glyph => ({
    rows: r.map((s) => [...s].map((c) => c === "#")),
    top: 0,
    w: r[0].length,
    h: r.length,
  })
  switch (kind) {
    case "overline":
    case "underline":
      return rows("#".repeat(Math.max(1, w)))
    case "bar":
      return rows("#".repeat(Math.max(3, Math.min(w, 4))))
    case "hat":
    case "widehat":
      return w >= 5 ? rows("..#..", ".#.#.", "#...#") : rows(".#.", "#.#")
    case "check":
      return rows("#.#", ".#.")
    case "tilde":
    case "widetilde":
      return rows(".#.#", "#.#.")
    case "dot":
      return rows("#")
    case "ddot":
      return rows("#.#")
    case "vec":
      return rows("..#.", "####", "..#.")
    case "acute":
      return rows(".#", "#.")
    case "grave":
      return rows("#.", ".#")
    case "breve":
      return rows("#..#", ".##.")
  }
  return undefined
}
