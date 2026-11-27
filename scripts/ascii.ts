// Print formulas as ASCII art: node scripts/ascii.ts '\frac{a}{b}' [--display]
import { render, type Bitmap } from "../src/index.ts"

export function ascii(b: Bitmap): string {
  const out: string[] = []
  for (let y = 0; y < b.h; y++) {
    let s = ""
    for (let x = 0; x < b.w; x++) s += b.bits[y * b.w + x] ? "#" : "."
    out.push(s + (y === b.h - b.depth - 1 ? "  <" : ""))
  }
  return out.join("\n")
}

if (import.meta.main) {
  const display = process.argv.includes("--display")
  for (const tex of process.argv.slice(2).filter((a) => a !== "--display")) {
    const r = render(tex, { display })
    console.log(tex, r.ok ? "" : "UNSUPPORTED " + r.unsupported.join(", "))
    if (r.bitmap) console.log(ascii(r.bitmap))
  }
}
