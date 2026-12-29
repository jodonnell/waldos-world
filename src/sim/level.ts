import { GROUND_Y, PAGE_WIDTH, type Pit, type Platform } from "./terrain"

const ARENA_LEFT = 4300

/** The Forest of Death, from left to right. */
export const LEVEL = {
  /** Long enough before the first lava for what Waldo says first. */
  left: -1500,
  start: -1380,
  pits: [
    { left: 900, right: 1080 },
    { left: 1950, right: 2620 },
  ] as readonly Pit[],
  /** The lava that gets wider. */
  trick: { left: 3500, right: 3720 } as Pit,
  /** Where Waldo tells of the lake. He draws the rocks after that. */
  lakeX: 1650,
  rocks: [
    { left: 2060, right: 2210, y: GROUND_Y - 50 },
    { left: 2350, right: 2500, y: GROUND_Y - 100 },
  ] as readonly Platform[],
  goons: [
    { min: 1380, max: 1850, x: 1700 },
    { min: 1380, max: 1850, x: 1830 },
    { min: 2900, max: 3400, x: 3300 },
  ],
  checkpoints: [-1380, 1170, 2720, 4030],
  arena: { left: ARENA_LEFT, right: ARENA_LEFT + PAGE_WIDTH },
} as const
