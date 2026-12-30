import abstractHead from "@/assets/tigers/abstract/head.webp"
import animeHead from "@/assets/tigers/anime/head.webp"
import realHead from "@/assets/tigers/real/head.webp"
import weirdHead from "@/assets/tigers/weird/head.webp"
import { ARTISTS, progressOf } from "@/src/sim/beast"
import { healthOf, makerOf } from "@/src/sim/duels"
import type { Member } from "@/src/sim/crew"
import type { Game } from "@/src/sim/game"
import { FROM, HP } from "@/src/sim/house"
import { facesOf, isBenji } from "@/src/sim/lines"
import { MAX_HP } from "@/src/sim/player"
import { PAGE_WIDTH } from "@/src/sim/terrain"
import { faceOf } from "./crew"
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
/** The drawings of the kids, how many steps each takes to come, and where his words are under them. */
const KID = { width: 118, height: 128, gap: 10, top: 12, next: 5, pops: 9 }
const UNDER_KIDS = 190
/** On the ground there is nothing beside them. */
const WIDEST_BELOW = 1100

const jitter = (seed: number, index: number) =>
  Math.sin(seed * 12.9 + index * 78.2) * 1.3

const wrap = (
  context: CanvasRenderingContext2D,
  text: string,
  widest: number,
): string[] => {
  const lines = [""]
  for (const word of text.split(" ")) {
    const last = lines[lines.length - 1]
    const longer = last ? `${last} ${word}` : word
    if (context.measureText(longer).width <= widest) {
      lines[lines.length - 1] = longer
    } else lines.push(word)
  }
  return lines
}

