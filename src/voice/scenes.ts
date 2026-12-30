import { TIGERS } from "@/src/sim/duels"
import { atDuel, createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { LEVEL } from "@/src/sim/level"
import { KIDS, REMARKS } from "@/src/sim/lines"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { SILENCE, stepsFor } from "@/src/sim/talk"
import { botInput } from "@/test/sim/bot"

/*
 * Where in the game each line is said. A bot plays all of it, so that it is always as the game is
 * now: from the start of a scene, the same buttons give it again.
 */

export type Scene = Readonly<{ start: Game; inputs: readonly Input[] }>
type Found = readonly [text: string, scene: Scene]
type Way = (game: Game) => Input

const BEFORE = 2 * STEPS_PER_SECOND
const AFTER = 2.5 * STEPS_PER_SECOND
const MOST = 20_000
const TELLS = Object.keys(LEVEL.tells).length

/** Everything that is said for the first time while it is played in one way. */
function* played(start: Game, way: Way, most = MOST): Generator<Found | null> {
  const heard = new Set<string>()
  let game = start
  // Those that were just seen. A game is never changed, so they are only looked at again.
  let seen: { game: Game; input: Input }[] = []
  let open: { text: string; from: Game; inputs: Input[]; left: number }[] = []
  for (let i = 0; i < most || open.length > 0; i += 1) {
    const input = way(game)
    seen.push({ game, input })
    if (seen.length > BEFORE * 2) seen = seen.slice(-BEFORE)
    for (const each of open) {
      each.inputs.push(input)
      each.left -= 1
    }
    game = stepGame(game, input)
    const text = game.talk.said?.text
    if (text && !heard.has(text) && i < most) {
      heard.add(text)
      const before = seen.slice(-BEFORE)
      open.push({
        text,
        from: before[0].game,
        inputs: before.map((each) => each.input),
        left: Math.ceil(stepsFor(text)) + AFTER,
      })
    }
    for (const { text, from, inputs, left } of open) {
      if (left <= 0) yield [text, { start: from, inputs }]
    }
    open = open.filter(({ left }) => left > 0)
    // Now and then something else gets its turn.
    if (i % 20 === 0) yield null
    if (game.phase === "won" && !game.talk.said && open.length === 0) return
  }
}

const still: Way = () => NO_INPUT
/** Lets him finish, which the bot doesn't, but not while anything is after it. */
const patient: Way = (game) =>
  game.talk.said && !game.beast && !game.duel && !isInDanger(game)
    ? NO_INPUT
    : botInput(game)
const isInDanger = ({ player, goons, flight }: Game) =>
  !player.grounded ||
  (flight !== null && flight.mood === "up") ||
  goons.some(({ x }) => Math.abs(x - player.x) < 300)
/** Runs into the lava. */
const rash: Way = () => ({ ...NO_INPUT, right: true })
/** Jumps over the last lava, and dashes as it gets wider. */
const leaping: Way = ({ player, trick }) => ({
  ...NO_INPUT,
  right: true,
  jump: player.x > trick.pit.left - 40 && player.x < trick.pit.right,
  dash: trick.sprung && player.vy > 4,
})
/** The folded tiger as only one of them has drawn it, which seldom happens. */
const foldedByOne = (): Game => {
  const game = atDuel(createGame(2), "fold")
  if (game.duel?.name !== "fold") return game
  const { state } = game.duel
  const strips = state.strips.map((strip) => ({
    ...strip,
    style: "weird" as const,
  }))
  return { ...game, duel: { ...game.duel, state: { ...state, strips } } }
}

/** All scenes, with nothing now and then in between, so that the page can do something else. */
export function* searchScenes(): Generator<Found | null> {
  const level = (number: 1 | 2) => createGame(1, undefined, undefined, number)
  yield* played(level(1), patient)
  yield* played(level(2), patient)
  for (const tiger of TIGERS) {
    yield* played(atDuel(createGame(2), tiger), botInput)
  }
  yield* played(foldedByOne(), botInput, 900)
  // He has introduced everybody already, or he would never be quiet.
  const introduced = KIDS.map(({ text }) => text)
  const fresh = { ...createGame(1), introduced }
  for (const [dead] of REMARKS.dead.entries()) {
    // Each at another tiger.
    const start = atDuel(createGame(2), TIGERS[dead % TIGERS.length])
    const player = { ...start.player, hp: 1 }
    const remarks = { ...start.remarks, dead }
    yield* played({ ...start, player, remarks, talk: SILENCE }, still, 3000)
  }
  for (const [beats, x] of Object.values(LEVEL.tells).entries()) {
    const player = { ...fresh.player, x: Math.max(LEVEL.start, x - 200) }
    const goons = fresh.goons.filter(({ min }) => min > x)
    yield* played({ ...fresh, beats, player, goons }, botInput, 900)
  }
  // Over the last lava, by who isn't caught by it.
  const x = LEVEL.trick.left - 400
  const player = { ...fresh.player, x }
  const crosses = { ...fresh, beats: TELLS, goons: [], player, talk: SILENCE }
  yield* played(crosses, leaping, 900)
  // The house isn't hit by itself in each fight.
  for (const seed of [3, 4, 5]) {
    const start = atDuel(createGame(seed), "house")
    yield* played({ ...start, introduced }, botInput, 5000)
  }
  for (const [burnt] of REMARKS.burnt.entries()) {
    const x = LEVEL.pits[0].left - 300
    const player = { ...fresh.player, x }
    const remarks = { ...fresh.remarks, burnt }
    // He has told all that there is to tell.
    yield* played(
      { ...fresh, beats: TELLS, goons: [], player, remarks, talk: SILENCE },
      rash,
      600,
    )
  }
  for (const [idle] of REMARKS.idle.entries()) {
    const remarks = { ...fresh.remarks, idle }
    yield* played({ ...fresh, beats: 1, remarks, talk: SILENCE }, still, 900)
  }
}

/** The first moment of each line. */
export function* findScenes(): Generator<Found> {
  const known = new Set<string>()
  for (const found of searchScenes()) {
    if (!found || known.has(found[0])) continue
    known.add(found[0])
    yield found
  }
}
