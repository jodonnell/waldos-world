import {
  Assets,
  Container,
  Rectangle,
  type Renderer,
  Sprite,
  Texture,
} from "pixi.js"
import abstract from "@/assets/drawings/abstract.json"
import abstractSheet from "@/assets/drawings/abstract.webp"
import abstractCrayon from "@/assets/drawings/abstract-crayon.webp"
import abstractSketch from "@/assets/drawings/abstract-sketch.webp"
import anime from "@/assets/drawings/anime.json"
import animeSheet from "@/assets/drawings/anime.webp"
import animeCrayon from "@/assets/drawings/anime-crayon.webp"
import animeSketch from "@/assets/drawings/anime-sketch.webp"
import real from "@/assets/drawings/real.json"
import realSheet from "@/assets/drawings/real.webp"
import realCrayon from "@/assets/drawings/real-crayon.webp"
import realSketch from "@/assets/drawings/real-sketch.webp"
import skeletons from "@/assets/drawings/skeletons.json"
import weird from "@/assets/drawings/weird.json"
import weirdSheet from "@/assets/drawings/weird.webp"
import weirdCrayon from "@/assets/drawings/weird-crayon.webp"
import weirdSketch from "@/assets/drawings/weird-sketch.webp"
import { levelOf, NEW_CREW, type Crew, type Member } from "@/src/sim/crew"
import { artistOf, KIDS, type Kid } from "./artists"

/** All that the kids draw. scripts/drawings/make.mjs makes it. */
export type Drawing = keyof typeof skeletons

type Skeleton = Readonly<{
  at: readonly number[]
  scale: number
  joints: Readonly<Record<string, readonly number[]>>
}>
type Piece = Readonly<{ frame: number[]; at: number[]; ratio: number }>
type Sheet = Readonly<Record<string, Readonly<Record<string, Piece>>>>

type Work = Readonly<{
  who: Member
  sheet: Sheet
  /** As they draw at first, with a pencil and then with crayons, and as they can in the end. */
  stages: readonly [sketch: string, crayon: string, finished: string]
}>
const WORK: Readonly<Record<Kid, Work>> = {
  anime: {
    who: "dash",
    sheet: anime,
    stages: [animeSketch, animeCrayon, animeSheet],
  },
  abstract: {
    who: "morgan",
    sheet: abstract,
    stages: [abstractSketch, abstractCrayon, abstractSheet],
  },
  real: {
    who: "juno",
    sheet: real,
    stages: [realSketch, realCrayon, realSheet],
  },
  weird: {
    who: "benji",
    sheet: weird,
    stages: [weirdSketch, weirdCrayon, weirdSheet],
  },
}
const FINISHED = 2
const CRAYON = 1
/** The sheets from before that are smaller, as in scripts/drawings/drafts.mjs. */
const SMALLER = 0.7

/** What is shot with is never only a pencil: it has to be seen, and to be fun. */
const BOLD: readonly Drawing[] = [
  "gun",
  "soaker",
  "bullet",
  "drop",
  "boom",
  "puff",
  "fire",
  "ball",
]

/** What somebody of a level is able to draw. */
const stageOf = (level: number): number => Math.min(FINISHED, level - 1)

/** What is all in one piece has only this part. */
const ALL = "all"

export const skeletonOf = (name: Drawing): Skeleton => skeletons[name]

/** Everything as each of the kids draws it. */
export const loadDrawings = async (renderer: Renderer) => {
  const textures = new Map<string, Texture>()
  await Promise.all(
    KIDS.flatMap((kid) =>
      WORK[kid].stages.map(async (src, stage) => {
        const { sheet } = WORK[kid]
        const size = stage === FINISHED ? 1 : SMALLER
        const data = { autoGenerateMipmaps: true }
        const { source } = await Assets.load<Texture>({ src, data })
        // Now, as it would hold up the game when it is first seen.
        renderer.texture.initSource(source)
        for (const [name, parts] of Object.entries(sheet)) {
          for (const [part, { frame }] of Object.entries(parts)) {
            const [x, y, width, height] = frame.map((each) =>
              Math.floor(each * size),
            )
            const texture = new Texture({
              source,
              frame: new Rectangle(x, y, width, height),
            })
            textures.set(`${kid} ${stage} ${name} ${part}`, texture)
          }
        }
      }),
    ),
  )
  let crew: Crew = NEW_CREW
  const levelBy = (kid: Kid) => levelOf(crew, WORK[kid].who)
  const stageBy = (kid: Kid) => stageOf(levelBy(kid))

  return {
    /** How good they are by now. */
    learn(now: Crew) {
      crew = now
    },
    /** Who draws a thing. The better they are, the more they grab. */
    artistOf: (name: string, turn: number): Kid =>
      artistOf(name, turn, levelBy),
    /** Changes once somebody draws in another way. */
    lookOf: (kid: Kid): string => `${kid} ${stageBy(kid)}`,
    /** Has a sprite show a part, which it then holds by its joint. */
    dress(sprite: Sprite, kid: Kid, name: Drawing, part = ALL) {
      const least = BOLD.includes(name) ? CRAYON : 0
      const stage = Math.max(least, stageBy(kid))
      const { at, ratio: finest } = WORK[kid].sheet[name][part]
      const ratio = stage === FINISHED ? finest : finest * SMALLER
      const { joints, scale } = skeletonOf(name)
      const [x, y] = joints[part]
      sprite.texture = textures.get(`${kid} ${stage} ${name} ${part}`)!
      sprite.pivot.set((x - at[0]) * ratio, (y - at[1]) * ratio)
      sprite.scale.set(scale / ratio)
    },
  }
}
export type Drawings = Awaited<ReturnType<typeof loadDrawings>>

/** Shows whatever it is told to, from anew each time. */
export const createWall = (drawings: Drawings) => {
  const view = new Container()
  let used = 0
  return {
    view,
    clear() {
      used = 0
      for (const sprite of view.children) sprite.visible = false
    },
    hang(
      kid: Kid,
      name: Drawing,
      at: Readonly<{ x: number; y: number }>,
      {
        size = 1,
        high = size,
        turn = 0,
        flip = false,
        alpha = 1,
      }: Readonly<{
        size?: number
        high?: number
        turn?: number
        flip?: boolean
        alpha?: number
      }> = {},
    ) {
      const known = view.children[used] as Sprite | undefined
      const sprite = known ?? view.addChild(new Sprite())
      used += 1
      drawings.dress(sprite, kid, name)
      sprite.scale.x *= flip ? -size : size
      sprite.scale.y *= high
      sprite.position.set(at.x, at.y)
      sprite.rotation = turn
      sprite.alpha = alpha
      sprite.visible = true
    },
  }
}

const POP_STEPS = 16
/** How much larger something is just as somebody else has drawn it. */
export const popOf = (age: number): number => {
  const part = Math.min(1, Math.max(0, age / POP_STEPS))
  return 1 + 0.4 * (1 - part) ** 2 * Math.cos(part * 9)
}
