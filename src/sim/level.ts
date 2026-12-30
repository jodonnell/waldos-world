import type { Ledge } from "./ledge"
import { GROUND_Y, PAGE_WIDTH, type Pit } from "./terrain"

/*
 * The Forest of Death, from left to right. Each thing that Waldo tells has a stretch of its own, long
 * enough to say it in, and with something else to do in each.
 */

const START = -1380
/** Behind the last lava there is nothing for as long as he says so. */
const ARENA_LEFT = 17300
const LAKE: Pit = { left: 9750, right: 11500 }

export const up = (high: number) => GROUND_Y - high

/** How large a box is. A pile is so many of them wide and high. */
export const BOX = { width: 80, height: 75 }
const boxes = (left: number, right: number, high: number): Ledge => ({
  look: "box",
  left,
  right,
  y: up(high),
})
const cloud = (left: number, high: number, sways?: Ledge["sways"]): Ledge => ({
  look: "cloud",
  left,
  right: left + 160,
  y: up(high),
  bounces: true,
  sways,
})
export const saucer = (
  left: number,
  high: number,
  sways: NonNullable<Ledge["sways"]>,
): Ledge => ({ look: "saucer", left, right: left + 160, y: up(high), sways })
const rock = (left: number, high: number, sinks = false): Ledge => ({
  look: "rock",
  left,
  right: left + 150,
  y: up(high),
  sinks,
})

export type Star = Readonly<{ x: number; y: number }>
/** Stars in the way of somebody who jumps from here to there, so high up. */
export const arc = (
  from: number,
  to: number,
  low: number,
  high: number,
): Star[] => {
  const count = Math.max(2, Math.round((to - from) / 70))
  return Array.from({ length: count + 1 }, (_, index) => {
    const part = index / count
    return {
      x: from + (to - from) * part,
      y: up(low + (high - low) * 4 * part * (1 - part)),
    }
  })
}

export const LEVEL = {
  left: -1500,
  start: START,
  pits: [
    { left: 5320, right: 5500 },
    { left: 5780, right: 6170 },
    { left: 6430, right: 6630 },
    LAKE,
  ] as readonly Pit[],
  /** The lava that gets wider. */
  trick: { left: 14100, right: 14320 } as Pit,
  lake: LAKE,
  /** Whoever gets here soon is told only of the forest, and not all that comes before it. */
  forest: 700,
  /** From where Waldo tells of what comes, which is then just coming into sight. */
  tells: {
    intro: START - 100,
    bird: 3200,
    lava: 4850,
    goons: 6850,
    /** He draws the rocks after this. */
    lake: 9160,
    moreGoons: 11600,
    babyLava: 13480,
  },
  ledges: [
    // While he tells who one is: things to jump on.
    boxes(-780, -620, 75),
    boxes(-620, -380, 150),
    cloud(-240, 110),
    boxes(290, 450, 75),
    boxes(450, 690, 150),
    boxes(690, 850, 75),
    cloud(950, 90),
    cloud(1240, 190),
    cloud(1540, 290),
    saucer(1930, 190, { y: 120, every: 260 }),
    saucer(2230, 300, { x: 90, every: 300 }),
    boxes(2540, 2700, 75),
    cloud(2760, 130),
    // The birds are up there too.
    cloud(3520, 100),
    boxes(3860, 4020, 75),
    boxes(4020, 4180, 150),
    cloud(4360, 120),
    // The lava.
    rock(5900, 45),
    // Whoever throws things stands high up.
    boxes(7440, 7600, 75),
    boxes(7600, 7840, 150),
    cloud(7980, 110),
    boxes(8360, 8520, 75),
    boxes(8520, 8680, 150),
    boxes(8680, 8920, 225),
    // To jump over whoever is strong.
    boxes(11840, 12000, 75),
    boxes(12380, 12620, 150),
    cloud(12780, 110),
    // Nothing happens here.
    cloud(14900, 100),
    cloud(15220, 200),
    saucer(15560, 230, { y: 70, every: 280 }),
    cloud(15860, 200),
    cloud(16160, 100),
    cloud(16580, 100),
  ] as readonly Ledge[],
  /** Across the lake. */
  rocks: [
    rock(9880, 50),
    rock(10150, 100, true),
    rock(10400, 60, true),
    saucer(10645, 120, { x: 55, every: 260 }),
    rock(10910, 165, true),
    rock(11160, 90, true),
  ] as readonly Ledge[],
  /** Where they leap out of the lava, each so often. */
  fish: [
    { x: 5840, every: 190, part: 0 },
    { x: 6110, every: 190, part: 0.5 },
    { x: 6530, every: 170, part: 0.3 },
    { x: 10365, every: 210, part: 0 },
    { x: 10855, every: 210, part: 0.35 },
    { x: 11110, every: 210, part: 0.7 },
    { x: 11400, every: 190, part: 0.2 },
  ],
  stars: [
    ...arc(-600, -420, 215, 260),
    ...arc(-320, -120, 230, 360),
    ...arc(480, 660, 215, 260),
    ...arc(1080, 1270, 260, 390),
    ...arc(1370, 1570, 360, 480),
    ...arc(1700, 1980, 460, 540),
    ...arc(2090, 2300, 330, 420),
    ...arc(2440, 2620, 200, 340),
    ...arc(2840, 3020, 260, 400),
    ...arc(3560, 3640, 260, 380),
    ...arc(5290, 5530, 70, 190),
    ...arc(6400, 6660, 70, 190),
    ...arc(8020, 8100, 260, 380),
    ...arc(10030, 10150, 170, 230),
    ...arc(10550, 10640, 200, 240),
    ...arc(11060, 11170, 230, 280),
    ...arc(12820, 12900, 260, 380),
    ...arc(14700, 14900, 60, 180),
    ...arc(15040, 15240, 260, 400),
    ...arc(15360, 15580, 360, 480),
    ...arc(15700, 15920, 300, 420),
    ...arc(16000, 16200, 300, 420),
    ...arc(16320, 16580, 90, 300),
    ...arc(16720, 17000, 260, 380),
  ] as readonly Star[],
  goons: [
    { kind: "bird", min: 3360, max: 4500, x: 3830 },
    { kind: "bird", min: 4100, max: 4840, x: 4600 },
    { kind: "hopper", min: 7020, max: 7460, x: 7400 },
    { kind: "thrower", min: 7630, max: 7810, x: 7720, floor: up(150) },
    { kind: "hopper", min: 7860, max: 8420, x: 8300 },
    { kind: "bird", min: 7900, max: 9000, x: 8600 },
    { kind: "thrower", min: 8710, max: 8890, x: 8830, floor: up(225) },
    { kind: "hopper", min: 9240, max: 9680, x: 9580 },
    { kind: "strong", min: 11780, max: 12700, x: 12220 },
    { kind: "bird", min: 12500, max: 13400, x: 13100 },
  ] as const,
  checkpoints: [START, 3080, 4830, 6780, 9100, 11580, 13460, ARENA_LEFT - 270],
  arena: { left: ARENA_LEFT, right: ARENA_LEFT + PAGE_WIDTH },
} as const
