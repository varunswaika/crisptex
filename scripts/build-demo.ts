// Build the demo site into demo/dist, the README banner, and the command table in docs/usage.md.
// Run `npm run build` first.
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { BB, BIG, COMMANDS } from "../src/layout.ts"
import { bitmapPath, render } from "../src/index.ts"

const root = new URL("..", import.meta.url).pathname
const out = join(root, "demo/dist")
mkdirSync(join(out, "katex"), { recursive: true })
for (const f of readdirSync(join(root, "dist"))) if (f.endsWith(".js")) cpSync(join(root, "dist", f), join(out, f))
const katexDir = join(dirname(createRequire(import.meta.url).resolve("katex/package.json")), "dist")
for (const f of ["katex.mjs", "katex.min.css", "fonts"])
  cpSync(join(katexDir, f), join(out, "katex", f), { recursive: true })
cpSync(join(root, "demo/shell"), join(out, "shell"), { recursive: true })
// The page sits one level up in the source tree; in the built site its files are beside it.
writeFileSync(join(out, "index.html"), readFileSync(join(root, "demo/index.html"), "utf8").replaceAll("./dist/", "./"))

// Banner: the engine drawing itself, ink on cream, with a sunflower rule.
const art = render("\\text{TeX} \\to \\text{pixels}\\quad \\forall \\varepsilon > 0\; \\exists \\delta > 0").bitmap!
const pad = 6
const W = art.w + pad * 2
const H = art.h + pad * 2 + 3
const banner =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 4}" height="${H * 4}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" role="img" aria-label="TeX to pixels: for all epsilon greater than 0 there exists delta greater than 0">` +
  `<rect width="${W}" height="${H}" fill="#fffbf0"/>` +
  `<path transform="translate(${pad} ${pad})" fill="#3b2a1a" d="${bitmapPath(art)}"/>` +
  `<rect x="${pad}" y="${H - pad + 1}" width="${art.w}" height="1" fill="#ffd966"/>` +
  `</svg>\n`
mkdirSync(join(root, "docs"), { recursive: true })
writeFileSync(join(root, "docs/banner.svg"), banner)
cpSync(join(root, "docs"), join(out, "docs"), { recursive: true })

// Command table, generated so it never drifts from the code.
const byChar = new Map<string, string[]>()
for (const [name, ch] of Object.entries(COMMANDS))
  if (ch && /^[a-zA-Z]+$/.test(name)) byChar.set(ch, [...(byChar.get(ch) ?? []), `\\${name}`])
const cells = [...byChar].map(([ch, names]) => `${ch.replace("|", "\\|")} ${names.map((n) => "`" + n + "`").join(" ")}`)
const bb = Object.keys(BB)
  .map((c) => "`\\mathbb{" + c + "}`")
  .join(" ")
const table =
  `<!-- commands -->\n${cells.length} symbol commands, plus ${bb}, ${BIG.size} big operators with limits, and every ASCII letter, digit and sign.\n\n` +
  "| | | |\n|---|---|---|\n" +
  Array.from(
    { length: Math.ceil(cells.length / 3) },
    (_, i) => `| ${cells.slice(i * 3, i * 3 + 3).join(" | ")} |`,
  ).join("\n") +
  "\n<!-- /commands -->"
const usage = join(root, "docs/usage.md")
writeFileSync(usage, readFileSync(usage, "utf8").replace(/<!-- commands -->[\s\S]*<!-- \/commands -->/, table))
console.log("demo/dist, docs/banner.svg and the docs/usage.md table are up to date")
