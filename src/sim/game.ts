import {
  beamBox,
  beastBox,
  biteBox,
  createRedrawn,
  type Duelist,
  createTiger,
  hitBeast,
  isDangerous,
  isHidden,
  stepBeast,
  type Beast,
} from "./beast"
import { around, boxAround, overlap, type Box } from "./box"
import {
  NEW_CREW,
  practise,
  type Crew,
  type LevelUp,
  type Member,
} from "./crew"
import {
  arenaOf,
  beginDuel,
  drawTigers,
  faceOf,
  hazardsOf,
  healthOf,
  hitDuel,
  landOf,
  makerOf,
  retryDuel,
  ROUNDS,
  stepDuel,
  targetsOf,
  type Boss,
  type Fight,
  type Tigers,
} from "./duels"
import { formOf, NOTHING_SEEN, type Kind, type Seen } from "./evolve"
import {
  createGoon,
  evolve,
  goonBox,
  hitGoon,
  stepGoon,
  type Goon,
} from "./goon"
import type { Input } from "./input"
import { ledgeAt, NOT_SUNK, sinkStep, type Ledge, type Sunk } from "./ledge"
import { LEVEL, type Star } from "./level"
import { KIDS, REMARKS, SCRIPT } from "./lines"
import {
  heightOf,
  isAfloat,
  isGone,
  MOON,
  moonTerrain,
  newFloaters,
  NO_FLIGHT,
  retryFlight,
  showerOn,
  stepFlight,
  type Flight,
} from "./moon"
import { STEPS_PER_SECOND } from "./pace"
import {
  burn,
  createPlayer,
  hurt,
  playerBox,
  RUN_SPEED,
  stepPlayer,
} from "./player"
import type { Player } from "./player"
import { randomBelow, seedRandom } from "./random"
import {
  fireBox,
  fireShot,
  isSolid,
  leap,
  shotBox,
  stepFire,
  stepShot,
  type Fire,
  type Shot,
} from "./shots"
import {
  follow,
  interrupt,
  queue,
  SILENCE,
  stepsFor,
  stepTalk,
  type Talk,
} from "./talk"
import { GROUND_Y, PAGE_WIDTH, type Terrain } from "./terrain"
import { createTrick, stepTrick, type Trick } from "./trick"

export const SHOOT_EVERY = 8
const DEAD_STEPS = 100
/** So long is a word that he finishes before he says something else. */
const WORD_STEPS = 50
const IDLE_STEPS = 8 * STEPS_PER_SECOND
/** From when Waldo says that something changes until it does. */
export const TELL_STEPS = 80

/** Shots go about as far as is seen, so that nobody is hit out of sight. */
const SHOT_REACH = 640

/** Whoever is this near is seen. */
const IN_SIGHT = 600

/** For how many steps everything holds still, so that a hit is felt. */
const FREEZE = { goon: 4, reel: 6, hurt: 7, turn: 12, win: 16 }

type Beat = keyof typeof SCRIPT

/** What Waldo says as the player gets somewhere, in this order. */
const BEATS: readonly (readonly [number, Beat])[] = [
  [LEVEL.tells.intro, "intro"],
  [LEVEL.tells.bird, "bird"],
  [LEVEL.tells.lava, "lava"],
  [LEVEL.tells.goons, "goons"],
  [LEVEL.tells.lake, "lake"],
  [LEVEL.tells.moreGoons, "moreGoons"],
  [LEVEL.tells.babyLava, "babyLava"],
]

/** So far on, what he tells of is still to be seen. */
const STILL_TRUE = 900

/** Where one is, which nobody should miss. */
const FOREST_LINES = SCRIPT.intro.slice(-2)

/** And on the moon, on the ground and by how high somebody has gone up. */
const MOON_BEATS: typeof BEATS = [
  [MOON.tells.moon, "moon"],
  [MOON.tells.bowls, "bowls"],
  [MOON.tells.tooGood, "tooGood"],
  [MOON.tells.mansion, "mansion"],
]
const HIGH_BEATS: typeof BEATS = [
  [700, "forever"],
  [1950, "jellies"],
  [4000, "dad"],
  [6750, "earth"],
]

/** For so long he is quiet before he introduces somebody who has leveled up before that. */
const QUIET_STEPS = 4 * STEPS_PER_SECOND

/** So near, something nearly has the player. */
const CLOSE = 26
/** However slowly he says it, nobody waits for the rocks for longer than this. */
const LONGEST = 6 * STEPS_PER_SECOND
const LAKE = BEATS.findIndex(([, name]) => name === "lake")

/** What happened in a step, for whoever shows it or makes it heard. */
export type GameEvent =
  | "jump"
  | "dash"
  | "shoot"
  | "hit"
  | "hurt"
  | "die"
  | "goonDown"
  | "reel"
  | "spit"
  | "throw"
  | "slam"
  | "crash"
  | "sizzle"
  | "scribble"
  | "evolve"
  | "zip"
  | "charge"
  | "beam"
  | "growl"
  | "rustle"
  | "roar"
  | "win"
  | "levelUp"
  | "inhale"
  | "smack"
  | "slurp"
  | "pop"
  | "gulp"
  | "chomp"
  | "gurgle"
  | "splash"
  | "bleugh"
  | "creak"

