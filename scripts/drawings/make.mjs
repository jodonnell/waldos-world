/*
 * Makes everything in the game as four of the kids draw it (see docs/cast.md):
 *
 *   node scripts/drawings/make.mjs            all four of them
 *   node scripts/drawings/make.mjs real       only this one
 *
 * All that a kid draws goes on one sheet, assets/drawings/<style>.webp, and <style>.json says what is
 * where on it. After that, drafts.mjs makes the worse versions, from before a kid has learned it. The realistic ones are worked out by the graphics card of a browser.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { chromium } from "@playwright/test"
import { abstract } from "./abstract.mjs"
import { abstractGuns } from "./abstract-guns.mjs"
import { abstractWorld } from "./abstract-world.mjs"
import { anime } from "./anime.mjs"
import { animeGuns } from "./anime-guns.mjs"
import { animeWorld } from "./anime-world.mjs"
import { drawReal } from "./real-render.mjs"
import { skeletons } from "./skeletons.mjs"
import { weird } from "./weird.mjs"
import { weirdGuns } from "./weird-guns.mjs"
import { weirdWorld } from "./weird-world.mjs"

const OUT = new URL("../../assets/drawings/", import.meta.url)
const FLAT = {
  anime: [anime, { ...animeWorld, ...animeGuns }],
  abstract: [abstract, { ...abstractWorld, ...abstractGuns }],
  weird: [weird, { ...weirdWorld, ...weirdGuns }],
}
const STYLES = [...Object.keys(FLAT), "real"]
/** The realistic ones are smoothed by this many samples each way. */
const SAMPLES = 3

/** Pixels for each of the drawing: enough for when it is seen from near. */
const ratioOf = (name, { scale }) =>
  name.startsWith("tree")
    ? 1.4
    : Math.min(1, scale * (name in anime.creatures ? 3 : 2.4))

/** In the browser: puts what is drawn on one sheet, without what is empty around it. */
const setUp = () => {
  const pieces = []
  window.keep = (source, name, part, ratio) => {
    const { width, height } = source
    const context = source.getContext("2d", { willReadFrequently: true })
    const { data } = context.getImageData(0, 0, width, height)
    let [left, top, right, bottom] = [width, height, 0, 0]
    for (let y = 0; y < height; y += 1)
      for (let x = 0; x < width; x += 1) {
        if (data[(y * width + x) * 4 + 3] < 6) continue
        left = Math.min(left, x)
        right = Math.max(right, x + 1)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y + 1)
      }
    if (right <= left) throw new Error(`${name} ${part} is empty`)
    pieces.push({
      source,
      name,
      part,
      ratio,
      left,
      top,
      wide: right - left,
      high: bottom - top,
    })
  }
  window.keepSvg = async (text, name, part, width, height, ratio) => {
    // A page forgives more than an image does, such as the same attribute twice.
    const holder = document.createElement("div")
    holder.innerHTML = text
    const image = new Image()
    const strict = new XMLSerializer().serializeToString(holder.firstChild)
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(strict)}`
    await image.decode()
    const canvas = document.createElement("canvas")
    Object.assign(canvas, {
      width: Math.round(width * ratio),
      height: Math.round(height * ratio),
    })
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height)
    window.keep(canvas, name, part, ratio)
  }
  window.pack = () => {
    const [WIDE, GAP] = [2048, 4]
    let [x, y, row] = [GAP, GAP, 0]
    for (const piece of pieces.toSorted((a, b) => b.high - a.high)) {
      if (x + piece.wide + GAP > WIDE) [x, y, row] = [GAP, y + row + GAP, 0]
      Object.assign(piece, { x, y })
      x += piece.wide + GAP
      row = Math.max(row, piece.high)
    }
    const sheet = document.createElement("canvas")
    Object.assign(sheet, { width: WIDE, height: y + row + GAP })
    const context = sheet.getContext("2d")
    const places = {}
    for (const {
      source,
      name,
      part,
      ratio,
      left,
      top,
      wide,
      high,
      x,
      y,
    } of pieces) {
      context.drawImage(source, left, top, wide, high, x, y, wide, high)
      places[name] ??= {}
      places[name][part] = {
        frame: [x, y, wide, high],
        at: [left / ratio, top / ratio],
        ratio,
      }
    }
    return { url: sheet.toDataURL("image/webp", 0.9), places }
  }
}

const make = async (browser, style) => {
  const page = await browser.newPage()
  await page.evaluate(setUp)
  for (const [name, skeleton] of Object.entries(skeletons)) {
    const { width, height, joints } = skeleton
    const ratio = ratioOf(name, skeleton)
    for (const part of Object.keys(joints)) {
      if (style === "real") {
        await drawReal(page, name, part, skeleton, ratio, SAMPLES)
        await page.evaluate(
          ([...args]) => window.keep(window.made, ...args),
          [name, part, ratio],
        )
        continue
      }
      const [{ defs, creatures }, world] = FLAT[style]
      const drawing = creatures[name]?.[part] ?? world[name]
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${defs}${drawing}</svg>`
      await page.evaluate(
        ([...args]) => window.keepSvg(...args),
        [svg, name, part, width, height, ratio],
      )
    }
  }
  const { url, places } = await page.evaluate(() => window.pack())
  writeFileSync(
    new URL(`${style}.webp`, OUT),
    Buffer.from(url.split(",")[1], "base64"),
  )
  writeFileSync(new URL(`${style}.json`, OUT), `${JSON.stringify(places)}\n`)
}

const only = process.argv[2]
mkdirSync(OUT, { recursive: true })
writeFileSync(
  new URL("skeletons.json", OUT),
  `${JSON.stringify(
    Object.fromEntries(
      Object.entries(skeletons).map(([name, { at, scale, joints }]) => [
        name,
        { at, scale, joints },
      ]),
    ),
  )}\n`,
)
const browser = await chromium.launch({
  args: ["--use-angle=metal", "--enable-gpu"],
})
await Promise.all(
  STYLES.filter((style) => !only || style === only).map((style) =>
    make(browser, style),
  ),
)
await browser.close()
await import("./drafts.mjs")
