import animeHead from "@/assets/tigers/anime/head.webp"
import realHead from "@/assets/tigers/real/head.webp"
import { ARTISTS, progressOf } from "@/src/sim/beast"
import type { Game } from "@/src/sim/game"
import { MAX_HP } from "@/src/sim/player"
import { PAGE_WIDTH } from "@/src/sim/terrain"
import { FONT } from "./doodle/scenery"
import { heart } from "./doodle/figures"
import { INK, line, paint, place, ring, type Point } from "./doodle/strokes"
import { fitPage } from "./fit"
import { createNotices } from "./notices"
import { boil, words } from "./view"

const TEXT_SIZE = 36
const LINE_HEIGHT = 50
/** Between the hearts and what the kids have learned. */
const WIDEST = 730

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

/** Whose tigers there are, on the way to the end of them. */
const HEADS = { anime: animeHead, real: realHead } as const
const WAY = { left: 330, right: 950, y: 330, size: 92 }
/** It takes a moment to draw how far it was. */
const WAY_STEPS = 45

const pictureOf = (src: string) => {
  const image = new Image()
  image.src = src
  return image
}

/** The hearts and Waldo's words, over whichever view is shown. */
export const createOverlay = () => {
  const canvas = document.createElement("canvas")
  canvas.style.pointerEvents = "none"
  canvas.style.zIndex = "1"
  document.body.appendChild(canvas)
  const context = canvas.getContext("2d")!
  let shown = ""
  const notices = createNotices()
  const heads = { anime: pictureOf(HEADS.anime), real: pictureOf(HEADS.real) }

  /** How far it was to the end of the tiger, once it is over. */
  const drawWay = (game: Game, seed: number) => {
    const { beast, phase, phaseSince, step } = game
    if (phase !== "dead" || beast?.kind !== "tiger") return
    const { left, right, y, size } = WAY
    const part = Math.min(1, (step - phaseSince) / WAY_STEPS)
    const reached = (progressOf(beast) / ARTISTS.length) * part
    const wide = right - left
    const paper: Point[] = [
      [left - 90, y - 96],
      [right + 90, y - 92],
      [right + 84, y + 76],
      [left - 86, y + 80],
      [left - 90, y - 96],
    ]
    const at = left + wide * reached
    paint(
      context,
      [
        line(paper, INK, 4, "#fffef8"),
        line(
          [
            [left, y],
            [right, y],
          ],
          "#c3c3cf",
          7,
        ),
        line(
          [
            [left, y],
            [at, y],
          ],
          "#d8392b",
          9,
        ),
        line(
          [
            [right, y - 24],
            [right, y + 24],
          ],
          INK,
          6,
        ),
      ],
      seed,
      3,
    )
    ARTISTS.forEach((artist, index) => {
      // Each stands where its own part begins.
      const x = left + (wide * index) / ARTISTS.length
      if (artist === "waldo") {
        const scribble = ring([x, y - 6], 20, 18, INK, 3, "#ffffff")
        const ears: Point[][] = [-1, 1].map((side) => [
          [x + side * 17, y - 16],
          [x + side * 19, y - 36],
          [x + side * 5, y - 25],
        ])
        const eyes = [-7, 7].map((side) =>
          ring([x + side, y - 9], 3, 3, INK, 3),
        )
        const mouth: Point[] = [
          [x - 7, y + 3],
          [x, y + 6],
          [x + 7, y + 2],
        ]
        const face = [
          scribble,
          ...ears.map((ear) => line(ear, INK, 3)),
          ...eyes,
        ]
        paint(context, [...face, line(mouth, INK, 3)], seed, 3)
        return
      }
      const image = heads[artist]
      if (!image.complete || image.naturalWidth === 0) return
      const high = (size * image.naturalHeight) / image.naturalWidth
      // Those that weren't met yet are only a shadow.
      const isMet = index <= ARTISTS.indexOf(beast.artist)
      context.save()
      context.filter = isMet ? "none" : "brightness(0) opacity(0.35)"
      context.drawImage(image, x - size / 2, y - high / 2 - 8, size, high)
      context.restore()
    })
    const cross: Point[][] = [
      [
        [at - 13, y + 30],
        [at + 13, y + 56],
      ],
      [
        [at + 13, y + 30],
        [at - 13, y + 56],
      ],
    ]
    paint(
      context,
      cross.map((each) => line(each, "#d8392b", 7)),
      seed,
      3,
    )
  }

  const draw = (game: Game) => {
    const { width, height, scale, pixels } = fitPage(canvas)
    const said = words(game)
    const seed = boil(game.step)
    const { hp } = game.player
    const next = [
      said,
      hp,
      seed,
      width,
      pixels,
      game.phase,
      notices.key(),
    ].join()
    if (next === shown) return
    shown = next
    canvas.width = width * pixels
    canvas.height = height * pixels
    context.scale(scale * pixels, scale * pixels)
    for (let index = 0; index < MAX_HP; index += 1) {
      const doodle = heart(index < game.player.hp)
      paint(context, place(doodle, [48 + index * 46, 48]), seed, 3)
    }
    drawWay(game, seed)
    notices.draw(context, seed)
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
  return { see: notices.see, draw }
}
