import { boxAround, type Box } from "./box"
import { randomBelow } from "./random"
import { spit, type Fire } from "./shots"
import { GROUND_Y, PAGE_WIDTH } from "./terrain"

const SIZE = { width: 170, height: 90 }
/** Steps for which it still feels a hit. */
export const HURT_STEPS = 7
const REEL_STEPS = 38
/** For how long Waldo draws something new on it. */
export const CHEAT_STEPS = 80

const SKATE_SPEED = 14
/** Walls that it bounces off before it crashes into one. */
const BOUNCES = 2
const DIZZY_STEPS = 95
export const THROWS_AT = [14, 34, 54]
const BALD_STEPS = 110
const REEL_SPEED = 7

/** Who draws the tiger. Once it is beaten, the next one takes it over. */
export const ARTISTS = ["waldo", "anime", "real", "abstract", "weird"] as const
export type Artist = (typeof ARTISTS)[number]
const TIGER_HP: Readonly<Record<Artist, number>> = {
  waldo: 16,
  anime: 80,
  real: 56,
  // These aren't hit any more: see duels.ts.
  abstract: 1,
  weird: 1,
}

/** The anime one shows for so long where it zips next, so many times in a row. */
const GLEAM_STEPS = 34
const ZIP_SPEED = 26
const ZIPS = 3
/** Low enough that only ducking gets under it. */
const FLY_Y = GROUND_Y - 100
/** It has to yell the whole name of what it does. */
export const YELL_STEPS = 150
export const BEAM_STEPS = 55
const PANT_STEPS = 80
/** Between them is where the beam hurts: over who ducks. */
const BEAM = { top: GROUND_Y - 150, bottom: GROUND_Y - 64 }

/** How near the real one comes through the grass, for how long, and how fast. */
const STALK = { apart: 400, least: 80, more: 90, speed: 6 }
/** For so long it holds still before it attacks. */
export const CROUCH_STEPS = 36
const LEAP_STEPS = 38
const RUSH = { speed: 14, far: 850 }
const SHAKE_STEPS = 105

/** For how long it is torn between the one and the other. */
export const REDRAWN_STEPS = 100

export const DRAWN_STEPS = 110
const PROWL_STEPS = 48
const REST_STEPS = 40
const POUNCE_STEPS = 46
const POUNCE_GRAVITY = 0.8
const CHARGE_SPEED = 11

/** Whose tigers are as large as the page, in the order in which they come. */
export const DUELISTS = ["abstract", "weird"] as const
export type Duelist = (typeof DUELISTS)[number]
const isDuelist = (artist: Artist): artist is Duelist =>
  DUELISTS.some((each) => each === artist)

type Mood =
  | "drawn"
  | "redrawn"
  | "growing"
  | "prowl"
  | "pounce"
  | "charge"
  | "rest"
  | "reeling"
  | "cheated"
  | "skate"
  | "dizzy"
  | "gleam"
  | "zip"
  | "yell"
  | "beam"
  | "stalk"
  | "crouch"
  | "rush"
  | "leap"
  | "shake"
  | "stripes"
  | "bald"

/** While it stands on its feet, so that it can be thrown off them. */
const FIRM: readonly Mood[] = [
  "prowl",
  "charge",
  "skate",
  "stripes",
  "rest",
  "yell",
  "shake",
]

type Plan =
  "leap" | "rush" | "zip" | "fly" | "pounce" | "charge" | "skate" | "stripes"

/** What it can do with what Waldo has drawn on it, to help it. */
const CHEATS: Readonly<Record<Artist, Plan | null>> = {
  waldo: null,
  anime: "skate",
  real: "stripes",
  abstract: null,
  weird: null,
}

export type Beast = Readonly<{
  kind: "tiger"
  mood: Mood
  /** Steps in this mood. */
  since: number
  /** What the tiger is getting ready for, so that it can be seen. */
  plan: Plan
  /** Who has drawn it as it is now. */
  artist: Artist
  /** Waldo has drawn something on it. */
  isCheating: boolean
  /** It hasn't shown the last of them yet. */
  isEager: boolean
  bounces: number
  /** How many more times it zips before it yells. */
  zips: number
  /** For how long it stalks this time. */
  patience: number
  /** The middle. */
  x: number
  y: number
  vx: number
  vy: number
  /** Where it was when this mood began. */
  from: Readonly<{ x: number; y: number }>
  facing: 1 | -1
  hp: number
  hurt: number
  /** How often it has changed already, which makes it stronger. */
  form: number
}>

