/**
 * A custom element, for plain HTML.
 *
 *   <script type="module">import "PACKAGE/element"</script>
 *   <pixel-math>\delta(q,a)=(q',b,R)</pixel-math>
 *   <pixel-math display scale="4" tex="\sum_{i=1}^n i"></pixel-math>
 */
import { toHtml } from "./index.ts"

const Base = (globalThis.HTMLElement ?? class {}) as typeof HTMLElement

export class PixelMathElement extends Base {
  static observedAttributes = ["tex", "display", "scale"]
  #source: string | undefined

  connectedCallback() {
    this.#source ??= this.getAttribute("tex") ?? this.textContent ?? ""
    this.#draw()
  }

  attributeChangedCallback(name: string) {
    if (name === "tex") this.#source = this.getAttribute("tex") ?? ""
    if (this.isConnected) this.#draw()
  }

  #draw() {
    const scale = Number(this.getAttribute("scale")) || undefined
    this.innerHTML = toHtml(this.#source ?? "", { display: this.hasAttribute("display"), scale })
  }
}

if (globalThis.customElements && !customElements.get("pixel-math")) customElements.define("pixel-math", PixelMathElement)