/** Where a shot ended, and how it flew. */
export type Impact = Readonly<{
  kind: "hit" | "down" | "ground"
  x: number
  y: number
  vx: number
  vy: number
  /** What kind of bad guy it hit, and who went down. */
  who?: Kind
  goon?: Goon
}>

export type Level = 1 | 2

export type Game = Readonly<{
  step: number
  random: number
  /** The Forest of Death, and then the moon. */
  level: Level
  phase: "playing" | "dead" | "won"
  /** The step in which this phase began. */
  phaseSince: number
  player: Player
  terrain: Terrain
  trick: Trick
  goons: readonly Goon[]
  seen: Seen
  /** What the kids have learned, and who of them has just leveled up. */
  crew: Crew
  levelUps: readonly LevelUp[]
  /** How many shots in a row have hit, and how many have just missed. */
  streak: number
  misses: number
  /** How far this life has gone. */
  furthest: number
  /** Whether something nearly has the player. */
  isClose: boolean
  shots: readonly Shot[]
  fires: readonly Fire[]
  /** Those that nobody has popped yet. */
  stars: readonly Star[]
  /** Counts the steps in which things move, which is all in which nothing holds still. */
  clock: number
  sunk: Sunk
  beast: Beast | null
  /** Instead of a beast, a fight as large as the page. */
  duel: Fight | null
  /** What becomes of gravity, on the moon. */
  flight: Flight | null
  /** How many of the beats on the way up he has told. */
  highBeats: number
  /** Those that come in this game. Who dies meets the same one again. */
  tigers: Tigers
  /** The step in which the rocks come that Waldo has told of. */
  rocksAt: number | null
  /** Whether the lava that got wider has caught somebody. */
  isFooled: boolean
  talk: Talk
  /** How many of the beats he has told. */
  beats: number
  crossed: boolean
  /** The lines with which he has introduced some of the kids. */
  introduced: readonly string[]
  /** Who has leveled up in this game. */
  proud: readonly Member[]
  /** For how many steps he has said nothing. */
  quiet: number
  /** What he has said once already, and won't again. */
  told: readonly Beat[]
  remarks: Readonly<Record<keyof typeof REMARKS, number>>
  checkpoint: number
  reload: number
  idle: number
  /** The last step in which Waldo changed something. */
  changedAt: number
  events: readonly GameEvent[]
  impacts: readonly Impact[]
  /** Steps for which everything still holds still. */
  freeze: number
}>

/** Those over the lake are the last, and only there once he has drawn them. */
const LEDGES = [...LEVEL.ledges, ...LEVEL.rocks]
/** All that there ever is to stand on. */
export const ledgesOf = (level: Level): readonly Ledge[] =>
  level === 1 ? LEDGES : MOON.ledges

const terrainOf = (
  {
    trick,
    rocksAt,
    step,
    clock,
    sunk,
  }: Pick<Game, "trick" | "rocksAt" | "step" | "clock" | "sunk">,
  isFighting: boolean,
  duel: Fight | null = null,
): Terrain => {
  const land = duel && landOf(duel)
  const hasRocks = rocksAt !== null && step >= rocksAt
  const ledges = hasRocks ? LEDGES : LEVEL.ledges
  return {
    left: isFighting ? LEVEL.arena.left : LEVEL.left,
    right: LEVEL.arena.right,
    pits: [...LEVEL.pits, trick.pit, ...(land?.pits ?? [])],
    platforms: [
      ...ledges.map((ledge, id) => ledgeAt(ledge, id, clock, sunk)),
      ...(land?.platforms ?? []),
    ],
  }
}

/** There, too, a duel has rules of its own. */
const onMoon = (
  { clock, sunk }: Pick<Game, "clock" | "sunk">,
  flight: Flight,
  player: Player,
  duel: Fight | null = null,
): Terrain =>
  duel
    ? { ...arenaOf(duel), ...landOf(duel) }
    : moonTerrain(
        flight,
        player,
        MOON.ledges.map((ledge, id) => ledgeAt(ledge, id, clock, sunk)),
      )

const layoutOf = (level: Level) => (level === 1 ? LEVEL : MOON)

const createGoons = (seen: Seen, level: Level): Goon[] =>
  layoutOf(level).goons.map((goon) => createGoon(goon, formOf(seen, goon.kind)))

export const createGame = (
  seed: number,
  seen = NOTHING_SEEN,
  crew = NEW_CREW,
  level: Level = 1,
): Game => {
  const trick = createTrick(LEVEL.trick)
  const { tigers, random } = drawTigers(seedRandom(seed))
  const { start } = layoutOf(level)
  const flight = level === 2 ? NO_FLIGHT : null
  const player = createPlayer(start)
  const fresh = { trick, rocksAt: null, step: 0, clock: 0, sunk: NOT_SUNK }
  return {
    ...fresh,
    random,
    level,
    phase: "playing",
    phaseSince: 0,
    player,
    terrain: flight ? onMoon(fresh, flight, player) : terrainOf(fresh, false),
    goons: createGoons(seen, level),
    seen,
    crew,
    levelUps: [],
    streak: 0,
    misses: 0,
    furthest: start,
    isClose: false,
    shots: [],
    fires: [],
    stars: layoutOf(level).stars,
    beast: null,
    duel: null,
    flight,
    highBeats: 0,
    tigers,
    isFooled: false,
    talk: SILENCE,
    beats: 0,
    crossed: false,
    introduced: [],
    proud: [],
    quiet: 0,
    told: [],
    remarks: { dead: 0, burnt: 0, idle: 0 },
    checkpoint: start,
    reload: 0,
    idle: 0,
    changedAt: -Infinity,
    events: [],
    impacts: [],
    freeze: 0,
  }
}