type Place = Readonly<{ x: number; y: number }>
type Arena = Readonly<{ left: number; right: number }>

const STANDING_Y = GROUND_Y - SIZE.height / 2

export const createTiger = (x: number): Beast => {
  const y = STANDING_Y
  return {
    kind: "tiger",
    mood: "drawn",
    since: 0,
    plan: "pounce",
    artist: "waldo",
    isCheating: false,
    isEager: false,
    bounces: 0,
    zips: 0,
    patience: 0,
    x,
    y,
    vx: 0,
    vy: 0,
    from: { x, y },
    facing: -1,
    hp: TIGER_HP.waldo,
    hurt: 0,
    form: 0,
  }
}

/** One that the next of them has just taken over. */
export const createRedrawn = (x: number, artist: Artist): Beast => ({
  ...createTiger(x),
  mood: "redrawn",
  artist,
  hp: TIGER_HP[artist],
})

export const beastBox = ({ x, y }: Beast): Box =>
  boxAround(x, y, SIZE.width, SIZE.height)

/** Where touching it hurts: a little less than all of it. */
export const biteBox = ({ x, y }: Beast): Box =>
  boxAround(x, y, SIZE.width * 0.75, SIZE.height * 0.8)

/** Where its beam hurts: from its mouth on, as far as anybody can go. */
export const beamBox = ({ mood, x, facing }: Beast): Box | null =>
  mood === "beam"
    ? {
        left: facing < 0 ? x - PAGE_WIDTH : x,
        top: BEAM.top,
        width: PAGE_WIDTH,
        height: BEAM.bottom - BEAM.top,
      }
    : null

/** Only its eyes are seen, and shots go through the grass. */
export const isHidden = ({ mood }: Beast): boolean =>
  ["stalk", "crouch", "rush"].includes(mood)

export const isDangerous = ({ mood }: Beast): boolean =>
  ![
    "drawn",
    "redrawn",
    "growing",
    "reeling",
    "cheated",
    "dizzy",
    "bald",
    "gleam",
    "stalk",
    "crouch",
  ].includes(mood)

const turn = (beast: Beast, mood: Mood): Beast => ({
  ...beast,
  mood,
  since: 0,
  vx: 0,
  vy: 0,
  from: { x: beast.x, y: beast.y },
})

export const hitBeast = (beast: Beast): Beast => {
  if (["drawn", "redrawn", "growing", "cheated"].includes(beast.mood))
    return beast
  if (isHidden(beast)) return beast
  const hp = beast.hp - (beast.mood === "bald" ? 2 : 1)
  const hit = { ...beast, hp, hurt: HURT_STEPS }
  if (hp > 0) {
    // In the air it can't, so it does when it has landed and is hit again.
    const reels =
      CHEATS[beast.artist] !== null &&
      !beast.isCheating &&
      hp <= TIGER_HP[beast.artist] / 2 &&
      FIRM.includes(beast.mood)
    return reels
      ? { ...turn(hit, "reeling"), vx: -beast.facing * REEL_SPEED }
      : hit
  }
  const artist = ARTISTS[ARTISTS.indexOf(beast.artist) + 1]
  return {
    ...turn(hit, "redrawn"),
    artist,
    hp: TIGER_HP[artist],
    isCheating: false,
  }
}

/** How far the player got with it: 1 for each that is beaten, and the part of this one. */
export const progressOf = ({ artist, hp }: Beast): number =>
  ARTISTS.indexOf(artist) + 1 - hp / TIGER_HP[artist]

const mix = (from: number, to: number, part: number) =>
  from + (to - from) * Math.min(1, part)

