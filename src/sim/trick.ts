import type { Player } from "./player"
import type { Pit } from "./terrain"

const GROWTH = 200
const GROWTH_PER_STEP = 13
/** A jump from this far before the edge sets it off too. */
const REACH = 40

/** Lava that Waldo makes wider once somebody has jumped. */
export type Trick = Readonly<{
  pit: Pit
  sprung: boolean
  /** How much wider he will still make it. */
  growth: number
}>

export const createTrick = (pit: Pit): Trick => ({
  pit,
  sprung: false,
  growth: GROWTH,
})

export const stepTrick = (trick: Trick, player: Player): Trick => {
  const sprung =
    trick.sprung || (!player.grounded && player.x > trick.pit.left - REACH)
  if (!sprung || trick.growth === 0) return { ...trick, sprung }
  const more = Math.min(GROWTH_PER_STEP, trick.growth)
  return {
    sprung,
    growth: trick.growth - more,
    pit: { ...trick.pit, right: trick.pit.right + more },
  }
}
