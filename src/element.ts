/**
 * A custom element, for plain HTML.
 *
 *   <script type="module">import "PACKAGE/element"</script>
 *   <crisp-tex>\delta(q,a)=(q',b,R)</crisp-tex>
 *   <crisp-tex display scale="4" tex="\sum_{i=1}^n i"></crisp-tex>
 */
import { toHtml } from "./index.ts"

const Base = (globalThis.HTMLElement ?? class {}) as typeof HTMLElement

export class CrispTexElement extends Base {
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

if (globalThis.customElements && !customElements.get("crisp-tex")) customElements.define("crisp-tex", CrispTexElement)