const STAR_SIZE = 56
const starBox = ({ x, y }: Star): Box => boxAround(x, y, STAR_SIZE, STAR_SIZE)

/** Leaves out all that comes before the duel, to practise it. */
export const atDuel = (
  game: Game,
  tiger: Boss = game.tigers.abstract,
): Game => {
  if (tiger === "house") {
    const { random, seen, crew } = game
    const there = createGame(random, seen, crew, 2)
    const player = createPlayer(MOON.arena.left + 200)
    const flight: Flight = { ...NO_FLIGHT, mood: "after" }
    return meetHouse({
      ...there,
      player,
      flight,
      beats: MOON_BEATS.length,
      terrain: onMoon(there, flight, player),
    })
  }
  return {
    ...game,
    tigers: { ...game.tigers, [makerOf(tiger)]: tiger },
    player: createPlayer(LEVEL.arena.left + 200),
    duel: beginDuel(tiger),
    // He has said that already.
    trick: { ...game.trick, sprung: true },
    beats: BEATS.length,
    crossed: true,
    rocksAt: 0,
  }
}

/** The house of Waldo's dad has had enough of all that shooting. */
const meetHouse = (game: Game): Game => {
  const duel = beginDuel("house")
  const met = { ...exclaim(game, "houseUp"), duel, goons: [], fires: [] }
  return hold(change(met), FREEZE.turn)
}

const isKid = (text: string) => KIDS.some((kid) => kid.text === text)

/** For how long he is still going to say this line. */
const stepsLeft = ({ talk: { said }, step }: Game): number =>
  said ? said.since + stepsFor(said.text) - step : 0

/** What he says about a kid can be cut off for a joke. */
const isAboutKid = ({ talk: { said } }: Game): boolean =>
  said !== null && isKid(said.text)

/**
 * Has Waldo say something about what is seen right now. Said later it isn't funny any more, so it is
 * left out if he has more than a word to go.
 */
const comment = (game: Game, beat: Beat): Game => {
  const { talk } = game
  if (isAboutKid(game)) return exclaim(game, beat)
  const isBusy = stepsLeft(game) > WORD_STEPS || talk.next.length > 0
  return isBusy ? game : { ...game, talk: follow(talk, SCRIPT[beat]) }
}

/** Has him drop what he was saying, but for a word, as something else has begun. */
const exclaim = (game: Game, beat: Beat): Game => ({
  ...game,
  talk:
    stepsLeft(game) > WORD_STEPS
      ? interrupt(SCRIPT[beat], game.step)
      : follow(game.talk, SCRIPT[beat]),
})

/** Has him cut himself off in the middle of a word, as he has just changed the rules. */
const decree = (game: Game, beat: Beat): Game => ({
  ...game,
  talk: interrupt(SCRIPT[beat], game.step),
})

/** These happen only once, and he drops everything for them. */
const MOMENTS: ReadonlySet<Beat> = new Set<Beat>([
  ...(["rug", "iSaid", "floor", "yourself", "atLast"] as const),
  ...(["twoOfThem", "eaten", "moreLegs", "all", "last", "peeking"] as const),
  ...(["rubbedOut", "bigger", "broke", "scissors", "exempt"] as const),
  ...(["touching", "signed", "ripping", "paper", "goodPaper"] as const),
  ...(["ceiling", "floorAgain", "nobodyGets", "goIn"] as const),
])
/** These answer another line, and are said after it. */
const ANSWERS: Partial<Record<Beat, Beat>> = {
  bald: "stripes",
  abstract: "bald",
  normal: "abstract",
  inside: "eaten",
  fridge: "broke",
  crossed: "wider",
  quiet: "wider",
}

const isAboutToSay = ({ talk }: Game, text: string): boolean =>
  talk.said?.text === text || talk.next.includes(text)

/** Has him say it after the line that it goes with, if that is what he is saying. */
const answerTo = (game: Game, beat: Beat): Game | null => {
  const first = ANSWERS[beat]
  if (!first || !isAboutToSay(game, SCRIPT[first][0])) return null
  const { talk } = game
  const rest = talk.next.filter((text) => text === SCRIPT[first][0])
  return { ...game, talk: follow(talk, [...rest, ...SCRIPT[beat]]) }
}
/** Has him say what goes with the next kid's tiger. */
const present = (game: Game, artist: Duelist | "anime" | "real"): Game =>
  answerTo(game, artist) ?? exclaim(game, artist)

