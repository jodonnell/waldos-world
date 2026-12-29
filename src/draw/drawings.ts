import { Assets, Rectangle, type Renderer, type Sprite, Texture } from "pixi.js"
import abstract from "@/assets/drawings/abstract.json"
import abstractSheet from "@/assets/drawings/abstract.webp"
import anime from "@/assets/drawings/anime.json"
import animeSheet from "@/assets/drawings/anime.webp"
import real from "@/assets/drawings/real.json"
import realSheet from "@/assets/drawings/real.webp"
import skeletons from "@/assets/drawings/skeletons.json"
import weird from "@/assets/drawings/weird.json"
import weirdSheet from "@/assets/drawings/weird.webp"
import { KIDS, type Kid } from "./artists"

/** All that the kids draw. scripts/drawings/make.mjs makes it. */
export type Drawing = keyof typeof skeletons

type Skeleton = Readonly<{
  at: readonly number[]
  scale: number
  joints: Readonly<Record<string, readonly number[]>>
}>
type Piece = Readonly<{ frame: number[]; at: number[]; ratio: number }>
type Sheet = Readonly<Record<string, Readonly<Record<string, Piece>>>>

const SHEETS: Readonly<Record<Kid, Readonly<{ src: string; sheet: Sheet }>>> = {
  anime: { src: animeSheet, sheet: anime },
  abstract: { src: abstractSheet, sheet: abstract },
  real: { src: realSheet, sheet: real },
  weird: { src: weirdSheet, sheet: weird },
}
/** What is all in one piece has only this part. */
const ALL = "all"

export const skeletonOf = (name: Drawing): Skeleton => skeletons[name]

/** Everything as each of the kids draws it. */
export const loadDrawings = async (renderer: Renderer) => {
  const textures = new Map<string, Texture>()
  await Promise.all(
    KIDS.map(async (kid) => {
      const { src, sheet } = SHEETS[kid]
      const data = { autoGenerateMipmaps: true }
      const { source } = await Assets.load<Texture>({ src, data })
      // Now, as it would hold up the game when it is first seen.
      renderer.texture.initSource(source)
      for (const [name, parts] of Object.entries(sheet)) {
        for (const [part, { frame }] of Object.entries(parts)) {
          const [x, y, width, height] = frame
          const texture = new Texture({
            source,
            frame: new Rectangle(x, y, width, height),
          })
          textures.set(`${kid} ${name} ${part}`, texture)
        }
      }
    }),
  )

  return {
    /** Has a sprite show a part, which it then holds by its joint. */
    dress(sprite: Sprite, kid: Kid, name: Drawing, part = ALL) {
      const { at, ratio } = SHEETS[kid].sheet[name][part]
      const { joints, scale } = skeletonOf(name)
      const [x, y] = joints[part]
      sprite.texture = textures.get(`${kid} ${name} ${part}`)!
      sprite.pivot.set((x - at[0]) * ratio, (y - at[1]) * ratio)
      sprite.scale.set(scale / ratio)
    },
  }
}
export type Drawings = Awaited<ReturnType<typeof loadDrawings>>

const POP_STEPS = 16
/** How much larger something is just as somebody else has drawn it. */
export const popOf = (age: number): number => {
  const part = Math.min(1, Math.max(0, age / POP_STEPS))
  return 1 + 0.4 * (1 - part) ** 2 * Math.cos(part * 9)
}
