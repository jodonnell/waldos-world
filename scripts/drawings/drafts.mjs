/*
 * Makes what the kids drew before they were any good, out of what they draw once they are:
 *
 *   node scripts/drawings/drafts.mjs            for all four of them
 *   node scripts/drawings/drafts.mjs real       only for this one
 *
 * assets/drawings/<style>-sketch.webp is only a pencil, and <style>-crayon.webp is colored in, badly.
 * All is where it is on the finished sheet, but smaller.
 */
import { readFileSync, writeFileSync } from "node:fs"
import { chromium } from "@playwright/test"

const OUT = new URL("../../assets/drawings/", import.meta.url)
const STYLES = ["anime", "abstract", "real", "weird"]
/** As in src/draw/drawings.ts */
const SMALLER = 0.7
/** Fur and leaves aren't drawn hair by hair. */
const BLUR = { anime: 1, abstract: 1, real: 1.5, weird: 1.2 }

const draft = async ([url, places, smaller, blur]) => {
  const image = new Image()
  image.src = url
  await image.decode()
  const [width, height] = [image.width, image.height].map((each) =>
    Math.round(each * smaller),
  )
  const at = (soft) => {
    const canvas = document.createElement("canvas")
    Object.assign(canvas, { width, height })
    const context = canvas.getContext("2d")
    context.filter = soft ? `blur(${soft}px)` : "none"
    context.drawImage(image, 0, 0, width, height)
    return context.getImageData(0, 0, width, height).data
  }
  const [lines, colors] = [at(blur), at(blur * 2.5)]
  const chance = (x, y) => {
    const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
    return value - Math.floor(value)
  }
  const noise = (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)]
    const [u, v] = [x - i, y - j].map((each) => each * each * (3 - 2 * each))
    const row = (k) => chance(i, k) * (1 - u) + chance(i + 1, k) * u
    return row(j) * (1 - v) + row(j + 1) * v
  }
  const made = ["sketch", "crayon"].map((stage) => {
    const isSketch = stage === "sketch"
    const canvas = document.createElement("canvas")
    Object.assign(canvas, { width, height })
    const context = canvas.getContext("2d")
    const result = context.createImageData(width, height)
    const put = (index, color, alpha) => {
      const old = result.data[index + 3] / 255
      const all = alpha + old * (1 - alpha)
      if (all === 0) return
      for (let k = 0; k < 3; k += 1) {
        result.data[index + k] =
          (color[k] * alpha + result.data[index + k] * old * (1 - alpha)) / all
      }
      result.data[index + 3] = all * 255
    }
    for (const parts of Object.values(places))
      for (const { frame } of Object.values(parts)) {
        const [left, top, wide, high] = frame.map((each) =>
          Math.floor(each * smaller),
        )
        /** What is there on the finished one, for a hand that is so unsteady. */
        const find = (x, y, unsteady, shift) => {
          const off = (seed) =>
            (noise(x / 26 + seed, y / 26 + left) +
              0.5 * noise(x / 9 + seed, y / 9 + top) -
              0.75) *
            unsteady
          // A little smaller, so that no line ends at the edge.
          const u = Math.round(
            (x - wide / 2) * 1.05 + wide / 2 + off(3) + shift,
          )
          const v = Math.round(
            (y - high / 2) * 1.05 + high / 2 + off(40) + shift,
          )
          return u < 0 || v < 0 || u >= wide || v >= high
            ? -1
            : ((top + v) * width + left + u) * 4
        }
        const lightOf = (index) => {
          if (index < 0) return 1.25
          const alpha = lines[index + 3] / 255
          const light =
            (lines[index] * 0.3 +
              lines[index + 1] * 0.59 +
              lines[index + 2] * 0.11) /
            255
          return light * alpha + 1.25 * (1 - alpha)
        }
        const unsteady = Math.min(11, 3 + Math.min(wide, high) * 0.05)
        for (let y = 0; y < high; y += 1)
          for (let x = 0; x < wide; x += 1) {
            const index = ((top + y) * width + left + x) * 4
            const inside = find(x, y, unsteady, 0)
            const paint = find(x, y, unsteady * 1.7, isSketch ? 0 : 2)
            if (isSketch && inside >= 0) {
              const alpha = colors[inside + 3] / 255
              put(index, [255, 254, 248], alpha > 0.5 ? 0.9 : 0)
              const isHatched = (x + y + noise(x / 12, y / 12) * 6) % 8 < 2
              if (alpha > 0.7 && lightOf(inside) < 0.42 && isHatched)
                put(index, [90, 90, 104], 0.65)
            }
            if (!isSketch && paint >= 0 && colors[paint + 3] > 110) {
              // As many crayons as there are in a small box.
              const middle =
                (colors[paint] + colors[paint + 1] + colors[paint + 2]) / 3
              const color = [0, 1, 2].map((k) =>
                Math.max(
                  20,
                  Math.min(
                    250,
                    Math.round(
                      (middle + (colors[paint + k] - middle) * 1.35) / 60,
                    ) *
                      60 +
                      8,
                  ),
                ),
              )
              const stroke = noise((x + y) / 2.6, (x - y) / 34)
              put(index, [255, 254, 248], 0.86)
              put(index, color, Math.min(1, 0.35 + stroke * 1.1))
            }
            const [a, b, c, d] = [
              [2, 0],
              [-2, 0],
              [0, 2],
              [0, -2],
            ].map(([u, v]) => lightOf(find(x + u, y + v, unsteady, 0)))
            const edge = Math.hypot(a - b, c - d)
            const pressed = Math.min(1, Math.max(0, (edge - 0.2) * 3.4))
            if (pressed > 0)
              put(
                index,
                isSketch ? [66, 66, 80] : [38, 34, 48],
                pressed * (isSketch ? 0.55 + 0.45 * noise(x / 3, y / 3) : 0.95),
              )
          }
      }
    context.putImageData(result, 0, 0)
    return [stage, canvas.toDataURL("image/webp", 0.82)]
  })
  return made
}

const only = process.argv[2]
const browser = await chromium.launch()
await Promise.all(
  STYLES.filter((style) => !only || style === only).map(async (style) => {
    const page = await browser.newPage()
    const sheet = readFileSync(new URL(`${style}.webp`, OUT)).toString("base64")
    const places = JSON.parse(
      readFileSync(new URL(`${style}.json`, OUT), "utf8"),
    )
    const made = await page.evaluate(draft, [
      `data:image/webp;base64,${sheet}`,
      places,
      SMALLER,
      BLUR[style],
    ])
    for (const [stage, url] of made) {
      writeFileSync(
        new URL(`${style}-${stage}.webp`, OUT),
        Buffer.from(url.split(",")[1], "base64"),
      )
    }
  }),
)
await browser.close()
