import type { Kind } from "./evolve"
import { createGoon, type Goon } from "./goon"
import { HOME_X } from "./house"
import type { Ledge } from "./ledge"
import { arc, saucer, up } from "./level"
import { HALF_WIDTH, type Player } from "./player"
import { meteor, type Fire } from "./shots"
import {
  GROUND_Y,
  PAGE_WIDTH,
  type Pit,
  type Platform,
  type Terrain,
} from "./terrain"

/*
 * The second level: the moon, which Waldo's dad owns. One jumps very high there. As soon as
 * somebody jumps over the great pit, Waldo takes away all gravity, and it goes up and up, until
 * he has had enough of it. Before that there is as much to jump on as he has to tell.
 */

const GREAT_PIT: Pit = { left: 4300, right: 5000 }
const MIDDLE = (GREAT_PIT.left + GREAT_PIT.right) / 2
const START = -5000

const wide =
  (look: Ledge["look"], width: number, more: Partial<Ledge> = {}) =>
  (left: number, high: number, sways?: Ledge["sways"]): Ledge => ({
    look,
    left,
    right: left + width,
    y: up(high),
    sways,
    ...more,
  })
const slab = wide("slab", 210)
/** These stand on the ground, and are always as high as they are painted. */
const stump = (left: number) => wide("stump", 150)(left, 120)
const pillar = (left: number) => wide("pillar", 170)(left, 260)
/** His dad's, and very soft. */
const sofa = (left: number) => wide("sofa", 220, { bounces: true })(left, 90)
const bed = (left: number) => wide("bed", 260, { bounces: true })(left, 100)

export const MOON = {
  left: START - 140,
  start: START,
  right: 8500,
  pits: [
    { left: -2950, right: -2600 },
    { left: -1000, right: -560 },
    { left: 1500, right: 1930 },
    { left: 2850, right: 3230 },
    GREAT_PIT,
    { left: 5950, right: 6130 },
    { left: 6640, right: 6840 },
  ] as readonly Pit[],
  great: GREAT_PIT,
  /** From where on Waldo tells of what there is, on the ground. */
  tells: {
    moon: START - 140,
    bowls: 700,
    tooGood: 2250,
    /** He says it as soon as somebody is higher than any jump, or here at the latest. */
    tooHigh: 420,
    atLatest: 2900,
    mansion: 6300,
  },
  ledges: [
    // While he tells whose moon it is: things to jump on, higher and higher.
    stump(-4560),
    pillar(-4200),
    slab(-3780, 420),
    sofa(-3420),
    slab(-3050, 640),
    slab(-2640, 780, { y: 50, every: 300 }),
    saucer(-2220, 640, { x: 120, every: 320 }),
    stump(-2080),
    bed(-1700),
    slab(-1330, 620),
    slab(-930, 790, { x: 70, every: 340 }),
    slab(-880, 240),
    slab(-500, 640),
    pillar(-330),
    stump(40),
    sofa(330),
    // The bad guys.
    slab(1610, 230, { y: 60, every: 280 }),
    pillar(2060),
    // Here one gets too high.
    bed(2440),
    slab(2900, 620),
    sofa(3420),
  ] as readonly Ledge[],
  stars: [
    ...arc(-4500, -4190, 220, 400),
    ...arc(-4030, -3760, 360, 560),
    ...arc(-3300, -3020, 250, 640),
    ...arc(-2960, -2590, 90, 360),
    ...arc(-2850, -2600, 800, 900),
    ...arc(-2420, -2160, 780, 880),
    ...arc(-1560, -1300, 270, 700),
    ...arc(-1140, -880, 740, 880),
    ...arc(-740, -470, 760, 900),
    ...arc(-280, 60, 380, 560),
    ...arc(450, 700, 260, 620),
    ...arc(1460, 1960, 330, 480),
    ...arc(2570, 2890, 280, 690),
    ...arc(3100, 3420, 520, 680),
    ...arc(3540, 3880, 280, 620),
  ],
  goons: [
    { kind: "hopper", min: 760, max: 1440, x: 1250 },
    { kind: "thrower", min: 2085, max: 2205, x: 2150, floor: up(260) },
    { kind: "bird", min: 1980, max: 2800, x: 2560 },
    { kind: "hopper", min: 2020, max: 2790, x: 2680 },
    { kind: "thrower", min: 3300, max: 3900, x: 3800 },
    { kind: "strong", min: 5420, max: 5900, x: 5760 },
    { kind: "bird", min: 6180, max: 6600, x: 6500 },
    { kind: "thrower", min: 6900, max: 7500, x: 7420 },
    { kind: "hopper", min: 6920, max: 7500, x: 7200 },
  ] as const,
  checkpoints: [START, -2500, -450, 2000, 3960, 5080, 6900],
  /** Where the door of the house is. */
  door: 8010,
  /** Where the house fights whoever comes to it. */
  arena: { left: 8010 - HOME_X, right: 8010 - HOME_X + PAGE_WIDTH },
  /** The page that one goes up on. */
  column: { left: MIDDLE - PAGE_WIDTH / 2, right: MIDDLE + PAGE_WIDTH / 2 },
  /** So high up he brings gravity back. */
  top: 7400,
  /** Whoever gets this far doesn't begin at the ground again. */
  halfway: 3900,
  /** Bad guys that float, each from its own height on. */
  floaters: [
    { kind: "bird", high: 750, x: 0.8 },
    { kind: "hopper", high: 1350, x: 0.25 },
    { kind: "jelly", high: 2050, x: 0.7 },
    { kind: "jelly", high: 2250, x: 0.3 },
    { kind: "thrower", high: 2900, x: 0.8 },
    { kind: "strong", high: 4350, x: 0.5 },
    { kind: "jelly", high: 5000, x: 0.2 },
    { kind: "jelly", high: 5450, x: 0.8 },
    { kind: "bird", high: 6000, x: 0.15 },
    { kind: "thrower", high: 6500, x: 0.85 },
  ] as readonly Readonly<{ kind: Kind; high: number; x: number }>[],
  /** Where rocks come down, and one after so many steps. */
  showers: [
    { from: 3150, to: 3850, every: 24 },
    { from: 5300, to: 5750, every: 26 },
  ],
} as const