export const stepBeast = (
  before: Beast,
  player: Place,
  arena: Arena,
  random: number,
): { beast: Beast; fires: Fire[]; random: number } => {
  const beast: Beast = {
    ...before,
    since: before.since + 1,
    hurt: Math.max(0, before.hurt - 1),
  }
  const { since } = beast
  const same = (next: Beast, fires: Fire[] = []) => ({
    beast: next,
    fires,
    random,
  })
  const towards = player.x < beast.x ? -1 : 1
  const half = SIZE.width / 2
  const inside = (x: number) =>
    Math.max(arena.left + half + 1, Math.min(arena.right - half - 1, x))

  /** From a wall, the other way. */
  const back = (x: number): Beast => ({
    ...beast,
    x,
    vx: -beast.vx,
    facing: beast.vx > 0 ? -1 : 1,
    bounces: beast.bounces - 1,
  })

  /** What each of them does when it is done with something. */
  const next = (now: Beast): Beast =>
    now.artist === "anime"
      ? { ...turn(now, "gleam"), zips: ZIPS }
      : turn(now, now.artist === "real" ? "stalk" : "prowl")
  /** To another height, softly. */
  const drift = (y: number) => mix(beast.y, y, 0.18)

  switch (beast.mood) {
    case "stalk": {
      if (since === 1) {
        const side = randomBelow(random, 2)
        const long = randomBelow(side.random, STALK.more)
        const kind = randomBelow(long.random, 2)
        // It doesn't rush twice in a row, as it is to be hit now and then.
        const rushes = beast.plan !== "rush" && kind.value === 1
        return {
          beast: {
            ...beast,
            y: STANDING_Y,
            facing: side.value === 1 ? 1 : -1,
            patience: STALK.least + long.value,
            plan: rushes ? "rush" : "leap",
          },
          fires: [],
          random: kind.random,
        }
      }
      // To the other side, if there is no room on this one.
      const spot = player.x - beast.facing * STALK.apart
      const other = beast.facing > 0 ? -1 : 1
      const facing = spot === inside(spot) ? beast.facing : other
      const to = inside(player.x - facing * STALK.apart)
      const far = to - beast.x
      const x = beast.x + Math.sign(far) * Math.min(STALK.speed, Math.abs(far))
      const stalking: Beast = { ...beast, x, facing }
      const isAway = Math.abs(x - player.x) > STALK.apart * 0.75
      return same(
        since > beast.patience && isAway ? turn(stalking, "crouch") : stalking,
      )
    }

    case "crouch": {
      if (since < CROUCH_STEPS) return same({ ...beast, facing: towards })
      if (beast.plan === "rush") {
        return same({ ...turn(beast, "rush"), vx: beast.facing * RUSH.speed })
      }
      return same({
        ...turn(beast, "leap"),
        vx: (inside(player.x) - beast.x) / LEAP_STEPS,
        vy: (-POUNCE_GRAVITY * LEAP_STEPS) / 2,
      })
    }

    case "rush": {
      const to = beast.x + beast.vx
      const x = inside(to)
      const isDone = x !== to || Math.abs(x - beast.from.x) > RUSH.far
      return same(isDone ? next({ ...beast, x }) : { ...beast, x })
    }

    case "leap": {
      const vy = beast.vy + POUNCE_GRAVITY
      const y = Math.min(STANDING_Y, beast.y + vy)
      const leaping = { ...beast, x: inside(beast.x + beast.vx), y, vy }
      return same(y < STANDING_Y ? leaping : turn(leaping, "shake"))
    }

    case "shake":
      return same(since < SHAKE_STEPS ? beast : next(beast))

    case "gleam": {
      if (since === 1) {
        const drawn = randomBelow(random, 2)
        const plan = drawn.value === 1 ? "fly" : "zip"
        return {
          beast: { ...beast, plan, facing: towards },
          fires: [],
          random: drawn.random,
        }
      }
      const y = beast.plan === "fly" ? FLY_Y : STANDING_Y
      if (since < GLEAM_STEPS) return same({ ...beast, y: drift(y) })
      return same({ ...turn(beast, "zip"), y, vx: beast.facing * ZIP_SPEED })
    }

    case "zip": {
      const to = beast.x + beast.vx
      const x = inside(to)
      if (x === to) return same({ ...beast, x })
      const zips = beast.zips - 1
      return same({
        ...turn({ ...beast, x }, zips > 0 ? "gleam" : "yell"),
        zips,
      })
    }

    case "yell": {
      const y = drift(STANDING_Y)
      // Once it is nearly there, it no longer turns around.
      const facing = since < YELL_STEPS - GLEAM_STEPS ? towards : beast.facing
      const yelling = { ...beast, y, facing }
      return same(since < YELL_STEPS ? yelling : turn(yelling, "beam"))
    }

    case "beam": {
      if (since < BEAM_STEPS) return same(beast)
      if (!beast.isCheating) return same(turn(beast, "rest"))
      return same({ ...turn(beast, "prowl"), isEager: true })
    }

    case "drawn":
      if (since < DRAWN_STEPS) return same(beast)
      return same(turn(beast, "prowl"))

    case "redrawn": {
      // It may have been in the air.
      const y = Math.min(STANDING_Y, beast.y + since * 0.8)
      const fallen = { ...beast, y }
      if (since < REDRAWN_STEPS) return same(fallen)
      return same(
        isDuelist(fallen.artist) ? turn(fallen, "growing") : next(fallen),
      )
    }

    case "growing":
      return same(beast)

    case "prowl": {
      if (since === 1) {
        const cheat = beast.isCheating ? CHEATS[beast.artist] : null
        const other = cheat ?? "charge"
        const drawn = randomBelow(random, 2)
        const plan = beast.isEager || drawn.value === 1 ? other : "pounce"
        return {
          beast: { ...beast, plan, isEager: false, facing: towards },
          fires: [],
          random: drawn.random,
        }
      }
      if (since < PROWL_STEPS) return same({ ...beast, facing: towards })
      const ready = turn(beast, beast.plan === "fly" ? "zip" : beast.plan)
      if (beast.plan === "stripes") return same(ready)
      if (beast.plan === "skate") {
        const vx = beast.facing * SKATE_SPEED
        return same({ ...ready, vx, bounces: BOUNCES })
      }
      if (beast.plan === "charge") {
        return same({
          ...ready,
          vx: beast.facing * CHARGE_SPEED,
        })
      }
      return same({
        ...ready,
        vx: (inside(player.x) - beast.x) / POUNCE_STEPS,
        vy: (-POUNCE_GRAVITY * POUNCE_STEPS) / 2,
      })
    }

    case "pounce": {
      const vy = beast.vy + POUNCE_GRAVITY
      const y = Math.min(STANDING_Y, beast.y + vy)
      const next = { ...beast, x: inside(beast.x + beast.vx), y, vy }
      if (y < STANDING_Y) return same(next)
      const waves = [-1, 1].map((way) =>
        spit(
          "wave",
          { x: next.x + way * half, y },
          { x: next.x + way * PAGE_WIDTH, y },
        ),
      )
      return same(turn(next, "rest"), waves)
    }

    case "charge": {
      const to = beast.x + beast.vx
      const x = inside(to)
      if (x === to) return same({ ...beast, x })
      return same(turn({ ...beast, x }, "rest"))
    }

    case "reeling": {
      const next = {
        ...beast,
        x: inside(beast.x + beast.vx),
        vx: beast.vx * 0.88,
      }
      if (since < REEL_STEPS) return same(next)
      const cheated = turn(next, "cheated")
      return same({ ...cheated, isCheating: true, isEager: true })
    }

    case "cheated":
      return same(since < CHEAT_STEPS ? beast : turn(beast, "prowl"))

    case "skate": {
      const to = beast.x + beast.vx
      const x = inside(to)
      if (x === to) return same({ ...beast, x })
      if (beast.bounces === 0) return same(turn({ ...beast, x }, "dizzy"))
      return same(back(x))
    }

    case "dizzy":
      return same(since < DIZZY_STEPS ? beast : next(beast))

    case "stripes": {
      if (since > THROWS_AT[THROWS_AT.length - 1]) {
        return same(turn(beast, "bald"))
      }
      if (!THROWS_AT.includes(since)) return same({ ...beast, facing: towards })
      const spine = { x: beast.x, y: beast.y - 30 }
      const reach = Math.abs(player.x - beast.x)
      // One at the player, and one over the head of who doesn't jump.
      const stripes = [40, 40 + reach * 0.4].map((above) =>
        spit("stripe", spine, { x: player.x, y: player.y - above }),
      )
      return same({ ...beast, facing: towards }, stripes)
    }

    case "bald":
      return same(since < BALD_STEPS ? beast : next(beast))

    case "rest":
      return same(
        since < (beast.artist === "anime" ? PANT_STEPS : REST_STEPS)
          ? beast
          : next(beast),
      )
  }
}
