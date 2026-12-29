import { Assets, type Texture } from "pixi.js"
import paperSheet from "@/assets/duels/paper.webp"
import tigerPlaces from "@/assets/duels/tigers.json"
import tigerSheet from "@/assets/duels/tigers.webp"
import places from "@/assets/duels/war.json"
import sheet from "@/assets/duels/war.webp"
import type { Piece, Style } from "@/src/sim/chimera"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"
import { BLACK, box, disc, ORANGE, place, TEAL, YELLOW } from "./cuts"
import { range } from "./shapes"
import { cut, type Cut, type Point, type Stage } from "./stage"

/** What all four kids draw with and on, for whenever they draw at once. */
export type Name = keyof typeof places | keyof typeof tigerPlaces
type On = Stage<Name>

export const RED = "#e0202b"
/** What color each kid scribbles in. */
export const INK: Readonly<Record<Style, string>> = {
  anime: "#19a7ec",
  abstract: BLACK,
  real: "#8a5326",
  weird: "#5fb52f",
}
export const PAGE: Readonly<Record<Style, string>> = {
  anime: "#ffdcec",
  abstract: "#f4e3b2",
  real: "#93a7ab",
  weird: "#dcf2c4",
}
/** Their pages go on past the edges of the arena. */
const MARGIN = 420
export const TOP = -420
export const LEFT = -MARGIN
export const RIGHT = PAGE_WIDTH + MARGIN

export const plain = (
  points: readonly Point[],
  color: string,
  alpha = 1,
): Cut => ({
  points,
  color,
  alpha,
  lift: 0,
  isPlain: true,
})
export const putPiece = (on: On, piece: Piece, alpha = 1) =>
  on.put(`${piece.style}/${piece.part}`, piece.x, piece.y, {
    size: piece.size,
    wide: piece.isTurned ? -1 : 1,
    turn: piece.isTurned ? -piece.turn : piece.turn,
    alpha,
  })

/** What a kid draws with, by its tip. */
export const putTool = (
  on: On,
  style: Style,
  [x, y]: Point,
  size: number,
  turn = 0.5,
) => on.put(`${style}Tool`, x, y, { size, turn })

/** Red strokes on what will hurt. */
export const hatch = (
  on: On,
  [from, to]: Point,
  y: number,
  tall: number,
  alpha: number,
) =>
  on.ink(
    range(Math.floor((to - from) / 24)).map((i) => [
      [from + i * 24, y],
      [from + i * 24 + 18, y - tall],
    ]),
    6,
    RED,
    alpha,
  )

/** A page that is all of one kid. */
export const drawPage = (
  on: On,
  style: Style,
  s: Readonly<{ clock: number; look: number }>,
  x: number,
) => {
  const { clock } = s
  on.cuts([plain(box(LEFT, TOP, RIGHT, GROUND_Y), PAGE[style])])
  if (style === "anime") {
    range(6).forEach((i) => {
      on.put("dots", LEFT + i * 400, TOP, { alpha: 0.5 })
      on.put("dots", LEFT + i * 400, GROUND_Y, { high: -0.8, alpha: 0.35 })
    })
    on.cuts(
      range(28).map((i) => {
        const turn = (i / 28) * Math.PI * 2 + Math.sin(i * 7) * 0.1
        const near = 330 + ((i * 53 + clock * 5) % 90)
        const at = (far: number, by: number): Point => [
          x + Math.cos(turn + by) * far,
          300 + Math.sin(turn + by) * far,
        ]
        const ray = [at(near, 0), at(2000, -0.03), at(2000, 0.03)]
        const low = ray.map(([a, b]): Point => [a, Math.min(b, GROUND_Y)])
        return plain(low, "#ffffff", 0.85)
      }),
    )
  }
  if (style === "abstract") {
    const lean = Math.sin(clock / 90) * 0.02
    on.cuts([
      { points: box(LEFT, TOP, 270, 250), color: TEAL, alpha: 0.55, lift: 7 },
      {
        points: box(980, 330, RIGHT, GROUND_Y),
        color: "#5b7fb0",
        alpha: 0.7,
        lift: 7,
      },
      { points: disc(1080, 150, 105), color: ORANGE, alpha: 0.6, lift: 9 },
      { points: disc(1080, 150, 52), color: YELLOW, alpha: 0.8, lift: 5 },
      {
        points: place({ x: 120, y: 430, turn: 0.1 + lean }, [
          [-110, 150],
          [0, -90],
          [110, 150],
        ]),
        color: "#d98a92",
        alpha: 0.7,
        lift: 7,
      },
      ...[-0.12, -0.04, 0.05].map((turn, i) => ({
        points: place(
          { x: 560 + i * 60, y: TOP, turn: turn + lean },
          box(-7, 0, 7, 620),
        ),
        color: BLACK,
        alpha: 0.35,
        lift: 4,
      })),
    ])
  }
  if (style === "real") {
    on.put("mist", LEFT, TOP, {
      wide: (RIGHT - LEFT) / 1000,
      high: (GROUND_Y - TOP) / 600,
    })
    const wind = (i: number, much: number) => Math.sin(clock / 45 + i) * much
    range(6).forEach((i) =>
      on.put("grassFar", LEFT + i * 380, GROUND_Y, { high: 1 + wind(i, 0.03) }),
    )
    range(6).forEach((i) =>
      on.put("grassNear", LEFT + 90 + i * 370, GROUND_Y + 2, {
        high: 1 + wind(i * 2, 0.04),
        alpha: 0.95,
      }),
    )
  }
  if (style === "weird") {
    range(15).forEach((i) => {
      const [px, py] = [LEFT + 60 + i * 145, -20 + ((i * 197) % 480)]
      const size = 0.55 + ((i * 7) % 5) * 0.12
      const isShut = (clock + i * 47) % 190 < 9
      const turn = Math.atan2(GROUND_Y - 60 - py, s.look - px)
      if (isShut) on.put("lid", px, py, { size, alpha: 0.75 })
      else on.put("peeper", px, py, { size, turn, alpha: 0.6 })
    })
  }
}

export const loadKids = async () => {
  const data = { autoGenerateMipmaps: true }
  const [all, tigers, paper] = await Promise.all([
    Assets.load<Texture>({ src: sheet, data }),
    Assets.load<Texture>({ src: tigerSheet, data }),
    Assets.load<Texture>({ src: paperSheet, data }),
  ])
  paper.source.addressMode = "repeat"
  const pieces: Record<Name, { texture: Texture; ratio: number }> = {
    ...cut<keyof typeof places>(all, places),
    ...cut<keyof typeof tigerPlaces>(tigers, tigerPlaces),
  }
  return { pieces, paper, textures: [all, tigers] }
}
