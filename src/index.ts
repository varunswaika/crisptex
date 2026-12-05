/**
 * TeX in, pixel art out.
 *
 *   toSvg("\\delta(q,a)=(q',b,R)", { scale: 3 })
 *
 * Every formula is laid out on one integer grid (caps are 7 pixels tall,
 * scripts 5) and drawn at a whole-number scale, so edges stay crisp.
 */
import katex from "katex"
import { layout, type Box } from "./layout.ts"
import { parse, MACROS } from "./parse.ts"

export { layout, layoutNode, gap, COMMANDS, type Box, type Cls, type Node } from "./layout.ts"
export { parse, MACROS } from "./parse.ts"
export { TEXT, SCRIPT_GLYPHS, METRICS, type Glyph } from "./glyphs.ts"

export interface Options {
  /** Display style: big operators drawn large, with limits above and below. */
  display?: boolean
  /** Screen pixels per art pixel. Rounded to a whole number. Default 3. */
  scale?: number
  /** Extra macros, merged over the built-in ones. */
  macros?: Record<string, string>
}

/** A laid-out formula as a grid of on/off pixels. */
export interface Bitmap {
  w: number
  h: number
  /** Rows of the grid below the baseline; set vertical-align to -depth. */
  depth: number
  /** Row-major, 1 for ink. */
  bits: Uint8Array
}

export interface Rendered {
  /** True when every command was drawn in pixels. */
  ok: boolean
  /** Commands or constructs the pixel layout could not draw. */
  unsupported: string[]
  bitmap?: Bitmap
}

/** Box to bitmap. Rows in the box count up from the baseline. */
export function rasterize(box: Box): Bitmap {
  const w = Math.max(1, box.w)
  const h = box.a + box.d
  const bits = new Uint8Array(w * h)
  const set = (x: number, row: number) => {
    const y = box.a - 1 - row
    if (x >= 0 && x < w && y >= 0 && y < h) bits[y * w + x] = 1
  }
  for (const p of box.glyphs) {
    p.g.rows.forEach((r, i) =>
      r.forEach((on, j) => {
        if (on) set(p.x + j, p.y + p.g.top - i)
      }),
    )
  }
  for (const b of box.bars) for (let i = 0; i < b.h; i++) for (let j = 0; j < b.w; j++) set(b.x + j, b.y - i)
  return { w, h, depth: box.d, bits }
}

/** Lay out TeX in pixels. Fails softly: `ok` is false when something is unsupported. */
export function render(tex: string, opts: Options = {}): Rendered {
  let parsed
  try {
    parsed = parse(tex, opts.macros)
  } catch (e) {
    return { ok: false, unsupported: [(e as Error).message] }
  }
  const bitmap = rasterize(layout(parsed.node, opts.display))
  return { ok: parsed.unsupported.length === 0, unsupported: parsed.unsupported, bitmap }
}

const scaleOf = (s: number | undefined) => Math.max(1, Math.round(s ?? 3))

/** One SVG path of horizontal runs, so adjacent pixels never show seams. */
export function bitmapPath(b: Bitmap): string {
  let d = ""
  for (let y = 0; y < b.h; y++) {
    let x = 0
    while (x < b.w) {
      if (!b.bits[y * b.w + x]) {
        x++
        continue
      }
      const x0 = x
      while (x < b.w && b.bits[y * b.w + x]) x++
      d += `M${x0} ${y}h${x - x0}v1h${x0 - x}z`
    }
  }
  return d
}

/** A bare SVG element: ink is currentColor, sized to the whole-pixel scale. */
export function bitmapSvg(b: Bitmap, scale = 3): string {
  const k = scaleOf(scale)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${b.w * k}" height="${b.h * k}" viewBox="0 0 ${b.w} ${b.h}" ` +
    `shape-rendering="crispEdges" fill="currentColor" aria-hidden="true" focusable="false" ` +
    `style="vertical-align:${-b.depth * k}px;overflow:visible">` +
    `<path d="${bitmapPath(b)}"/></svg>`
  )
}