/** In a duel he says each only once, and those that he had to leave out when it happens again. */
const once = (game: Game, beat: Beat): Game => {
  if (game.told.includes(beat)) return game
  const told = [...game.told, beat]
  // Nobody cuts off Benji, but Waldo.
  if (isAboutToSay(game, SCRIPT.under.at(-1)!)) return game
  const answer = answerTo(game, beat)
  if (answer) return { ...answer, told }
  if (MOMENTS.has(beat)) return { ...exclaim(game, beat), told }
  const next = comment(game, beat)
  return next === game ? game : { ...next, told }
}

const remark = (game: Game, kind: keyof typeof REMARKS): Game => {
  const count = game.remarks[kind]
  const texts = REMARKS[kind]
  const text = texts[count % texts.length]
  const remarks = { ...game.remarks, [kind]: count + 1 }
  const { talk, step } = game
  // Whoever dies ends whatever he was saying. The lava hurts too often for that.
  const isBusy = kind !== "dead" && stepsLeft(game) > WORD_STEPS
  return { ...game, remarks, talk: isBusy ? talk : interrupt([text], step) }
}

const event = (game: Game, ...events: GameEvent[]): Game => ({
  ...game,
  events: [...game.events, ...events],
})

const hold = (game: Game, steps: number): Game => ({
  ...game,
  freeze: Math.max(game.freeze, steps),
})

const change = (game: Game): Game =>
  event({ ...game, changedAt: game.step }, "scribble")

const respawn = (game: Game): Game => {
  // Who got that far doesn't have to beat all the tigers before it again.
  const { artist = "waldo" } = game.beast ?? {}
  const beast =
    artist === "waldo" ? null : createRedrawn(LEVEL.arena.right - 280, artist)
  const isLate = game.duel !== null || beast !== null
  const arena = game.duel ? arenaOf(game.duel) : beast && LEVEL.arena
  const start = arena ? arena.left + 200 : game.checkpoint
  const flight = game.flight && retryFlight(game.flight)
  const isUp = flight !== null && isAfloat(flight)
  const player = createPlayer(start)
  const placed: Player = isUp
    ? {
        ...player,
        x: (MOON.column.left + MOON.column.right) / 2,
        y: GROUND_Y - flight.from,
        grounded: false,
      }
    : player
  const duel = game.duel && retryDuel(game.duel)
  return {
    ...game,
    phase: "playing",
    phaseSince: game.step,
    player: placed,
    flight,
    terrain: flight
      ? onMoon({ ...game, sunk: NOT_SUNK }, flight, placed, duel)
      : terrainOf({ ...game, sunk: NOT_SUNK }, isLate),
    sunk: NOT_SUNK,
    // Those that were got past stay away, or they would throw things from behind.
    goons:
      isLate && game.flight
        ? []
        : createGoons(game.seen, game.level).filter(
            ({ max }) => max > placed.x,
          ),
    furthest: start,
    isClose: false,
    shots: [],
    fires: [],
    beast,
    duel,
    idle: 0,
  }
}

const movePlayer = (game: Game, input: Input): Game => {
  const before = game.player
  let player = stepPlayer(before, input, game.terrain)
  let next = game
  if (before.vy >= 0 && player.vy < 0) next = event(next, "jump")
  if (player.dashLeft > before.dashLeft) next = event(next, "dash")
  if (player.inLava) {
    const burnt = burn(player)
    if (burnt.safe > player.safe) {
      next = remark(event(next, "hurt"), "burnt")
      next = { ...next, isFooled: next.isFooled || next.trick.sprung }
    }
    player = burnt
  }
  return { ...next, player }
}

/** Stars are there for whoever gets to them. */
const pop = (game: Game): Game => {
  const box = playerBox(game.player)
  const stars = game.stars.filter((star) => !overlap(starBox(star), box))
  if (stars.length === game.stars.length) return game
  const { vx, vy } = game.player
  const popped = game.stars
    .filter((star) => !stars.includes(star))
    .map(({ x, y }): Impact => ({ kind: "hit", x, y, vx, vy }))
  const impacts = [...game.impacts, ...popped]
  return event({ ...game, stars, impacts }, "pop")
}

const shoot = (game: Game, input: Input): Game => {
  const reload = Math.max(0, game.reload - 1)
  const { player } = game
  if (!input.shoot || reload > 0 || player.dashLeft > 0) {
    return { ...game, reload }
  }
  const way = player.isUpside ? -1 : 1
  const chest = player.y - (player.ducking ? 24 : 50) * way
  // Aimed up, the gun is held beside the head, as that is large.
  const beside = player.aim.y * way < 0 ? player.facing * 30 : 0
  const from = {
    x: player.x + player.aim.x * 40 + beside,
    y: chest + player.aim.y * 40,
  }
  const shots = [...game.shots, fireShot(from, player.aim)]
  return event({ ...game, shots, reload: SHOOT_EVERY }, "shoot")
}

