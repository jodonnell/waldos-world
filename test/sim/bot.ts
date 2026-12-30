import { overlap } from "@/src/sim/box"
import { arenaOf, faceOf, hazardsOf, landOf, stepDuel } from "@/src/sim/duels"
import type { Game } from "@/src/sim/game"
import { YELL_STEPS } from "@/src/sim/beast"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { LEVEL } from "@/src/sim/level"
import { goonBox, stepGoon } from "@/src/sim/goon"
import { isAfloat } from "@/src/sim/moon"
import { fireBox, stepFire } from "@/src/sim/shots"
import { playerBox, RUN_SPEED, stepPlayer } from "@/src/sim/player"

/** What it can do in a duel. It holds on to one of these for a moment. */
const DUEL_INPUTS: readonly Input[] = [
  {},
  { left: true },
  { right: true },
  { jump: true },
  { jump: true, left: true },
  { jump: true, right: true },
  { down: true },
  { dash: true, left: true },
  { dash: true, right: true },
  { up: true },
  { up: true, left: true },
  { up: true, right: true },
  { down: true, left: true },
  { down: true, right: true },
  { lock: true },
].map((held) => ({ ...NO_INPUT, shoot: true, ...held }))
const HOLDS = 8
const AHEAD = 70

/**
 * For how many steps nothing hurts it, if it does this now. Of the whole game only the player and the
 * duel go on, as it looks ahead all the time.
 */
const lasts = (game: Game, input: Input): number => {
  let { player, duel, random } = game
  const { left, right } = duel ? arenaOf(duel) : LEVEL.arena
  for (let i = 0; i < AHEAD && duel; i += 1) {
    const now = i < HOLDS * 2 ? input : { ...input, jump: false, dash: false }
    player = stepPlayer(player, now, { left, right, ...landOf(duel) })
    if (player.inLava) return i
    ;({ duel, random } = stepDuel(duel, player, random))
    if (player.safe > 0) continue
    const box = playerBox(player)
    if (hazardsOf(duel).some((each) => overlap(each, box))) return i
  }
  return AHEAD
}

/** Stands still and points at its face. */
const aimed = ({ player, duel }: Game): Partial<Input> => {
  const face = faceOf(duel!)
  const chest = player.y - (player.isUpside ? -50 : 50)
  const [far, high] = [face.x - player.x, chest - face.y]
  const side = { left: far < 0, right: far > 0 }
  const aim = { up: high > Math.abs(far) / 2, down: -high > Math.abs(far) / 2 }
  if (Math.abs(high) > Math.abs(far) * 2) return { lock: true, ...aim }
  return { lock: true, ...aim, ...side }
}

/** A duel is different each time, so it tries out what would come of each. */
const duelInput = (game: Game): Input => {
  if (game.step % HOLDS !== 0) return game.player.last
  const duel = game.duel!
  const { left, right } = arenaOf(duel)
  // The house has sat down, and somebody has to go in.
  const isOpen = duel.name === "house" && duel.state.mood === "end"
  const goal = isOpen ? faceOf(duel).x : (left + right) / 2
  const aside = game.player.x - goal
  if (isOpen) {
    const isThere = Math.abs(aside) < 20
    return {
      ...NO_INPUT,
      left: !isThere && aside > 0,
      right: !isThere && aside < 0,
    }
  }
  // To the middle and shooting at its face from there, unless that hurts.
  const isAdrift = landOf(duel).pull === 0
  const home =
    Math.abs(aside) > 60
      ? isAdrift
        ? // There the gun pushes it the other way.
          { left: aside < 0, right: aside > 0 }
        : { up: true, left: aside > 0, right: aside < 0 }
      : aimed(game)
  const wanted = { ...NO_INPUT, shoot: true, ...home }
  let best = { input: wanted, long: lasts(game, wanted) }
  for (const input of DUEL_INPUTS) {
    if (best.long === AHEAD) break
    const long = lasts(game, input)
    if (long > best.long) best = { input, long }
  }
  return best.input
}

/** For how many steps nothing hurts it on the way up, if it goes this way. */
const floats = (game: Game, input: Input): number => {
  let { player, goons, fires } = game
  for (let i = 0; i < AHEAD; i += 1) {
    player = stepPlayer(player, input, game.terrain)
    goons = goons.map((goon) => stepGoon(goon, player).goon)
    fires = fires.map(stepFire)
    const box = playerBox(player)
    const isHit = [...goons.map(goonBox), ...fires.map(fireBox)].some((each) =>
      overlap(each, box),
    )
    if (isHit) return i
  }
  return AHEAD
}

