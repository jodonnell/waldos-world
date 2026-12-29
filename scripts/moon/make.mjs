/*
 * Paints the moon, with watercolor and a pen:
 *
 *   node scripts/moon/make.mjs
 *
 * It writes assets/moon/: the sky, the hills, the dust of the ground and how the paint floods in,
 * and all that stands or flies about on one sheet, with where each is on it in things.json. The
 * house that fights is on another one, in pieces: house.webp and house.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"
import { chromium } from "@playwright/test"

const OUT = new URL("../../assets/moon/", import.meta.url)
const HERE = "http://moon.localhost/"
/** The game's own brush. */
const BRUSH = new URL("../../src/draw/paint/brush.ts", import.meta.url)

const browser = await chromium.launch({
  args: ["--use-angle=metal", "--enable-gpu"],
})
const page = await browser.newPage()
page.on("pageerror", (error) => console.error(error.message))
await page.route(`${HERE}**`, (route) => {
  const name = new URL(route.request().url()).pathname.slice(1)
  if (!name) {
    const body = `<script type="module" src="/page.mjs"></script>`
    return route.fulfill({ contentType: "text/html", body })
  }
  const body = name.endsWith("brush.ts")
    ? stripTypeScriptTypes(readFileSync(BRUSH, "utf8"))
    : readFileSync(new URL(name, import.meta.url), "utf8")
  return route.fulfill({ contentType: "text/javascript", body })
})
await page.goto(HERE)
await page.waitForFunction(() => window.paintAll)
const { pictures, places } = await page.evaluate(() => window.paintAll())
mkdirSync(OUT, { recursive: true })
for (const [name, url] of Object.entries(pictures)) {
  const bytes = Buffer.from(url.split(",")[1], "base64")
  writeFileSync(new URL(`${name}.webp`, OUT), bytes)
}
for (const [name, each] of Object.entries(places)) {
  writeFileSync(new URL(`${name}.json`, OUT), `${JSON.stringify(each)}\n`)
}
await browser.close()
