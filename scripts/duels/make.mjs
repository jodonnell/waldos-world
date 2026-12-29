/*
 * Draws the pieces of the fights that are as large as the page, all of a fight on one sheet:
 *
 *   node scripts/duels/make.mjs            all of them
 *   node scripts/duels/make.mjs war        only this one
 *
 * It writes assets/duels/<fight>.webp, and where each piece is on it to <fight>.json: its
 * frame, where in that its own 0, 0 is, and how many pixels there are for each on the page.
 * And paper.webp, which can be repeated.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { chromium } from "@playwright/test"
import { builder } from "./builder.mjs"
import { eater } from "./eater.mjs"
import { fold } from "./fold.mjs"
import { paper } from "./morgan.mjs"
import { drawPage } from "./page.mjs"
import { race } from "./race.mjs"
import { shifter } from "./shifter.mjs"
import { toppler } from "./toppler.mjs"
import { war } from "./war.mjs"
import { drawPart, GPU, NAMES, TIGERS } from "../tigers/render.mjs"

const OUT = new URL("../../assets/duels/", import.meta.url)
const WIDTH = 2048
const GAP = 4

/** Puts them in rows, the highest first. */
const pack = (pieces) => {
  const sized = Object.entries(pieces)
    .map(([name, [box, svg, ratio]]) => ({
      name,
      box,
      svg,
      ratio,
      width: Math.ceil(box[2] * ratio),
      height: Math.ceil(box[3] * ratio),
    }))
    .toSorted((a, b) => b.height - a.height)
  const rows = []
  let height = GAP
  for (const piece of sized) {
    let row = rows.find(
      (each) =>
        each.high >= piece.height && each.x + piece.width + GAP <= WIDTH,
    )
    if (!row) {
      row = { y: height, high: piece.height, x: GAP }
      rows.push(row)
      height += piece.height + GAP
    }
    Object.assign(piece, { x: row.x, y: row.y })
    row.x += piece.width + GAP
  }
  return { sized, height }
}

/**
 * The parts of all four tigers, for one that fills the page. The game counts them in pixels
 * of the small ones, which have fewer for each of the drawing.
 */
const SMALL = 0.8
const LARGE = 1.9
const drawTigers = async (page) => {
  const pieces = {}
  for (const style of Object.keys(TIGERS)) {
    for (const part of NAMES.filter((name) => name !== "bald")) {
      const drawn = await drawPart(page, style, part, LARGE, "image/png")
      const [width, height] = drawn.size.map((each) => each * SMALL)
      const box = [-width / 2, -height / 2, width, height]
      const svg = `<image href="${drawn.url}" x="${box[0]}" y="${box[1]}" width="${width}" height="${height}"/>`
      pieces[`${style}/${part}`] = [box, svg, LARGE / SMALL]
    }
  }
  return { defs: "", pieces }
}

const only = process.argv[2]
const browser = await chromium.launch(GPU)
const page = await browser.newPage()
mkdirSync(OUT, { recursive: true })
for (const [name, art] of Object.entries({
  builder,
  eater,
  fold,
  page: drawPage,
  race,
  shifter,
  tigers: drawTigers,
  toppler,
  war,
})) {
  if (only && name !== only) continue
  const { defs, pieces } = typeof art === "function" ? await art(page) : art
  const { sized, height } = pack(pieces)
  const url = await page.evaluate(
    async ({ sized: all, width, height: high, defs: shared }) => {
      const canvas = document.createElement("canvas")
      Object.assign(canvas, { width, height: high })
      const context = canvas.getContext("2d")
      for (const { box, svg, x, y, width: wide, height: tall } of all) {
        const image = new Image()
        const code = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(" ")}" width="${wide}" height="${tall}">${shared}${svg}</svg>`
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(code)}`
        await image.decode()
        context.drawImage(image, x, y)
      }
      return canvas.toDataURL("image/webp", 0.86)
    },
    { sized, width: WIDTH, height, defs },
  )
  writeFileSync(
    new URL(`${name}.webp`, OUT),
    Buffer.from(url.split(",")[1], "base64"),
  )
  const places = Object.fromEntries(
    sized
      .toSorted((a, b) => a.name.localeCompare(b.name))
      .map(({ name: piece, x, y, width, height: high, box, ratio }) => [
        piece,
        { frame: [x, y, width, high], at: [-box[0], -box[1]], ratio },
      ]),
  )
  writeFileSync(
    new URL(`${name}.json`, OUT),
    `${JSON.stringify(places, null, 2)}\n`,
  )
  console.log(name, WIDTH, height)
}
if (!only) {
  const url = await page.evaluate(async ({ size, svg }) => {
    const canvas = document.createElement("canvas")
    Object.assign(canvas, { width: size, height: size })
    const image = new Image()
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    await image.decode()
    canvas.getContext("2d").drawImage(image, 0, 0)
    return canvas.toDataURL("image/webp", 0.9)
  }, paper)
  writeFileSync(
    new URL("paper.webp", OUT),
    Buffer.from(url.split(",")[1], "base64"),
  )
}
await browser.close()