/** Goes to below whoever is above it and shoots, or up, or out of the way. The gun pushes it there. */
const floatInput = (game: Game): Input => {
  if (game.step % HOLDS !== 0) return { ...game.player.last, dash: false }
  const { player, goons } = game
  const above = goons.find((goon) => goon.floats && goon.y < player.y)
  const aside = above ? above.x - player.x : 0
  const wanted = {
    ...NO_INPUT,
    shoot: true,
    ...(Math.abs(aside) > 30
      ? { left: aside > 0, right: aside < 0 }
      : above
        ? { up: true, lock: true }
        : { down: true }),
  }
  let best = { input: wanted, long: floats(game, wanted) }
  for (const input of DUEL_INPUTS) {
    if (best.long === AHEAD) break
    const long = floats(game, input)
    if (long > best.long) best = { input, long }
  }
  return best.input
}

/** Plays the game, not well, but well enough to get to the end of it. */
export const botInput = (game: Game): Input => {
  const { player, beast, fires, goons } = game
  if (game.duel) return duelInput(game)
  if (game.flight && isAfloat(game.flight)) return floatInput(game)
  // Lets go of the buttons now and then, so that they can be pressed again.
  const press = game.step % 4 !== 0
  const input = { ...NO_INPUT, shoot: true }

  const flame = fires.some(
    ({ kind, x, vx }) =>
      kind === "wave" &&
      Math.abs(x - player.x) < 130 &&
      Math.sign(player.x - x) === Math.sign(vx),
  )

  if (!beast) {
    const ahead = player.x + RUN_SPEED * 2
    const edge = game.terrain.pits.some(
      ({ left, right }) => player.x < left && ahead + 5 > left && right > left,
    )
    // It waits at the lake until there is a way across.
    const lake = game.terrain.pits[1]
    const isStuck =
      game.level === 1 &&
      game.terrain.platforms.length === 0 &&
      player.x > lake.left - 60 &&
      player.x < lake.left
    if (isStuck) return input
    const goon = goons.some(({ x }) => x > player.x && x - player.x < 110)
    const overPit = game.terrain.pits.some(
      ({ left, right }) => player.x > left && player.x < right,
    )
    const onRock = player.grounded && overPit
    return {
      ...input,
      right: true,
      // Held all the way up, for a whole jump.
      jump: player.grounded ? (edge || goon || onRock) && press : player.vy < 0,
      dash: overPit && player.vy > 5 && game.trick.sprung && press,
    }
  }

  const away = beast.x > player.x ? "left" : "right"
  const towards = beast.x > player.x ? "right" : "left"
  const distance = Math.abs(beast.x - player.x)
  if (beast.mood === "charge" || beast.mood === "skate") {
    return { ...input, jump: distance < 230 || !player.grounded }
  }
  if (beast.mood === "zip") {
    if (beast.plan === "fly") return { ...input, down: true }
    return { ...input, jump: distance < 380 || !player.grounded }
  }
  const isYelled = beast.mood === "yell" && beast.since > YELL_STEPS - 12
  if (beast.mood === "beam" || isYelled) return { ...input, down: true }
  if (beast.mood === "rush") {
    return { ...input, jump: distance < 210 || !player.grounded }
  }
  if (beast.mood === "leap") {
    const wall = away === "left" ? LEVEL.arena.left : LEVEL.arena.right
    const isTight = Math.abs(player.x - wall) < 220
    return { ...input, [isTight ? towards : away]: true, dash: press }
  }
  if (beast.mood === "pounce") {
    return { ...input, [towards]: true, dash: press }
  }
  if (flame) return { ...input, jump: true }
  // In a corner there is no way out, so it goes to where there is room.
  const middle = (LEVEL.arena.left + LEVEL.arena.right) / 2
  const isCornered = Math.abs(player.x - middle) > 260
  const isFree = away === (player.x > middle ? "left" : "right")
  if (isCornered && (isFree || distance > 420)) {
    return { ...input, [player.x > middle ? "left" : "right"]: true }
  }
  if (player.facing === (beast.x > player.x ? 1 : -1)) return input
  return { ...input, [towards]: true }
}
