import { TilingSprite, type Texture } from "pixi.js"
import { GROUND_Y, type Pit } from "@/src/sim/terrain"

/** So far it goes on past the ends of the level. */
const PAST = 60

/** The painted ground, in pieces between the pits. */
export const createGrounds = (
  texture: Texture,
  { height, ratio }: Readonly<{ height: number; ratio: number }>,
  /** More pits than there will ever be. */
  most: number,
  ends: Readonly<{ left: number; right: number }>,
) => {
  const views = Array.from({ length: most + 1 }, () => {
    const ground = new TilingSprite({ texture, height })
    ground.tileScale.set(1 / ratio)
    ground.y = GROUND_Y
    return ground
  })
  return {
    views,
    draw(pits: readonly Pit[]) {
      views.forEach((ground, index) => {
        const from = index === 0 ? ends.left - PAST : pits[index - 1]?.right
        ground.visible = from !== undefined && index <= pits.length
        if (!ground.visible) return
        ground.x = from
        ground.width = (pits[index]?.left ?? ends.right + PAST) - from
        // So that the paint stays where it is as a pit gets wider.
        ground.tilePosition.x = -from
      })
    },
  }
}
