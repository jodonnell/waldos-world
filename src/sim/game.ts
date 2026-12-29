import {
  beamBox,
  beastBox,
  biteBox,
  breathBoxes,
  createDragon,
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
  beginDuel,
  drawTigers,
  faceOf,
  hazardsOf,
  healthOf,
  hitDuel,
  landOf,
  makerOf,
  ROUNDS,
  stepDuel,
  targetsOf,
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
import { REMARKS, SCRIPT } from "./lines"
import { STEPS_PER_SECOND } from "./pace"
import { burn, createPlayer, hurt, playerBox, stepPlayer } from "./player"
import type { Player } from "./player"
import { seedRandom } from "./random"
import {
  fireBox,
  fireShot,
  isBrittle,
  isSolid,
  shotBox,
  stepFire,
  stepShot,
  type Fire,
  type Shot,
  type Weapon,
} from "./shots"
import { interrupt, queue, SILENCE, stepTalk, type Talk } from "./talk"
import { GROUND_Y, type Terrain } from "./terrain"
import { createTrick, stepTrick, type Trick } from "./trick"

export const SHOOT_EVERY = 8
const DEAD_STEPS = 100
const IDLE_STEPS = 8 * STEPS_PER_SECOND
/** From when Waldo says that something changes until it does. */
export const TELL_STEPS = 80
/** From meeting the dragon until Waldo changes the gun. */
const FIREPROOF_STEPS = 230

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
  [2750, "moreGoons"],
  [3180, "babyLava"],
  [LEVEL.arena.left - 250, "quiet"],
]

/** So near, something nearly has the player. */
const CLOSE = 26
/** Where the dragon stands at first. */
const DRAGON_X = LEVEL.arena.right - 300
const LAKE = BEATS.findIndex(([, name]) => name === "lake")

/** What happened in a step, for whoever shows it or makes it heard. */
export type GameEvent =
  | "jump"
  | "dash"
  | "shoot"
  | "hit"
  | "burnUp"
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
  | "breathe"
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
  kind: "hit" | "down" | "burnUp" | "sizzle" | "ground"
  weapon: Weapon
  x: number
  y: number
  vx: number
  vy: number
  /** What kind of bad guy it hit, and who went down. */
  who?: Kind
  goon?: Goon
}>