const moveShots = (game: Game): Game => {
  let next = game
  let { beast, duel } = game
  // They only change when one is hit.
  let targets = duel && game.shots.length > 0 ? targetsOf(duel) : []
  let goons = [...game.goons]
  let { stars } = game
  let fires = [...game.fires]
  const shots: Shot[] = []
  const impacts = [...game.impacts]
  let misses = 0
  const end = (
    kind: Impact["kind"],
    shot: Shot,
    { who, goon }: Pick<Impact, "who" | "goon"> = {},
  ) => {
    const { x, y, vx, vy } = shot
    // It may be well inside already: it hit a little before.
    impacts.push({
      kind,
      x: x - vx / 2,
      y: y - vy / 2,
      vx,
      vy,
      who,
      goon,
    })
  }
  for (const shot of game.shots.map(stepShot)) {
    const box = shotBox(shot)
    // In a fight, all of the arena is seen.
    const isFar = Math.abs(shot.x - game.player.x) > SHOT_REACH
    if (isFar && !beast && !duel) {
      misses += 1
      continue
    }
    if (shot.life <= 0) {
      misses += 1
      if (shot.y > GROUND_Y) end("ground", { ...shot, y: GROUND_Y })
      continue
    }
    const goon = goons.find((each) => overlap(goonBox(each), box))
    if (goon) {
      const hit = hitGoon(goon, shot.vx)
      goons = goons.flatMap((each) =>
        each !== goon ? [each] : hit.hp > 0 ? [hit] : [],
      )
      next = event(next, hit.hp > 0 ? "hit" : "goonDown")
      if (hit.hp <= 0) next = hold(next, FREEZE.goon)
      end(hit.hp > 0 ? "hit" : "down", shot, { who: hit.kind, goon: hit })
      continue
    }
    const star = stars.find((each) => overlap(starBox(each), box))
    if (star) {
      stars = stars.filter((each) => each !== star)
      next = event(next, "pop")
      end("hit", shot)
      continue
    }
    const fire = fires.find(
      (each) => isSolid(each) && overlap(fireBox(each), box),
    )
    if (fire) {
      fires = fires.filter((each) => each !== fire)
      next = event(next, "hit")
      end("hit", shot)
      continue
    }
    if (beast && !isHidden(beast) && overlap(beastBox(beast), box)) {
      const hit = hitBeast(beast)
      if (hit !== beast) {
        next = event(next, "hit")
        end("hit", shot, { who: beast.kind })
      }
      beast = hit
      continue
    }
    const target = targets.find((each) => overlap(each.box, box))
    if (duel && target) {
      duel = hitDuel(duel, target.id, shot)
      targets = targetsOf(duel)
      next = event(next, "hit")
      end("hit", shot, { who: "tiger" })
      continue
    }
    shots.push(shot)
  }
  return { ...next, shots, goons, fires, stars, beast, duel, impacts, misses }
}

/** Whoever is high above the page has nothing to do with those on the ground. */
const isNear = ({ y }: Goon, player: Player) => Math.abs(y - player.y) < 900

/** They leap where somebody can see them, but not in a fight. */
const leaping = ({ clock, player, beast, duel, level }: Game): Fire[] =>
  level !== 1 || beast || duel
    ? []
    : LEVEL.fish
        .filter(
          ({ x, every, part }) =>
            Math.abs(x - player.x) < PAGE_WIDTH &&
            (clock + Math.round(part * every)) % every === 0,
        )
        .map(({ x }) => leap(x))

const moveEnemies = (game: Game): Game => {
  const { player } = game
  const stepped = game.goons.map((goon) =>
    isNear(goon, player) ? stepGoon(goon, player) : { goon, fires: [] },
  )
  const goons = stepped.map(({ goon }) => goon)
  const thrown = stepped.flatMap((each) => each.fires)
  const isOverPit = ({ kind, x }: Fire) =>
    kind === "wave" &&
    game.terrain.pits.some(({ left, right }) => x > left && x < right)
  const fires = [
    ...game.fires
      .map(stepFire)
      .filter((fire) => fire.life > 0 && !isOverPit(fire)),
    ...thrown,
    ...leaping(game),
  ]
  const heard = (next: Game, made: readonly Fire[]) => {
    const waves = made.some(({ kind }) => kind === "wave")
    if (made.length === 0) return next
    return event(next, waves ? "slam" : "throw")
  }
  if (game.duel) {
    const { duel, random, news } = stepDuel(game.duel, player, game.random)
    const next = event({ ...game, goons, fires, duel, random }, ...news.events)
    return news.beat ? once(next, news.beat) : next
  }
  if (!game.beast) return heard({ ...game, goons, fires }, thrown)
  const moved = stepBeast(game.beast, player, LEVEL.arena, game.random)
  const next: Game = {
    ...game,
    goons,
    fires: [...fires, ...moved.fires],
    beast: moved.beast,
    random: moved.random,
  }
  return heard(next, moved.fires)
}

/** Whoever is seen changes more and more, however often it comes back. */
const watch = (game: Game): Game => {
  const { beast, player } = game
  const kinds = new Set<Kind>(
    game.goons
      .filter(
        (goon) =>
          Math.abs(goon.x - player.x) < IN_SIGHT && isNear(goon, player),
      )
      .map(({ kind }) => kind),
  )
  // Whoever else draws the tiger is done with it at once.
  if (beast?.artist === "waldo" && beast.mood !== "drawn") kinds.add(beast.kind)
  const seen = { ...game.seen }
  for (const kind of kinds) seen[kind] += 1
  const goons = game.goons.map((goon) => {
    const form = formOf(seen, goon.kind)
    return form === goon.form ? goon : evolve(goon, form)
  })
  const next: Game = {
    ...game,
    seen,
    goons,
    beast: beast && { ...beast, form: formOf(seen, beast.kind) },
  }
  const isNew = [...kinds].some(
    (kind) => formOf(seen, kind) > formOf(game.seen, kind),
  )
  return isNew ? event(next, "evolve") : next
}

