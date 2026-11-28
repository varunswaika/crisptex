import { test } from "node:test"
import assert from "node:assert/strict"
import { unified } from "unified"
import remarkParse from "remark-parse"
import remarkMath from "remark-math"
import remarkRehype from "remark-rehype"
import rehypeStringify from "rehype-stringify"
import remarkPixelMath from "../src/remark.ts"

const run = async (md: string, opts = {}, data: Record<string, unknown> = {}) => {
  const file = { value: md, data } as never
  return String(
    await unified()
      .use(remarkParse)
      .use(remarkMath)
      .use(remarkPixelMath, opts)
      .use(remarkRehype)
      .use(rehypeStringify)
      .process(file),
  )
}

test("$$pixel blocks become pixels; other maths is left for KaTeX", async () => {
  const html = await run("Inline $x^2$.\n\n$$pixel\n\\delta(q,a)\n$$\n\n$$\ny = 1\n$$\n")
  assert.match(html, /class="pxm pxm-display"/)
  assert.match(html, /<svg[^>]*shape-rendering="crispEdges"/)
  assert.equal((html.match(/class="pxm[ "]/g) ?? []).length, 1)
  assert.match(html, /language-math math-inline/)
  assert.match(html, /language-math math-display/)
})

test("frontmatter flag draws every formula, inline too", async () => {
  const html = await run("Inline $x^2$ and\n\n$$\ny = 1\n$$\n", {}, { astro: { frontmatter: { pixelMath: true } } })
  assert.equal((html.match(/class="pxm[ "]/g) ?? []).length, 2)
})

test("unsupported formulas stay as maths", async () => {
  const warn = console.warn
  console.warn = () => {}
  try {
    const html = await run("$$pixel\n\\binom{n}{k}\n$$\n")
    assert.ok(!html.includes('class="pxm'))
    assert.match(html, /math-display/)
  } finally {
    console.warn = warn
  }
})