export type Game = Readonly<{
  step: number
  random: number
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
  /** Those that come in this game. Who dies meets the same one again. */
  tigers: Tigers
  weapon: Weapon
  /** The step in which a change comes that Waldo has told of. */
  rocksAt: number | null
  waterAt: number | null
  /** Steps for which the dragon has been burning. */
  burning: number
  talk: Talk
  /** How many of the beats he has told. */
  beats: number
  crossed: boolean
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

const createGoons = (seen: Seen): Goon[] =>
  LEVEL.goons.map((goon) => createGoon(goon, formOf(seen, goon.kind)))

export const createGame = (
  seed: number,
  seen = NOTHING_SEEN,
  crew = NEW_CREW,
): Game => {
  const trick = createTrick(LEVEL.trick)
  const { tigers, random } = drawTigers(seedRandom(seed))
  return {
    step: 0,
    random,
    phase: "playing",
    phaseSince: 0,
    player: createPlayer(LEVEL.start),
    terrain: terrainOf(trick, false, false),
    trick,
    goons: createGoons(seen),
    seen,
    crew,
    levelUps: [],
    streak: 0,
    misses: 0,
    furthest: LEVEL.start,
    isClose: false,
    shots: [],
    fires: [],
    beast: null,
    duel: null,
    tigers,
    weapon: "bullet",
    rocksAt: null,
    waterAt: null,
    burning: 0,
    talk: SILENCE,
    beats: 0,
    crossed: false,
    told: [],
    remarks: { dead: 0, burnt: 0, idle: 0 },
    checkpoint: LEVEL.start,
    reload: 0,
    idle: 0,
    changedAt: -Infinity,
    events: [],
    impacts: [],
    freeze: 0,
  }
}

/** Leaves out all that comes before the duel, to practise it. */
export const atDuel = (game: Game, tiger = game.tigers.abstract): Game => ({
  ...game,
  tigers: { ...game.tigers, [makerOf(tiger)]: tiger },
  player: createPlayer(LEVEL.arena.left + 200),
  duel: beginDuel(tiger),
  // He has said that already.
  trick: { ...game.trick, sprung: true },
  beats: BEATS.length,
  crossed: true,
  rocksAt: 0,
})

/** Has Waldo say at once what he says to something that just happened. */
const exclaim = (game: Game, ...beats: Beat[]): Game => ({
  ...game,
  talk: interrupt(
    beats.flatMap((beat) => [...SCRIPT[beat]]),
    game.step,
  ),
})

const once = (game: Game, beat: Beat): Game =>
  game.told.includes(beat)
    ? game
    : { ...exclaim(game, beat), told: [...game.told, beat] }

const remark = (game: Game, kind: keyof typeof REMARKS): Game => {
  const count = game.remarks[kind]
  const texts = REMARKS[kind]
  return {
    ...game,
    talk: interrupt([texts[count % texts.length]], game.step),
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
  const isDragon = game.beast?.kind === "dragon"
  // Who got that far doesn't have to beat all the tigers before it again.
  const isLate = isDragon || game.duel !== null
  const start = isLate ? LEVEL.arena.left + 200 : game.checkpoint
  return {
    ...game,
    phase: "playing",
    phaseSince: game.step,
    player: createPlayer(start),
    terrain: terrainOf(
      game.trick,
      game.rocksAt !== null && game.step >= game.rocksAt,
      isLate,
    ),
    goons: createGoons(game.seen),
    furthest: start,
    isClose: false,
    shots: [],
    fires: [],
    beast: isDragon ? createDragon(DRAGON_X) : null,
    duel: game.duel && beginDuel(game.duel.name),
    burning: 0,
    waterAt: null,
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
    if (burnt.hp < player.hp) next = remark(event(next, "hurt"), "burnt")
    player = burnt
  }
  return { ...next, player }
}

const shoot = (game: Game, input: Input): Game => {
  const reload = Math.max(0, game.reload - 1)
  const { player, weapon } = game
  if (!input.shoot || reload > 0 || player.dashLeft > 0) {
    return { ...game, reload }
  }
  const chest = player.y - (player.ducking ? 24 : 50)
  // Aimed up, the gun is held beside the head, as that is large.
  const beside = player.aim.y < 0 ? player.facing * 30 : 0
  const from = {
    x: player.x + player.aim.x * 40 + beside,
    y: chest + player.aim.y * 40,
  }
  const shots = [...game.shots, fireShot(weapon, from, player.aim)]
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
      weapon: shot.kind,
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
      const breaks = isBrittle(fire)
      if (shot.kind === "water" || breaks)
        fires = fires.filter((each) => each !== fire)
      const kind = breaks ? "hit" : shot.kind === "water" ? "sizzle" : "burnUp"
      next = event(next, kind)
      end(kind, shot)
      continue
    }
    if (beast && !isHidden(beast) && overlap(beastBox(beast), box)) {
      const hit = hitBeast(beast, shot.kind)
      const burnt = hit === beast && beast.kind === "dragon"
      if (hit !== beast || burnt) {
        next = event(next, burnt ? "burnUp" : "hit")
        end(burnt ? "burnUp" : "hit", shot, { who: beast.kind })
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

const moveEnemies = (game: Game): Game => {
  const { player } = game
  const stepped = game.goons.map((goon) => stepGoon(goon, player))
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
    return event(next, waves ? "slam" : isBrittle(made[0]) ? "throw" : "spit")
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
      .filter(({ x }) => Math.abs(x - player.x) < IN_SIGHT)
      .map(({ kind }) => kind),
  )
  // Whoever else draws the tiger is done with it at once.
  const isWaldos = beast?.kind === "dragon" || beast?.artist === "waldo"
  if (beast && isWaldos && beast.mood !== "drawn") kinds.add(beast.kind)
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
    (beast !== null && breathBoxes(beast).some((fire) => overlap(fire, box))) ||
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
  const redrawn = { ...exclaim(game, round), beast, duel: null, fires: [] }
  return hold(change(redrawn), FREEZE.turn)
}

/** Has Waldo tell his story, and change it. */
const tell = (before: Game, game: Game): Game => {
  let next = game
  const { step, player } = game

  const beat = BEATS[next.beats]
  if (beat && player.x >= beat[0]) {
    const [, name] = beat
    // Up to the lake he finishes what he was saying. There, nobody gets on
    // without him, so he drops it, and from then on he keeps up.
    const isLate =
      (name === "goons" || name === "bird") && next.talk.next.length > 0
    if (name === "lake") next = exclaim(next, "lake", "rocks")
    else if (next.beats > LAKE) next = exclaim(next, name)
    else if (!isLate) {
      next = { ...next, talk: queue(next.talk, SCRIPT[name]) }
    }
    next = { ...next, beats: next.beats + 1 }
  }
  // He draws the rocks as he says so, or once he is quiet if he never got to it.
  const { said, next: waiting } = next.talk
  const saysRocks = said?.text === SCRIPT.rocks[0]
  const isQuiet = !said && waiting.length === 0
  if (next.rocksAt === null && next.beats > LAKE && (saysRocks || isQuiet)) {
    next = { ...next, rocksAt: step + TELL_STEPS }
  }
  if (step === next.rocksAt) next = change(next)

  if (next.trick.sprung && !before.trick.sprung) {
    next = change(exclaim(next, "wider"))
  }
  if (!next.crossed && player.grounded && player.x > next.trick.pit.right) {
    next = { ...next, crossed: true }
    if (next.trick.sprung) next = exclaim(next, "crossed")
  }

  const { beast } = next
  if (!beast && !next.duel && player.x > LEVEL.arena.left + 300) {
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
        next = change({ ...exclaim(next, beast.artist), fires: [] })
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
      if (beast.mood === "inhale") next = event(next, "inhale")
      if (beast.mood === "breathe") next = event(next, "breathe")
      if (beast.mood === "rush") next = event(next, "rustle")
      if (beast.mood === "leap") next = event(next, "roar")
      if (beast.mood === "bald") next = once(next, "bald")
      if (beast.mood === "doused") next = exclaim(next, "doused")
      if (beast.mood === "rising" && before.beast.mood === "doused") {
        next = change(exclaim(next, "lighter"))
      }
      if (beast.mood === "beaten") {
        next = event(
          {
            ...exclaim(next, "won"),
            phase: "won",
            phaseSince: step,
            fires: [],
          },
          "win",
        )
        next = hold(next, FREEZE.win)
      }
    }
  }

  if (beast?.kind === "dragon" && next.weapon === "bullet") {
    if (beast.mood !== "drawn") {
      next = { ...next, burning: next.burning + 1 }
      if (next.burning === 60) next = exclaim(next, "fireproof")
      if (next.burning === FIREPROOF_STEPS) {
        next = { ...exclaim(next, "water"), waterAt: step + TELL_STEPS }
      }
    }
    if (step === next.waterAt) next = change({ ...next, weapon: "water" })
  }
  return next
}

/** What the bad guys are heard doing. */
const NOISES: readonly GameEvent[] = [
  "spit",
  "throw",
  "slam",
  "crash",
  "sizzle",
  "burnUp",
  "charge",
  "beam",
  "growl",
  "rustle",
  "roar",
  "inhale",
  "breathe",
]
const BIG: readonly string[] = ["strong", "tiger", "dragon"]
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
      waterAt:
        game.waterAt !== null && step <= game.waterAt
          ? game.waterAt + 1
          : game.waterAt,
    }
  }

  if (game.phase === "dead") {
    return step - game.phaseSince < DEAD_STEPS ? game : respawn(game)
  }
  const isNewPress = input.jump && !before.player.last.jump
  if (game.phase === "won" && !game.talk.said && isNewPress) {
    return createGame(game.random, game.seen, game.crew)
  }

  game = movePlayer(game, input)
  const trick = stepTrick(game.trick, game.player)
  const hasRocks = game.rocksAt !== null && step >= game.rocksAt
  game = { ...game, trick }
  game = moveShots(shoot(game, input))
  game = watch(moveEnemies(game))
  if (game.phase === "playing") game = hurtPlayer(game)
  game = tell(before, game)

  const { player } = game
  const reached = LEVEL.checkpoints.filter((x) => player.x >= x)
  const isIdle = Object.values(input).every((held) => !held)
  game = {
    ...game,
    terrain: terrainOf(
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