/** Whether anything that hurts is at a place. */
const isDangerAt = ({ goons, fires, beast, duel }: Game, box: Box): boolean => {
  const beam = beast && beamBox(beast)
  return (
    goons.some((goon) => overlap(goonBox(goon), box)) ||
    fires.some((fire) => overlap(fireBox(fire), box)) ||
    (beast !== null && isDangerous(beast) && overlap(biteBox(beast), box)) ||
    (beam !== null && overlap(beam, box)) ||
    (duel !== null && hazardsOf(duel).some((each) => overlap(each, box)))
  )
}

const hurtPlayer = (game: Game): Game => {
  const { player } = game
  if (player.safe > 0) return { ...game, isClose: false }
  const box = playerBox(player)
  if (!isDangerAt(game, box)) {
    return { ...game, isClose: isDangerAt(game, around(box, CLOSE)) }
  }
  const hit = event({ ...game, player: hurt(player), isClose: false }, "hurt")
  return hold(hit, FREEZE.hurt)
}

/** What comes after a duel: another kid's tiger, the one by all of them, or the end. */
const goOn = (game: Game, duel: Fight): Game => {
  if (duel.name === "house") {
    const { step } = game
    const won = exclaim({ ...game, phase: "won", phaseSince: step }, "nobody")
    return hold(event({ ...won, fires: [] }, "win"), FREEZE.win)
  }
  const round = ROUNDS[ROUNDS.indexOf(makerOf(duel.name)) + 1]
  if (!round) {
    const { step, talk } = game
    const won: Game = {
      ...game,
      phase: "won",
      phaseSince: step,
      fires: [],
      // He may still be talking about how it ended.
      talk: queue(talk, SCRIPT.won),
    }
    return hold(event(won, "win"), FREEZE.win)
  }
  if (round === "all") {
    const last = beginDuel(game.tigers.all)
    return hold(change({ ...game, duel: last, fires: [] }), FREEZE.turn)
  }
  const beast = createRedrawn(faceOf(duel).x, round)
  const redrawn = { ...present(game, round), beast, duel: null, fires: [] }
  return hold(change(redrawn), FREEZE.turn)
}

/** Goes up, and down again, and meets whoever is there. */
const fly = (game: Game): Game => {
  if (!game.flight) return game
  const { player, seen } = game
  const flight = stepFlight(game.flight, player)
  let left = game.random
  const roll = (max: number) => {
    const drawn = randomBelow(left, max)
    left = drawn.random
    return drawn.value
  }
  const rocks = showerOn(flight, player, roll)
  const come = newFloaters(game.flight, flight, (kind) => formOf(seen, kind))
  return {
    ...game,
    flight,
    random: left,
    goons: [...game.goons.filter((goon) => !isGone(goon, player)), ...come],
    fires: [...game.fires, ...rocks],
    terrain: onMoon(game, flight, player, game.duel),
  }
}

/** What he says on the moon. */
const tellOfMoon = (before: Game, game: Game, flight: Flight): Game => {
  let next = game
  const { player } = game
  const [from, beat] = MOON_BEATS[next.beats] ?? []
  const { tooHigh, atLatest } = MOON.tells
  const isDue =
    beat !== "tooGood" || heightOf(player) > tooHigh || player.x > atLatest
  if (beat && !isAfloat(flight) && player.x >= from! && isDue) {
    const { talk } = next
    next = beat === "moon" ? exclaim(next, beat) : comment(next, beat)
    const isOver = player.x > from! + STILL_TRUE
    if (next.talk !== talk || isOver) next = { ...next, beats: next.beats + 1 }
  }
  const [high, above] = HIGH_BEATS[next.highBeats] ?? []
  if (above && flight.mood === "up" && heightOf(player) >= high!) {
    const { talk } = next
    next = (above === "dad" ? exclaim : comment)(next, above)
    const isOver = heightOf(player) > high! + STILL_TRUE
    if (next.talk !== talk || isOver) {
      next = { ...next, highBeats: next.highBeats + 1 }
    }
  }
  if (flight.mood !== before.flight?.mood) {
    if (flight.mood === "up") next = change(decree(next, "noGravity"))
    if (flight.mood === "down") next = change(decree(next, "gravityBack"))
    if (flight.mood === "after") {
      next = hold(event(exclaim(next, "landed"), "slam"), FREEZE.reel)
    }
  }
  if (next.phase === "playing" && next.duel && healthOf(next.duel) <= 0) {
    return goOn(next, next.duel)
  }
  // It lets him finish, unless somebody is about to go in.
  const { said, next: more } = next.talk
  const isQuiet = !said && more.length === 0
  const isThere =
    player.grounded &&
    player.x >= MOON.arena.left + 330 &&
    (isQuiet || player.x >= MOON.door)
  return !next.duel && isThere ? meetHouse(next) : next
}

