/** Places are in pixels of a page that is 1280 by 720, with y going down. */
export const PAGE_WIDTH = 1280
export const PAGE_HEIGHT = 720
export const GROUND_Y = 580
/** Where the lava starts, inside a pit. */
export const LAVA_Y = GROUND_Y + 60

export type Pit = Readonly<{ left: number; right: number }>
/** It can be jumped through from below. */
export type Platform = Readonly<{ left: number; right: number; y: number }>

export type Terrain = Readonly<{
  /** Walls that the player can't leave. */
  left: number
  right: number
  pits: readonly Pit[]
  platforms: readonly Platform[]
  /** How strongly it pulls down: 1 if it is as usual, and 0 if nothing does. */
  pull?: number
}>
