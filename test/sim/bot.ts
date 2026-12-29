import { overlap } from "@/src/sim/box"
import { faceOf, hazardsOf, landOf, stepDuel } from "@/src/sim/duels"
import type { Game } from "@/src/sim/game"
import { YELL_STEPS } from "@/src/sim/beast"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { LEVEL } from "@/src/sim/level"
import { BLOCK, WALL } from "@/src/sim/race"
import { GROUND_Y } from "@/src/sim/terrain"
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
].map((held) => ({ ...NO_INPUT, shoot: true, ...held }))
const HOLDS = 8
const AHEAD = 70

/**
 * For how many steps nothing hurts it, if it does this now. Of the whole game only the player and the
 * duel go on, as it looks ahead all the time.
 */
const lasts = (game: Game, input: Input): number => {
  let { player, duel, random } = game
  const { left, right } = LEVEL.arena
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
  const [far, high] = [face.x - player.x, player.y - 50 - face.y]
  const side = { left: far < 0, right: far > 0 }
  if (high > Math.abs(far) * 2) return { up: true }
  return { lock: true, up: high > Math.abs(far) / 2, ...side }
}

/** Where a shot up at an angle gets to whoever is up in the lane above. */
const underneath = (game: Game): Partial<Input> => {
  const face = faceOf(game.duel!)
  const far = face.x - game.player.x - (game.player.y - 50 - face.y)
  if (Math.abs(far) < 70) return { lock: true, up: true, right: true }
  return { up: true, left: far < 0, right: far > 0 }
}

/** A duel is different each time, so it tries out what would come of each. */
const duelInput = (game: Game): Input => {
  if (game.step % HOLDS !== 0) return game.player.last
  const aside = game.player.x - (LEVEL.arena.left + LEVEL.arena.right) / 2
  // To the middle and shooting at its face from there, unless that hurts.
  const home =
    game.duel?.name === "race"
      ? underneath(game)
      : Math.abs(aside) > 60
        ? { up: true, left: aside > 0, right: aside < 0 }
        : aimed(game)
  const wanted = { ...NO_INPUT, shoot: true, ...home }
  let best = { input: wanted, long: lasts(game, wanted) }
  // Waldo is above it in a race, so it shoots up whatever else it does.
  const isRace = game.duel?.name === "race"
  for (const held of DUEL_INPUTS) {
    const input = isRace && !held.down ? { ...held, up: true } : held
    if (best.long === AHEAD) break
    const long = lasts(game, input)
    if (long > best.long) best = { input, long }
  }
  return best.input
}

/** It climbs what Waldo has dropped, to get over the wall that is behind it. */
const climb = (game: Game): Input | null => {
  if (game.duel?.name !== "race") return null
  const { things } = game.duel.state
  const x = game.player.x - LEVEL.arena.left
  const wall = things.find((each) => each.kind === "wall" && each.x > x - 200)
  const block = things.findLast(
    ({ kind, x: left }) => kind === "block" && wall && left < wall.x,
  )
  if (!wall || !block || block.x > 760) return null
  const { player } = game
  const input = { ...NO_INPUT, shoot: true, up: true }
  if (wall.x + WALL.wide < x) return player.grounded ? null : input
  const isOver = player.y < GROUND_Y - BLOCK.high
  const isUp = player.grounded && player.y < GROUND_Y
  // The page goes by, so it jumps on the spot and what comes gets under it.
  if (!player.grounded) {
    return { ...input, right: isOver && wall.x - x < 130, jump: player.vy < 0 }
  }
  if (isUp) return { ...input, right: true, jump: wall.x - x < 130 }
  // Not under it as it falls, and with some room for a run-up.
  if (block.x - x > 145) return { ...input, left: x > 420 }
  return { ...input, jump: !player.last.jump }
}

/** Plays the game, not well, but well enough to get to the end of it. */
export const botInput = (game: Game): Input => {
  const { player, beast, fires, goons } = game
  if (game.duel) return climb(game) ?? duelInput(game)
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