/** Whose tigers there are, on the way to the end of them. */
const HEADS = {
  anime: animeHead,
  real: realHead,
  abstract: abstractHead,
  weird: weirdHead,
} as const
/** Each of them in turn, and then all four at once. */
const STOPS = [...ARTISTS, "all"] as const
const HOUSE_TURNS = [FROM.ceiling, FROM.afloat].map((hp) => 1 - hp / HP)
/** How the four heads of the last one are put together. */
const HEAP = [
  { who: "real", x: -24, y: -26 },
  { who: "weird", x: 24, y: -24 },
  { who: "abstract", x: -22, y: 16 },
  { who: "anime", x: 24, y: 18 },
] as const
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
  const heads = {
    anime: pictureOf(HEADS.anime),
    real: pictureOf(HEADS.real),
    abstract: pictureOf(HEADS.abstract),
    weird: pictureOf(HEADS.weird),
  }

  const drawHead = (
    who: keyof typeof HEADS,
    x: number,
    y: number,
    wide: number,
    isMet: boolean,
  ) => {
    const image = heads[who]
    if (!image.complete || image.naturalWidth === 0) return
    const high = (wide * image.naturalHeight) / image.naturalWidth
    context.save()
    context.filter = isMet ? "none" : "brightness(0) opacity(0.35)"
    context.drawImage(image, x - wide / 2, y - high / 2, wide, high)
    context.restore()
  }

  /** How far it was to the end of the tiger, once it is over. */
  const drawWay = (game: Game, seed: number) => {
    const { beast, duel, phase, phaseSince, step } = game
    if (phase !== "dead" || (!duel && beast?.kind !== "tiger")) return
    const isHouse = duel?.name === "house"
    const artist = isHouse ? null : duel ? makerOf(duel.name) : beast!.artist
    const got = isHouse
      ? (1 - healthOf(duel)) * STOPS.length
      : duel
        ? STOPS.indexOf(artist!) + 1 - healthOf(duel)
        : progressOf(beast!)
    const { left, right, y, size } = WAY
    const part = Math.min(1, (step - phaseSince) / WAY_STEPS)
    const reached = (got / STOPS.length) * part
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
    // Where Waldo takes gravity from it, and then from everyone.
    for (const part of isHouse ? HOUSE_TURNS : []) {
      const x = left + wide * part
      const tick: Point[] = [
        [x, y - 20],
        [x, y + 20],
      ]
      paint(context, [line(tick, INK, 5)], seed, 3)
    }
    STOPS.forEach((each, index) => {
      if (!artist) return
      // Each stands where its own part begins.
      const x = left + (wide * index) / STOPS.length
      if (each === "waldo") {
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
      // Those that weren't met yet are only a shadow.
      const isMet = index <= STOPS.indexOf(artist)
      if (each !== "all") return drawHead(each, x, y - 8, size, isMet)
      for (const { who, x: aside, y: down } of HEAP) {
        drawHead(who, x + aside, y - 4 + down, size * 0.62, isMet)
      }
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

  /** Waldo's little drawings of whom he introduces. */
  const drawKids = (
    kids: readonly Member[],
    age: number,
    seed: number,
    isMad: boolean,
  ) => {
    const { width, height, gap, top } = KID
    const wide = kids.length * (width + gap) - gap
    kids.forEach((who, index) => {
      // One after the other, and each a little too large at first.
      const part = Math.min(1, Math.max(0, (age - index * KID.next) / KID.pops))
      if (part === 0) return
      const pop = 1 + Math.sin(part * Math.PI) * 0.18 - (1 - part) * 0.5
      context.save()
      context.translate(
        (PAGE_WIDTH - wide) / 2 + index * (width + gap) + width / 2,
        top + height / 2,
      )
      context.scale(pop, pop)
      context.rotate((index % 2 ? 1 : -1) * 0.035)
      const [x, y] = [width / 2, height / 2]
      const paper: Point[] = [
        [-x, -y + 3],
        [x - 2, -y],
        [x, y - 2],
        [-x + 3, y],
        [-x, -y + 3],
      ]
      paint(context, [line(paper, INK, 3, "#fffef8")], seed + index, 3)
      const face = place(faceOf(who, isMad), [0, 0], { scale: 1.45 })
      paint(context, place(face, [0, -10]), seed + index, 3)
      context.font = `20px "${FONT}"`
      context.textAlign = "center"
      context.fillStyle = INK
      context.fillText(who.toUpperCase(), 0, y - 9)
      context.restore()
    })
  }

  const draw = (game: Game, isHeard = false) => {
    const { width, height, scale, pixels } = fitPage(canvas)
    const said = isHeard ? "" : words(game)
    const seed = boil(game.step)
    const { said: saying } = game.talk
    const kids = saying ? facesOf(saying.text) : []
    const age = saying ? game.step - saying.since : 0
    const { hp } = game.player
    const isHuge = game.duel !== null
    const next = [
      isHuge,
      said,
      hp,
      seed,
      kids.join(),
      Math.min(age, kids.length * KID.next + KID.pops),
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
    // Nothing could be read on a tiger that is everywhere, so there is paper under it.
    const scrap = (left: number, top: number, right: number, bottom: number) =>
      paint(
        context,
        [
          line(
            [
              [left, top + 4],
              [right - 5, top],
              [right, bottom - 5],
              [left + 6, bottom],
              [left, top + 4],
            ],
            INK,
            3,
            "#fffef8",
          ),
        ],
        seed,
        3,
      )
    if (isHuge) scrap(14, 14, 38 + MAX_HP * 46, 82)
    // Golden while nothing can take them.
    const color = game.player.last.isInvincible ? "#e2a100" : undefined
    for (let index = 0; index < MAX_HP; index += 1) {
      const doodle = heart(index < game.player.hp, color)
      paint(context, place(doodle, [48 + index * 46, 48]), seed, 3)
    }
    drawWay(game, seed)
    notices.draw(context, seed)
    if (!said) return
    context.font = `${TEXT_SIZE}px "${FONT}"`
    context.lineJoin = "round"
    // The one that has legs on its back leaves room only below it, and at the house one stands on the ceiling, too.
    const isTall = game.duel?.name === "toppler" || game.duel?.name === "house"
    const isBelow = isTall && game.phase === "playing"
    const lines = wrap(
      context,
      game.talk.said?.text ?? "",
      isBelow ? WIDEST_BELOW : WIDEST,
    )
    drawKids(kids, age, seed, saying !== null && isBenji(saying.text))
    const usual = kids.length > 0 ? UNDER_KIDS : 92
    const top = isBelow ? 716 - lines.length * LINE_HEIGHT : usual
    if (isHuge && said) {
      const widths = lines.map((each) => context.measureText(each).width)
      const half = Math.max(...widths) / 2 + 26
      const middle = PAGE_WIDTH / 2
      const bottom = top + 20 + (lines.length - 1) * LINE_HEIGHT
      scrap(middle - half, top - 42, middle + half, bottom)
    }
    // Broken up as the whole line will be, so that no word moves as it grows.
    let left = said.length
    lines.forEach((whole, index) => {
      const part = whole.slice(0, Math.max(0, left))
      left -= whole.length + 1
      const x = (PAGE_WIDTH - context.measureText(whole).width) / 2
      const y = top + index * LINE_HEIGHT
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
