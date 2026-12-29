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
  /** Where Waldo tells of the lake, which is just coming into sight. He draws the rocks after that. */
  lakeX: 1400,
  rocks: [
    { left: 2060, right: 2210, y: GROUND_Y - 50 },
    { left: 2350, right: 2500, y: GROUND_Y - 100 },
  ] as readonly Platform[],
  goons: [
    { kind: "bird", min: -500, max: 860, x: 420 },
    { kind: "hopper", min: 1330, max: 1850, x: 1690 },
    { kind: "thrower", min: 1330, max: 1870, x: 1850 },
    { kind: "bird", min: 2700, max: 3440, x: 3400 },
    { kind: "strong", min: 2850, max: 3400, x: 3260 },
  ] as const,
  checkpoints: [-1380, 1170, 2720, 4030],
  arena: { left: ARENA_LEFT, right: ARENA_LEFT + PAGE_WIDTH },
} as const
