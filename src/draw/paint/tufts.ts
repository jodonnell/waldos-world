import { Sprite, type Texture } from "pixi.js"
import { GROUND_Y, type Pit } from "@/src/sim/terrain"
import { turnOf } from "../artists"
import { spread } from "../doodle/strokes"
import type { Drawings } from "../drawings"

/** So many tufts belong together, and change hands together. */
const PATCH = 4
const PACE = { wait: 60, every: 300 }
const EVERY = 24

type View = Readonly<{ left: number; right: number }>

/** What grows all along the ground, until the kids draw it anew, patch by patch. */
export const createTufts = (
  drawings: Drawings,
  paintings: readonly Texture[],
  /** Pixels for each of their size, and how far down their foot is, from 0 to 1. */
  { ratio, foot }: Readonly<{ ratio: number; foot: number }>,
  ends: View,
) => {
  const count = Math.floor((ends.right - ends.left) / EVERY)
  const all = Array.from({ length: count }, (_, index) => {
    const texture = paintings[(index * 5) % paintings.length]
    const sprite = new Sprite(texture)
    // It grows in patches.
    const size = 0.35 + spread(Math.floor(index / PATCH)) * 0.6
    const x = ends.left + index * EVERY + spread(index + 7) * 20
    const plain = () => {
      sprite.texture = texture
      sprite.pivot.set(0)
      sprite.anchor.set(0.5, foot)
      sprite.scale.set(size / ratio)
    }
    plain()
    sprite.position.set(x, GROUND_Y + 1)
    return {
      sprite,
      x,
      size,
      plain,
      since: null as number | null,
      look: "",
    }
  })

  return {
    views: all.map(({ sprite }) => sprite),
    clear() {
      for (const each of all) {
        each.since = null
        each.look = ""
        each.plain()
      }
    },
    draw(
      { left, right }: View,
      pits: readonly Pit[],
      time: number,
      seed: number,
      isNew: boolean,
    ) {
      all.forEach((each, index) => {
        const { sprite, x, size } = each
        sprite.visible =
          x > left - 40 &&
          x < right + 40 &&
          !pits.some((pit) => x > pit.left - 10 && x < pit.right + 10)
        if (!isNew || !sprite.visible) return
        sprite.skew.x = (spread(seed + index) - 0.5) * 0.16
        each.since ??= time
        const patch = `grass ${Math.floor(index / PATCH)}`
        const turn = turnOf(patch, time - each.since, PACE)
        if (turn === 0) return
        const kid = drawings.artistOf(patch, turn)
        const look = drawings.lookOf(kid)
        if (look === each.look) return
        each.look = look
        drawings.dress(sprite, kid, "grass")
        sprite.anchor.set(0)
        // One of theirs is as wide as two of the painted ones.
        const wide = index % 2 ? 0 : size
        sprite.scale.set(sprite.scale.x * wide, sprite.scale.y * wide)
      })
    },
  }
}
