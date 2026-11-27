import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { render } from "../src/index.ts"
import { ascii } from "../scripts/ascii.ts"
import { GOLDEN } from "./golden.ts"

const dir = new URL("./snapshots/", import.meta.url)
const update = !!process.env.UPDATE

for (const [name, tex, display] of GOLDEN) {
  test(`golden: ${name}`, () => {
    const r = render(tex, { display })
    assert.deepEqual(r.unsupported, [], `unsupported in ${tex}`)
    const art = `${tex}\n\n${ascii(r.bitmap!)}\n`
    const file = new URL(`${name}.txt`, dir)
    if (update || !existsSync(file)) {
      mkdirSync(dir, { recursive: true })
      writeFileSync(file, art)
      return
    }
    assert.equal(art, readFileSync(file, "utf8"), `snapshot changed: ${name} (UPDATE=1 to accept)`)
  })
}
