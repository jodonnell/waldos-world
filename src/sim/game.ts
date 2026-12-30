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
import { around, overlap, type Box } from "./box"
import { NEW_CREW, practise, type Crew, type LevelUp } from "./crew"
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
import { LEVEL } from "./level"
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
import { burn, createPlayer, hurt, playerBox, stepPlayer } from "./player"
import type { Player } from "./player"
import { randomBelow, seedRandom } from "./random"
import {
  fireBox,
  fireShot,
  isSolid,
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
import { GROUND_Y, type Terrain } from "./terrain"
import { createTrick, stepTrick, type Trick } from "./trick"

export const SHOOT_EVERY = 8
const DEAD_STEPS = 100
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
  [LEVEL.left, "intro"],
  [-120, "bird"],
  [600, "lava"],
  [1200, "goons"],
  [LEVEL.lakeX, "lake"],
  [2400, "moreGoons"],
  [2900, "babyLava"],
  [LEVEL.arena.left - 250, "quiet"],
]

/** And on the moon, on the ground and by how high somebody has gone up. */
const MOON_BEATS: typeof BEATS = [
  [MOON.left, "moon"],
  [700, "bowls"],
  [2150, "tooGood"],
  [6300, "mansion"],
]
const HIGH_BEATS: typeof BEATS = [
  [700, "forever"],
  [1950, "jellies"],
  [4000, "dad"],
  [6750, "earth"],
]

/** So near, something nearly has the player. */
const CLOSE = 26
/** From here on there is something to see that the artists have drawn. */
const FOREST = -700
/** For how long he says that there is no way across, at least, before he draws one. */
const LAKE_STEPS = 60
/** Whatever he is saying, nobody waits for longer than this. */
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
  /** When somebody has come to the lake. */
  lakeAt: number | null
  talk: Talk
  /** How many of the beats he has told. */
  beats: number
  crossed: boolean
  /** The lines with which he has introduced some of the kids. */
  introduced: readonly string[]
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

const terrainOf = (
  trick: Trick,
  hasRocks: boolean,
  isFighting: boolean,
  duel: Fight | null = null,
): Terrain => {
  const land = duel && landOf(duel)
  return {
    left: isFighting ? LEVEL.arena.left : LEVEL.left,
    right: LEVEL.arena.right,
    pits: [...LEVEL.pits, trick.pit, ...(land?.pits ?? [])],
    platforms: [...(hasRocks ? LEVEL.rocks : []), ...(land?.platforms ?? [])],
  }
}

/** There, too, a duel has rules of its own. */
const onMoon = (flight: Flight, player: Player, duel: Fight | null): Terrain =>
  duel ? { ...arenaOf(duel), ...landOf(duel) } : moonTerrain(flight, player)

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
  return {
    step: 0,
    random,
    level,
    phase: "playing",
    phaseSince: 0,
    player,
    terrain: flight
      ? moonTerrain(flight, player)
      : terrainOf(trick, false, false),
    trick,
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
    beast: null,
    duel: null,
    flight,
    highBeats: 0,
    tigers,
    rocksAt: null,
    lakeAt: null,
    talk: SILENCE,
    beats: 0,
    crossed: false,
    introduced: [],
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
      terrain: moonTerrain(flight, player),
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
  const met = { ...comment(game, "houseUp"), duel, goons: [], fires: [] }
  return hold(change(met), FREEZE.turn)
}

const linesOf = (beats: readonly Beat[]): readonly string[] =>
  beats.flatMap((beat) => [...SCRIPT[beat]])

/** Has Waldo say what he says to something that just happened, once he has finished his line. */
const comment = (game: Game, ...beats: Beat[]): Game => ({
  ...game,
  talk: follow(game.talk, linesOf(beats)),
})

/** Has him cut himself off, as he has just changed the rules. */
const exclaim = (game: Game, ...beats: Beat[]): Game => ({
  ...game,
  talk: interrupt(linesOf(beats), game.step),
})

const isAboutToSay = ({ talk }: Game, text: string): boolean =>
  talk.said?.text === text || talk.next.includes(text)

const once = (game: Game, beat: Beat): Game => {
  if (game.told.includes(beat)) return game
  const { talk } = game
  const told = [...game.told, beat]
  // These are not left out: Waldo has the last word with Benji, and first has to beg Morgan for
  // what he gets then.
  const isKept = [SCRIPT.under.at(-1)!, SCRIPT.abstract[0]].some((text) =>
    isAboutToSay(game, text),
  )
  return isKept
    ? { ...game, told, talk: queue(talk, SCRIPT[beat]) }
    : { ...comment(game, beat), told }
}

