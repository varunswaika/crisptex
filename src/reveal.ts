/**
 * reveal.js plugin. Draws `<span class="crisp-tex">` and `<div class="crisp-tex">`
 * elements in pixels (div means display style), plus `$$pixel ... $$` in slide text.
 *
 *   import PixelMath from "PACKAGE/reveal"
 *   Reveal.initialize({ plugins: [PixelMath], pixelMath: { scale: 4 } })
 */
import { toHtml, type Options } from "./index.ts"

interface Deck {
  getRevealElement(): HTMLElement
  getConfig(): { pixelMath?: Omit<Options, "display"> }
}

export function renderIn(root: ParentNode, opts: Omit<Options, "display"> = {}) {
  for (const el of root.querySelectorAll<HTMLElement>(".crisp-tex:not([data-pxm-done])")) {
    const display = el.tagName === "DIV" || el.hasAttribute("data-display")
    el.innerHTML = toHtml(el.dataset.tex ?? el.textContent ?? "", { ...opts, display })
    el.dataset.pxmDone = ""
  }
  // $$pixel ... $$ written straight into slide markup.
  const walker = document.createTreeWalker(root as Node, NodeFilter.SHOW_TEXT)
  const hits: Text[] = []
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue?.includes("$$pixel")) hits.push(n as Text)
  for (const t of hits) {
    const span = document.createElement("span")
    span.innerHTML = (t.nodeValue ?? "")
      .replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)
      .replace(/\$\$pixel([\s\S]*?)\$\$/g, (_, tex: string) =>
        toHtml(tex.trim().replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"), {
          ...opts,
          display: true,
        }),
      )
    t.replaceWith(...span.childNodes)
  }
}

const PixelMath = () => ({
  id: "crisp-tex",
  init(deck: Deck) {
    renderIn(deck.getRevealElement(), deck.getConfig().pixelMath)
  },
})

export default PixelMath
