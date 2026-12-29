import {
  beamBox,
  beastBox,
  biteBox,
  createDragon,
  createTiger,
  hitBeast,
  isDangerous,
  isHidden,
  stepBeast,
  type Beast,
} from "./beast"
import { overlap } from "./box"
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

/** Where a shot ended, and how it flew. */
export type Impact = Readonly<{
  kind: "hit" | "down" | "burnUp" | "sizzle" | "ground"
  weapon: Weapon
  x: number
  y: number
  vx: number
  vy: number
  /** Who went down. */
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
  shots: readonly Shot[]
  fires: readonly Fire[]
  beast: Beast | null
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
): Terrain => ({
  left: isFighting ? LEVEL.arena.left : LEVEL.left,
  right: LEVEL.arena.right,
  pits: [...LEVEL.pits, trick.pit],
  platforms: hasRocks ? LEVEL.rocks : [],
})

const createGoons = (seen: Seen): Goon[] =>
  LEVEL.goons.map((goon) => createGoon(goon, formOf(seen, goon.kind)))

export const createGame = (seed: number, seen = NOTHING_SEEN): Game => {
  const trick = createTrick(LEVEL.trick)
  return {
    step: 0,
    random: seedRandom(seed),
    phase: "playing",
    phaseSince: 0,
    player: createPlayer(LEVEL.start),
    terrain: terrainOf(trick, false, false),
    trick,
    goons: createGoons(seen),
    seen,
    shots: [],
    fires: [],
    beast: null,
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
  const start = isDragon ? LEVEL.arena.left + 200 : game.checkpoint
  return {
    ...game,
    phase: "playing",
    phaseSince: game.step,
    player: createPlayer(start),
    terrain: terrainOf(game.trick, game.terrain.platforms.length > 0, isDragon),
    goons: createGoons(game.seen),
    shots: [],
    fires: [],
    beast: isDragon ? createDragon(LEVEL.arena.right - 300) : null,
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
  let { beast } = game
  let goons = [...game.goons]
  let fires = [...game.fires]
  const shots: Shot[] = []
  const impacts: Impact[] = []
  const end = (kind: Impact["kind"], shot: Shot, goon?: Goon) => {
    const { x, y, vx, vy } = shot
    // It may be well inside already: it hit a little before.
    impacts.push({
      kind,
      weapon: shot.kind,
      x: x - vx / 2,
      y: y - vy / 2,
      vx,
      vy,
      goon,
    })
  }
  for (const shot of game.shots.map(stepShot)) {
    const box = shotBox(shot)
    // In a fight, all of the arena is seen.
    const isFar = Math.abs(shot.x - game.player.x) > SHOT_REACH
    if (isFar && !beast) continue
    if (shot.life <= 0) {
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
      end(hit.hp > 0 ? "hit" : "down", shot, hit)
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
        end(burnt ? "burnUp" : "hit", shot)
      }
      beast = hit
      continue
    }
    shots.push(shot)
  }
  return { ...next, shots, goons, fires, beast, impacts }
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

const hurtPlayer = (game: Game): Game => {
  const { player, beast } = game
  const box = playerBox(player)
  const beam = beast && beamBox(beast)
  const touched =
    game.goons.some((goon) => overlap(goonBox(goon), box)) ||
    game.fires.some((fire) => overlap(fireBox(fire), box)) ||
    (beast && isDangerous(beast) && overlap(biteBox(beast), box)) ||
    (beam && overlap(beam, box))
  if (!touched || player.safe > 0) return game
  const hit = event({ ...game, player: hurt(player) }, "hurt")
  return hold(hit, FREEZE.hurt)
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
  if (!beast && player.x > LEVEL.arena.left + 300) {
    next = change({
      ...exclaim(next, "tiger"),
      beast: createTiger(LEVEL.arena.right - 280),
      checkpoint: LEVEL.checkpoints[LEVEL.checkpoints.length - 1],
    })
  }
  if (beast && before.beast) {
    if (beast.kind !== before.beast.kind) {
      next = change({ ...exclaim(next, "dragon"), fires: [] })
      next = hold(next, FREEZE.turn)
    }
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

export const stepGame = (before: Game, input: Input): Game => {
  const step = before.step + 1
  let game: Game = {
    ...before,
    step,
    events: [],
    impacts: [],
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
    return createGame(game.random, game.seen)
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
    terrain: terrainOf(trick, hasRocks, game.beast !== null),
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
  return game
}