const isKid = (text: string) => KIDS.some((kid) => kid.text === text)

const remark = (game: Game, kind: keyof typeof REMARKS): Game => {
  const count = game.remarks[kind]
  const texts = REMARKS[kind]
  const { talk, step } = game
  const { said } = talk
  const left = said ? said.since + stepsFor(said.text) - step : 0
  // It would come too late if he had to finish something else first.
  const isBusy =
    left > (kind === "dead" ? DEAD_STEPS : 0) ||
    talk.next.some((text) => !isKid(text))
  return {
    ...game,
    talk: isBusy ? talk : follow(talk, [texts[count % texts.length]]),
    remarks: { ...game.remarks, [kind]: count + 1 },
  }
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
  const isLate = game.duel !== null
  const start = game.duel ? arenaOf(game.duel).left + 200 : game.checkpoint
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
      ? onMoon(flight, placed, duel)
      : terrainOf(
          game.trick,
          game.rocksAt !== null && game.step >= game.rocksAt,
          isLate,
        ),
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
    beast: null,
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
    if (burnt.safe > player.safe) next = remark(event(next, "hurt"), "burnt")
    player = burnt
  }
  return { ...next, player }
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
  let fires = [...game.fires]
  const shots: Shot[] = []
  const impacts: Impact[] = []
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
  return { ...next, shots, goons, fires, beast, duel, impacts, misses }
}

/** Whoever is high above the page has nothing to do with those on the ground. */
const isNear = ({ y }: Goon, player: Player) => Math.abs(y - player.y) < 900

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
    const won = comment({ ...game, phase: "won", phaseSince: step }, "nobody")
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
  const redrawn = { ...comment(game, round), beast, duel: null, fires: [] }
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
    terrain: onMoon(flight, player, game.duel),
  }
}