/** How strongly it pulls: this much of what is usual. */
const PULL = { light: 0.5, none: 0, back: 1.5, usual: 1 }
/** A jump from this far before the edge is over the pit too. */
const REACH = 40
/** So far above whoever goes up, things are still out of sight. */
const ABOVE = 640
/** They are gone for good when they are this far below or above. */
const GONE = { below: 620, above: 1500 }

export type Flight = Readonly<{
  mood: "before" | "up" | "down" | "after"
  /** Steps in this mood. */
  since: number
  /** How many of the floaters have come. */
  come: number
  /** From where somebody who dies on the way up begins again. */
  from: number
}>

export const NO_FLIGHT: Flight = { mood: "before", since: 0, come: 0, from: 0 }

export const heightOf = ({ y }: Readonly<{ y: number }>) => GROUND_Y - y

export const isAfloat = ({ mood }: Flight) => mood === "up" || mood === "down"

const turn = (flight: Flight, mood: Flight["mood"]): Flight => ({
  ...flight,
  mood,
  since: 0,
})

export const stepFlight = (before: Flight, player: Player): Flight => {
  const flight = { ...before, since: before.since + 1 }
  const high = heightOf(player)
  switch (flight.mood) {
    case "before": {
      const isOver = !player.grounded && player.x > MOON.great.left - REACH
      return isOver ? turn(flight, "up") : flight
    }
    case "up": {
      if (high >= MOON.top) return turn(flight, "down")
      const come = MOON.floaters.filter((each) => each.high < high + ABOVE)
      return {
        ...flight,
        come: Math.max(flight.come, come.length),
        from: high >= MOON.halfway ? MOON.halfway : flight.from,
      }
    }
    case "down":
      return player.grounded ? turn(flight, "after") : flight
    case "after":
      return flight
  }
}

/** For whoever has died: on the way up it goes on from where that was, and not from the ground. */
export const retryFlight = (flight: Flight): Flight => {
  if (!isAfloat(flight)) return flight
  const { from } = flight
  if (from === 0) return NO_FLIGHT
  const come = MOON.floaters.filter(({ high }) => high < from).length
  return { mood: "up", since: 0, come, from }
}

export const moonTerrain = (
  { mood }: Flight,
  player: Readonly<{ y: number }>,
  /** What there is to stand on, while one is on the ground. */
  platforms: readonly Platform[] = [],
): Terrain => {
  const { left, right, pits, column, great, top } = MOON
  if (mood === "up") {
    return { ...column, pits, platforms: [], pull: PULL.none }
  }
  if (mood === "down") {
    // The nearer the ground is, the less of the pit is left below.
    const part = Math.max(0, Math.min(1, 1.25 - heightOf(player) / top))
    const beside = great.right + HALF_WIDTH * 3
    return {
      left: column.left + (beside - column.left) * part,
      right: column.right,
      pits,
      platforms: [],
      pull: PULL.back,
    }
  }
  const pull = mood === "before" ? PULL.light : PULL.usual
  return { left, right, pits, platforms, pull }
}

/** Those that have come since. */
export const newFloaters = (
  before: Flight,
  now: Flight,
  formOf: (kind: Kind) => number,
): Goon[] => {
  const { left, right } = MOON.column
  return MOON.floaters
    .slice(before.come, now.come)
    .flatMap(({ kind, high, x }, index) => {
      if (kind === "tiger") return []
      // Each has a place of its own, by which it is known.
      const min = left + 50 + (before.come + index) / 100
      const at = left + (right - left) * x
      const goon = createGoon(
        { kind, min, max: right - 50, x: at },
        formOf(kind),
      )
      return [{ ...goon, y: GROUND_Y - high, floats: true }]
    })
}

export const isGone = (goon: Goon, player: Player): boolean => {
  const below = goon.y - player.y
  return goon.floats && (below > GONE.below || below < -GONE.above)
}

/** A rock from above, if one is due. */
export const showerOn = (
  { mood, since }: Flight,
  player: Player,
  roll: (max: number) => number,
): Fire[] => {
  const high = heightOf(player)
  const shower = MOON.showers.find(({ from, to }) => high > from && high < to)
  if (mood !== "up" || !shower || since % shower.every !== 0) return []
  const { left, right } = MOON.column
  const x = left + 60 + roll(right - left - 120)
  return [meteor({ x, y: player.y - ABOVE }, (roll(5) - 2) * 0.5)]
}