/** Draw a bitmap onto a 2D canvas at (x, y), top-left, in the current fill style. */
export function drawBitmap(
  ctx: { fillRect(x: number, y: number, w: number, h: number): void },
  b: Bitmap,
  x = 0,
  y = 0,
  scale = 1,
) {
  const k = scaleOf(scale)
  for (let r = 0; r < b.h; r++) {
    let c = 0
    while (c < b.w) {
      if (!b.bits[r * b.w + c]) {
        c++
        continue
      }
      const c0 = c
      while (c < b.w && b.bits[r * b.w + c]) c++
      ctx.fillRect(x + c0 * k, y + r * k, (c - c0) * k, k)
    }
  }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/** MathML for screen readers, from KaTeX. */
export function mathml(tex: string, opts: Options = {}): string {
  return katex.renderToString(tex, {
    output: "mathml",
    displayMode: !!opts.display,
    throwOnError: false,
    strict: "ignore",
    macros: { ...MACROS, ...opts.macros },
  })
}

const warned = new Set<string>()
const isDev = () => {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } }
  return g.process?.env?.NODE_ENV !== "production"
}

/**
 * A complete, accessible formula as an HTML string:
 * - the pixel SVG, hidden from screen readers;
 * - KaTeX's MathML, read aloud instead;
 * - the TeX source as transparent text over the pixels, so copying gives the TeX.
 *
 * When a command cannot be drawn in pixels, the whole formula falls back to
 * KaTeX's normal HTML, and a warning lists what was missing (outside production).
 */
export function toHtml(tex: string, opts: Options = {}): string {
  const r = render(tex, opts)
  const tag = opts.display ? "div" : "span"
  if (!r.ok || !r.bitmap) {
    const key = r.unsupported.join(", ")
    if (isDev() && !warned.has(tex)) {
      warned.add(tex)
      console.warn(`[crisptex] KaTeX fallback for ${JSON.stringify(tex)}: unsupported ${key}`)
    }
    const html = katex.renderToString(tex, {
      displayMode: !!opts.display,
      throwOnError: false,
      strict: "ignore",
      output: "htmlAndMathml",
      macros: { ...MACROS, ...opts.macros },
    })
    return `<${tag} class="pxm pxm-fallback" data-unsupported="${esc(key)}">${html}</${tag}>`
  }
  const k = scaleOf(opts.scale)
  const b = r.bitmap
  const src = opts.display ? `$$${tex}$$` : `$${tex}$`
  return (
    `<${tag} class="pxm${opts.display ? " pxm-display" : ""}" style="${STYLE_WRAP}${opts.display ? STYLE_DISPLAY : ""}">` +
    bitmapSvg(b, k) +
    `<span class="pxm-mathml" style="${STYLE_SR}">${mathml(tex, opts)}</span>` +
    `<span class="pxm-tex" aria-hidden="true" style="${STYLE_COPY}">${esc(src)}</span>` +
    `</${tag}>`
  )
}

/** Shorthand for an inline or display SVG with no wrapper. */
export function toSvg(tex: string, opts: Options = {}): string {
  const r = render(tex, opts)
  if (!r.bitmap) throw new Error(r.unsupported.join(", "))
  return bitmapSvg(r.bitmap, opts.scale)
}

// Inline styles keep the output self-contained (no stylesheet to load).
const STYLE_WRAP = "position:relative;display:inline-block;line-height:0;white-space:nowrap;"
const STYLE_DISPLAY = "display:block;text-align:center;margin:1em 0;"
// Visually hidden but read by screen readers.
const STYLE_SR =
  "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;user-select:none;-webkit-user-select:none;"
// Transparent, selectable text laid over the pixels: selecting the formula copies its TeX.
const STYLE_COPY =
  "position:absolute;inset:0;color:transparent;overflow:hidden;font-size:1px;line-height:1px;white-space:pre;user-select:all;-webkit-user-select:all;"