/** What he says on the moon. */
const tellOfMoon = (before: Game, game: Game, flight: Flight): Game => {
  let next = game
  const { player } = game
  const [from, beat] = MOON_BEATS[next.beats] ?? []
  if (beat && !isAfloat(flight) && player.x >= from!) {
    next = {
      ...next,
      talk: queue(next.talk, SCRIPT[beat]),
      beats: next.beats + 1,
    }
  }
  const [high, above] = HIGH_BEATS[next.highBeats] ?? []
  if (above && flight.mood === "up" && heightOf(player) >= high!) {
    next = { ...comment(next, above), highBeats: next.highBeats + 1 }
  }
  if (flight.mood !== before.flight?.mood) {
    if (flight.mood === "up") next = change(exclaim(next, "noGravity"))
    if (flight.mood === "down") next = change(exclaim(next, "gravityBack"))
    if (flight.mood === "after") {
      next = hold(event(comment(next, "landed"), "slam"), FREEZE.reel)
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

/**
 * Whom he introduces next: the band at once, the artists where they have drawn something, and Oscar
 * as soon as he has made a noise.
 */
const nextKid = ({ introduced, crew, player }: Game) =>
  KIDS.find(({ text, who }) => {
    if (introduced.includes(text)) return false
    if (who.includes("oscar")) return crew.oscar > 0
    return SCRIPT.band.some((each) => each === text) || player.x > FOREST
  })

/** Whoever runs ahead meets the kids later, whenever he has nothing else to say. */
const introduce = (game: Game): Game => {
  const { talk, beats, rocksAt, step, player } = game
  const said = talk.said?.text
  const introduced =
    said && isKid(said) && !game.introduced.includes(said)
      ? [...game.introduced, said]
      : game.introduced
  const next = { ...game, introduced }
  // Until there are rocks, all wait for what he says about the lake.
  const isAtLake = beats >= LAKE && (rocksAt === null || step < rocksAt)
  const isBusy =
    said !== undefined ||
    player.x > LEVEL.trick.left ||
    talk.next.length > 0 ||
    game.phase !== "playing" ||
    game.beast !== null ||
    game.duel !== null
  const kid = nextKid(next)
  if (isBusy || isAtLake || !kid) return next
  return { ...next, talk: queue(talk, [kid.text]) }
}

/** Has Waldo tell his story, and change it. */
const tell = (before: Game, game: Game): Game => {
  if (game.flight) return tellOfMoon(before, game, game.flight)
  let next = game
  const { step, player } = game

  const beat = BEATS[next.beats]
  if (beat && player.x >= beat[0]) {
    const [, name] = beat
    // Up to the lake he says all of it. From then on he keeps up, and leaves out what is late.
    // The kids can wait.
    const { talk } = next
    if (name !== "intro") {
      const story = talk.next.filter((text) => !isKid(text))
      next = { ...next, talk: { ...talk, next: story } }
    }
    const isLate =
      ((name === "goons" || name === "bird") && next.talk.next.length > 0) ||
      // He would still be at it when he has to tell of the baby lava.
      (name === "moreGoons" && next.talk.said !== null)
    if (name === "intro") {
      const [hit, friends, ...story] = SCRIPT.intro
      const all = [hit, friends, ...SCRIPT.band, ...story]
      next = { ...next, talk: queue(next.talk, all) }
    } else if (name === "lake") {
      next = { ...comment(next, "lake", "rocks"), lakeAt: step }
    } else if (name === "quiet") {
      // Nothing happens until he has said so, so there is time for all of it.
      next = { ...next, talk: queue(next.talk, SCRIPT.quiet) }
    } else if (next.beats > LAKE && !isLate) next = comment(next, name)
    else if (!isLate) {
      next = { ...next, talk: queue(next.talk, SCRIPT[name]) }
    }
    // Whoever has run ahead of the story this far is at the lake before he could tell it.
    if (name === "goons" && isLate) {
      next = { ...next, talk: { ...next.talk, next: [] } }
    }
    next = { ...next, beats: next.beats + 1 }
  }
  // He draws the rocks as he says so, or once he is quiet if he never got to it.
  // Nobody waits any longer for them if he takes his time to say it out loud.
  const { said, next: waiting } = next.talk
  const saysRocks = said?.text === SCRIPT.rocks[0]
  const isSlow =
    said?.text === SCRIPT.lake[0] &&
    step - said.since >= LAKE_STEPS &&
    step - (next.lakeAt ?? step) >= stepsFor(said.text, {})
  const isQuiet = !said && waiting.length === 0
  if (
    next.rocksAt === null &&
    next.beats > LAKE &&
    (saysRocks || isSlow || isQuiet || step >= (next.lakeAt ?? step) + LONGEST)
  ) {
    next = { ...next, rocksAt: step + TELL_STEPS }
  }
  if (step === next.rocksAt) next = change(next)

  if (next.trick.sprung && !before.trick.sprung) {
    next = change(exclaim(next, "wider"))
  }
  if (!next.crossed && player.grounded && player.x > next.trick.pit.right) {
    next = { ...next, crossed: true }
    const { talk } = next
    const isTooLate = talk.said?.text === SCRIPT.quiet[0]
    if (next.trick.sprung && !isTooLate) {
      const rest = talk.next.filter((text) => text === SCRIPT.quiet[0])
      next = { ...next, talk: follow(talk, [...SCRIPT.crossed, ...rest]) }
    }
  }

  const { beast } = next
  const saysItIsSafe = isAboutToSay(next, SCRIPT.quiet[0])
  const isInside = player.x > LEVEL.arena.left + 300
  if (!beast && !next.duel && isInside && !saysItIsSafe) {
    const isFar = player.x > (LEVEL.arena.left + LEVEL.arena.right) / 2
    next = change({
      ...comment(next, "tiger"),
      beast: createTiger(
        isFar ? LEVEL.arena.left + 280 : LEVEL.arena.right - 280,
      ),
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
        next = change({ ...comment(next, beast.artist), fires: [] })
        next = hold(event(next, "evolve"), FREEZE.turn)
      }
      if (beast.mood === "cheated") {
        next = change(
          comment(next, beast.artist === "anime" ? "skates" : "stripes"),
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

  return introduce(next)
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
    furthest: Math.max(game.furthest, player.x),
  }
  return levelUps.length > 0 ? event(next, "levelUp") : next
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

  game = movePlayer(game, input)
  // There is no such lava on the moon.
  const trick = game.flight ? game.trick : stepTrick(game.trick, game.player)
  const hasRocks = game.rocksAt !== null && step >= game.rocksAt
  game = { ...game, trick }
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
      : terrainOf(
          trick,
          hasRocks,
          game.beast !== null || game.duel !== null,
          game.duel,
        ),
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
  return teach(before, game)
}
