import type { Game } from "@/src/sim/game"
import { MAX_HP } from "@/src/sim/player"
import { PAGE_WIDTH } from "@/src/sim/terrain"
import { FONT } from "./doodle/scenery"
import { heart } from "./doodle/figures"
import { INK, paint, place } from "./doodle/strokes"
import { fitPage } from "./fit"
import { boil, words } from "./view"

const TEXT_SIZE = 36
const LINE_HEIGHT = 50
const WIDEST = 960

const jitter = (seed: number, index: number) =>
  Math.sin(seed * 12.9 + index * 78.2) * 1.3

const wrap = (context: CanvasRenderingContext2D, text: string): string[] => {
  const lines = [""]
  for (const word of text.split(" ")) {
    const last = lines[lines.length - 1]
    const longer = last ? `${last} ${word}` : word
    if (context.measureText(longer).width <= WIDEST) {
      lines[lines.length - 1] = longer
    } else lines.push(word)
  }
  return lines
}

/** The hearts and Waldo's words, over whichever view is shown. */
export const createOverlay = () => {
  const canvas = document.createElement("canvas")
  canvas.style.pointerEvents = "none"
  canvas.style.zIndex = "1"
  document.body.appendChild(canvas)
  const context = canvas.getContext("2d")!
  let shown = ""

  return (game: Game) => {
    const { width, height, scale, pixels } = fitPage(canvas)
    const said = words(game)
    const seed = boil(game.step)
    const next = [said, game.player.hp, seed, width, pixels].join()
    if (next === shown) return
    shown = next
    canvas.width = width * pixels
    canvas.height = height * pixels
    context.scale(scale * pixels, scale * pixels)
    for (let index = 0; index < MAX_HP; index += 1) {
      const doodle = heart(index < game.player.hp)
      paint(context, place(doodle, [48 + index * 46, 48]), seed, 3)
    }
    if (!said) return
    context.font = `${TEXT_SIZE}px "${FONT}"`
    context.lineJoin = "round"
    // Broken up as the whole line will be, so that no word moves as it grows.
    let left = said.length
    wrap(context, game.talk.said?.text ?? "").forEach((whole, index) => {
      const part = whole.slice(0, Math.max(0, left))
      left -= whole.length + 1
      const x = (PAGE_WIDTH - context.measureText(whole).width) / 2
      const y = 92 + index * LINE_HEIGHT
      context.strokeStyle = "#fffef8"
      context.lineWidth = 10
      // Each letter shakes by itself, where it would have been anyway.
      const letters = [...part].map((letter, at) => ({
        letter,
        x: x + context.measureText(part.slice(0, at)).width + jitter(seed, at),
        y: y + jitter(seed + 5, at + index * 40),
      }))
      for (const each of letters) {
        context.strokeText(each.letter, each.x, each.y)
      }
      context.fillStyle = INK
      for (const each of letters) {
        context.fillText(each.letter, each.x, each.y)
      }
    })
  }
}
