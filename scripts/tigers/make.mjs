/*
 * Makes the tiger as four of the kids draw it, cut into parts that the game moves:
 *
 *   node scripts/tigers/make.mjs            all of them
 *   node scripts/tigers/make.mjs real       only this one
 *
 * It writes assets/tigers/<kid's style>/<part>.webp, and where each part belongs to parts.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { chromium } from "@playwright/test"
import { drawPart, GPU, NAMES, TIGERS } from "./render.mjs"

const OUT = new URL("../../assets/tigers/", import.meta.url)
/** Pixels of a file for each of the drawing: as many as are seen when it is near. */
const RATIO = 0.8

const only = process.argv[2]
const browser = await chromium.launch(GPU)
const page = await browser.newPage()

const file = new URL("parts.json", OUT)
const known = (() => {
  try {
    return JSON.parse(readFileSync(file, "utf8"))
  } catch {
    return {}
  }
})()
for (const [style, art] of Object.entries(TIGERS)) {
  if (only && style !== only) continue
  mkdirSync(new URL(`${style}/`, OUT), { recursive: true })
  const parts = {}
  for (const name of NAMES) {
    const { at, url } = await drawPart(page, style, name, RATIO)
    writeFileSync(
      new URL(`${style}/${name}.webp`, OUT),
      Buffer.from(url.split(",")[1], "base64"),
    )
    parts[name] = at
  }
  const { joints, ground, middle, scale } = art
  /** Where each leg ends: seen from nearer the front, not all are as low. */
  const feet = art.feet ?? {
    nearFront: ground,
    farFront: ground,
    nearHind: ground,
    farHind: ground,
  }
  known[style] = { joints, ground, middle, scale, parts, feet }
}
writeFileSync(file, `${JSON.stringify({ ratio: RATIO, ...known }, null, 2)}\n`)
await browser.close()
