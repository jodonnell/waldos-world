/** Places are in pixels of a page that is 1280 by 720, with y going down. */
export const PAGE_WIDTH = 1280
export const PAGE_HEIGHT = 720
export const GROUND_Y = 580
/** Where the lava starts, inside a pit. */
export const LAVA_Y = GROUND_Y + 60

/** Where one stands once the ceiling is the floor. */
export const CEILING_Y = 70
/** How high something is if all is turned over between the ceiling and the ground. */
export const flipY = (y: number) => GROUND_Y + CEILING_Y - y
/** How far up and down one gets on the page without any gravity. */
export const ROOM_TO_SWIM = { top: 135, bottom: GROUND_Y }

export type Pit = Readonly<{ left: number; right: number }>
/** It can be jumped through from below. */
export type Platform = Readonly<{
  left: number
  right: number
  y: number
  /** By which it is known again as it moves. */
  id?: number
  /** How far it carries whoever stands on it, in the step that comes. */
  dx?: number
  dy?: number
  /** It throws up whoever lands on it. */
  bounces?: boolean
}>

export type Terrain = Readonly<{
  /** Walls that the player can't leave. */
  left: number
  right: number
  pits: readonly Pit[]
  platforms: readonly Platform[]
  /** How strongly it pulls down: 1 if it is as usual, and 0 if nothing does. */
  pull?: number
  /** It pulls up, to the ceiling. Platforms are where they would be if it didn't. */
  isFlipped?: boolean
  /** Where nothing pulls, one swims between these heights, and doesn't go up by oneself. */
  swim?: Readonly<{ top: number; bottom: number }>
}>