/** How far it is to what he says next, or how high. */
const nextJoke = ({
  level,
  beats,
  highBeats,
  flight,
  trick,
  player,
  beast,
  duel,
}: Game): number => {
  if (beast || duel) return Infinity
  if (level === 1) {
    const { x } = player
    const more = [trick.pit.left, LEVEL.arena.left + 300].find((at) => at > x)
    return Math.min(BEATS[beats]?.[0] ?? Infinity, more ?? Infinity) - x
  }
  if (flight?.mood === "up") {
    return (HIGH_BEATS[highBeats]?.[0] ?? MOON.top) - heightOf(player)
  }
  const at = MOON_BEATS[beats]?.[0] ?? Infinity
  const pit = flight?.mood === "before" ? MOON.great.left : Infinity
  return Math.min(at, pit) - player.x
}

/**
 * He introduces a kid who has just leveled up, if he has nothing else to say. If he has, he does it
 * once he has been quiet for a while. Before the first of the artists he tells that there are any.
 */
const introduce = (game: Game): Game => {
  const { talk, introduced, proud, levelUps, quiet } = game
  const ready = quiet > QUIET_STEPS ? proud : levelUps.map(({ who }) => who)
  const kid = KIDS.find(
    ({ text, who }) =>
      !introduced.includes(text) && ready.some((each) => who.includes(each)),
  )
  const isBusy = talk.said !== null || talk.next.length > 0
  if (!kid || isBusy || game.phase !== "playing") return game
  // There has to be time for it before the next joke.
  if (nextJoke(game) < stepsFor(kid.text) * RUN_SPEED) return game
  return {
    ...game,
    talk: queue(talk, [kid.text]),
  }
}

/** Whom he has introduced, for which at least half of it has to be heard. */
const remember = (before: Game, game: Game): Game => {
  const { said } = before.talk
  const isOver = said !== null && game.talk.said?.since !== said.since
  if (!isOver || !isKid(said.text)) return game
  if (game.step - said.since < stepsFor(said.text) / 2) return game
  return { ...game, introduced: [...game.introduced, said.text] }
}

/** Has Waldo tell his story, and change it. */
const tell = (before: Game, game: Game): Game => {
  if (game.flight) return tellOfMoon(before, game, game.flight)
  let next = game
  const { step, player } = game

  const beat = BEATS[next.beats]
  if (beat && player.x >= beat[0]) {
    const [at, name] = beat
    const { talk } = next
    if (name === "intro") {
      next = { ...next, talk: queue(talk, SCRIPT.intro) }
    } else if (name === "lake" || name === "babyLava") {
      // Nobody gets on without the first of these, and the other is about to be wrong.
      next = exclaim(next, name)
      if (name === "lake") {
        next = { ...next, talk: queue(next.talk, SCRIPT.rocks) }
      }
    } else next = comment(next, name)
    // If he was busy he can still say it for a while, and after that it is too late.
    const isOver = player.x > at + STILL_TRUE
    if (next.talk !== talk || isOver) next = { ...next, beats: next.beats + 1 }
  }
  if (player.x > LEVEL.forest && next.talk.next.includes(FOREST_LINES[0])) {
    next = { ...next, talk: follow(next.talk, FOREST_LINES) }
  }
  // The rocks are there when he says so, or once he is quiet if he never got to it.
  const { said, next: waiting } = next.talk
  const isDone =
    said?.text === SCRIPT.lake[0]
      ? step - said.since >= Math.min(LONGEST, stepsFor(said.text)) - TELL_STEPS
      : said?.text === SCRIPT.rocks[0] || (!said && waiting.length === 0)
  if (next.rocksAt === null && next.beats > LAKE && isDone) {
    next = { ...next, rocksAt: step + TELL_STEPS }
  }
  if (step === next.rocksAt) next = change(next)

  if (next.trick.sprung && !before.trick.sprung) {
    next = change(decree(next, "wider"))
  }
  if (!next.crossed && player.grounded && player.x > next.trick.pit.right) {
    next = { ...next, crossed: true }
    // There is nothing for a while now, for as long as one of these takes.
    const after = next.isFooled ? "crossed" : "quiet"
    next = answerTo(next, after) ?? comment(next, after)
  }

  const { beast } = next
  const isInside = player.x > LEVEL.arena.left + 300
  if (!beast && !next.duel && isInside) {
    next = change({
      ...exclaim(next, "tiger"),
      beast: createTiger(LEVEL.arena.right - 280),
      checkpoint: LEVEL.checkpoints[LEVEL.checkpoints.length - 1],
    })
  }
  if (beast?.mood === "growing" && beast.artist in game.tigers) {
    const duel = beginDuel(game.tigers[beast.artist as Duelist])
    next = hold(change({ ...next, beast: null, duel, fires: [] }), FREEZE.turn)
  }
  if (next.phase === "playing" && next.duel && healthOf(next.duel) <= 0) {
    next = goOn(next, next.duel)
  }
  if (beast && before.beast) {
    if (beast.mood !== before.beast.mood) {
      if (beast.mood === "reeling") {
        next = hold(event(next, "reel"), FREEZE.reel)
      }
      if (beast.mood === "redrawn" && beast.artist !== "waldo") {
        next = change({ ...present(next, beast.artist), fires: [] })
        next = hold(event(next, "evolve"), FREEZE.turn)
      }
      if (beast.mood === "cheated") {
        next = change(
          exclaim(next, beast.artist === "anime" ? "skates" : "stripes"),
        )
      }
      if (beast.mood === "dizzy") {
        next = hold(event(once(next, "crash"), "crash"), FREEZE.reel)
      }
      if (beast.mood === "zip") next = event(next, "zip")
      if (beast.mood === "yell") next = event(next, "charge")
      if (beast.mood === "beam") next = event(next, "beam")
      if (beast.mood === "crouch") next = event(next, "growl")
      if (beast.mood === "rush") next = event(next, "rustle")
      if (beast.mood === "leap") next = event(next, "roar")
      if (beast.mood === "bald") next = once(next, "bald")
    }
  }

  return next
}

