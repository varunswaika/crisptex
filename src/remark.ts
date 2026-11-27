/**
 * remark plugin: draw chosen maths in pixels. Use after remark-math.
 *
 * Opt in per block, with `pixel` after the opening fence:
 *
 *   $$pixel
 *   \delta(q, a) = (q', b, R)
 *   $$
 *
 * or for a whole file, with `pixelMath: true` in its frontmatter (inline
 * maths included), or for everything with `{ all: true }`.
 * Formulas it cannot draw are left alone for rehype-katex.
 */
import { fromHtmlIsomorphic } from "hast-util-from-html-isomorphic"
import { visit } from "unist-util-visit"
import { toHtml, type Options } from "./index.ts"

export interface RemarkPixelMathOptions extends Omit<Options, "display"> {
  /** Draw every formula in pixels, not just the opted-in ones. */
  all?: boolean
  /** Frontmatter key that opts a whole file in. Default "pixelMath". */
  flag?: string
}

type MathNode = { type: "math" | "inlineMath"; value: string; meta?: string | null; data?: Record<string, unknown> }
type VFileLike = { data: Record<string, any> }

function fileFlag(file: VFileLike, key: string): boolean {
  const d = file.data
  return !!(d.astro?.frontmatter?.[key] ?? d.frontmatter?.[key] ?? d.matter?.[key])
}

export default function remarkPixelMath(options: RemarkPixelMathOptions = {}) {
  const { all = false, flag = "pixelMath", ...opts } = options
  return (tree: any, file: VFileLike) => {
    const whole = all || fileFlag(file, flag)
    visit(tree, ["math", "inlineMath"], (node: MathNode, index, parent: any) => {
      const display = node.type === "math"
      const meta = (node.meta ?? "").trim().split(/\s+/)
      if (!whole && !(display && meta.includes("pixel"))) return
      if (meta.includes("katex")) return
      // Formulas the pixels cannot draw stay as maths, for rehype-katex (toHtml logs why).
      const html = toHtml(node.value, { ...opts, display })
      if (html.includes("pxm-fallback")) return
      const root = fromHtmlIsomorphic(html, { fragment: true })
      const el = root.children[0] as { tagName: string; properties: object; children: unknown[] }
      parent.children[index!] = {
        type: "pixelMath",
        value: node.value,
        data: { hName: el.tagName, hProperties: el.properties, hChildren: el.children },
      }
    })
  }
}