/** What the bad guys are heard doing. */
const NOISES: readonly GameEvent[] = [
  "spit",
  "throw",
  "slam",
  "crash",
  "charge",
  "beam",
  "growl",
  "rustle",
  "roar",
  "inhale",
]
const BIG: readonly string[] = ["strong", "tiger"]
/** So many hits in a row are no longer luck. */
const STREAK = 3
const LAVA = 4

/** Each of the kids learns from something else that is done. */
const teach = (before: Game, game: Game): Game => {
  const { player, impacts, misses, events } = game
  const count = (event: GameEvent) =>
    events.filter((each) => each === event).length
  const hits = impacts.filter(({ kind }) => kind === "hit" || kind === "down")
  const streak = misses > 0 ? 0 : game.streak + hits.length
  const isStill = player.grounded && player.x === before.player.x
  const isDucking = player.ducking && !before.player.ducking
  const isBurnt = game.remarks.burnt > before.remarks.burnt
  const escaped = before.isClose && !game.isClose && count("hurt") === 0
  const { crew, levelUps } = practise(game.crew, {
    nash: count("goonDown") + count("reel"),
    dot: count("shoot"),
    winnie: streak >= STREAK ? hits.length : 0,
    gus: Math.max(0, player.x - game.furthest),
    mo: count("jump"),
    flo: count("dash"),
    tiny: hits.filter(({ who }) => who && BIG.includes(who)).length,
    dash: escaped ? 1 : 0,
    morgan: misses,
    juno: isStill && !player.ducking ? 1 : 0,
    benji: (isDucking ? 1 : 0) + (isBurnt ? LAVA : 0),
    oscar: NOISES.filter((noise) => events.includes(noise)).length,
  })
  const next: Game = {
    ...game,
    crew,
    levelUps,
    streak,
    proud: [...game.proud, ...levelUps.map(({ who }) => who)],
    quiet: game.talk.said ? 0 : game.quiet + 1,
    furthest: Math.max(game.furthest, player.x),
  }
  return introduce(levelUps.length > 0 ? event(next, "levelUp") : next)
}

export const stepGame = (before: Game, input: Input): Game => {
  const step = before.step + 1
  let game: Game = {
    ...before,
    step,
    events: [],
    impacts: [],
    levelUps: [],
    misses: 0,
    talk: stepTalk(before.talk, step),
  }
  if (game.freeze > 0) {
    // What Waldo has told of waits as well.
    return {
      ...game,
      freeze: game.freeze - 1,
      rocksAt:
        game.rocksAt !== null && step <= game.rocksAt
          ? game.rocksAt + 1
          : game.rocksAt,
    }
  }

  if (game.phase === "dead") {
    return step - game.phaseSince < DEAD_STEPS ? game : respawn(game)
  }
  const isNewPress = input.jump && !before.player.last.jump
  if (game.phase === "won" && !game.talk.said && isNewPress) {
    // The next page, or the first one again.
    return createGame(
      game.random,
      game.seen,
      game.crew,
      game.level === 1 ? 2 : 1,
    )
  }

  game = pop(movePlayer({ ...game, clock: before.clock + 1 }, input))
  // There is no such lava on the moon.
  const trick = game.flight ? game.trick : stepTrick(game.trick, game.player)
  game = { ...game, trick }
  game = {
    ...game,
    sunk: sinkStep(ledgesOf(game.level), game.sunk, game.player.on),
  }
  game = moveShots(shoot(game, input))
  game = watch(moveEnemies(fly(game)))
  if (game.phase === "playing") game = hurtPlayer(game)
  game = tell(before, game)

  const { player } = game
  const isUp = game.flight !== null && isAfloat(game.flight)
  const reached = layoutOf(game.level).checkpoints.filter(
    (x) => player.x >= x && !isUp,
  )
  const { isInvincible: _, ...held } = input
  const isIdle = Object.values(held).every((each) => !each)
  game = {
    ...game,
    terrain: game.flight
      ? game.terrain
      : terrainOf(game, game.beast !== null || game.duel !== null, game.duel),
    checkpoint: Math.max(game.checkpoint, ...reached),
    idle: isIdle && !game.talk.said ? game.idle + 1 : 0,
  }
  if (game.idle === IDLE_STEPS && game.phase === "playing") {
    game = remark(game, "idle")
  }

  if (game.player.hp === 0 && game.phase === "playing") {
    game = event(remark(game, "dead"), "die")
    game = { ...game, phase: "dead", phaseSince: step }
  }
  return teach(before, remember(before, game))
}
