import type { Game } from "@/src/sim/game"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { DUEL_LEFT } from "@/src/sim/duels"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"

/** How the kid feels, which is seen in its face and in how it stands. */
export type Feeling = Readonly<{
  kind:
    | "calm"
    | "fierce"
    | "glad"
    | "cheering"
    | "startled"
    | "afraid"
    | "bracing"
    | "ashamed"
    | "panicking"
    | "burnt"
    | "hurt"
    | "bored"
  /** Steps since it began. */
  age: number
  /** Where it looks: to a side, and up or down, from -1 to 1. */
  look: Readonly<{ x: number; y: number }>
  /** One more hit, and it is over. */
  isWeak: boolean
}>
type Kind = Feeling["kind"]

/** What passes again after so many steps, the strongest first. */
const PASSING = [
  ["burnt", 100],
  ["hurt", 48],
  ["startled", 65],
  ["glad", 60],
] as const
const BORED_STEPS = 6 * STEPS_PER_SECOND
const YELL_SCARES_AT = 70
const IN_SIGHT = 520

/** What it feels all the while that something is as it is now. */
const lasting = (game: Game, still: number): Kind => {
  const { player, beast, duel, terrain, phase } = game
  if (phase === "won") return "cheering"
  const isOverPit = terrain.pits.some(
    ({ left, right }) => player.x > left && player.x < right,
  )
  if (!player.grounded && isOverPit && player.vy > 6) return "panicking"
  if (player.y > GROUND_Y + 5) return "panicking"
  if (duel?.state.mood === "eaten") return "panicking"
  switch (beast?.mood) {
    case "stalk":
    case "crouch":
    case "rush":
    case "leap":
    case "inhale":
      return "afraid"
    case "beam":
    case "breathe":
      return "bracing"
    case "bald":
      return "ashamed"
    case "yell":
      if (beast.since > YELL_SCARES_AT) return "afraid"
  }
  if (player.last.shoot || player.dashLeft > 0) return "fierce"
  return still > BORED_STEPS && !beast && !duel ? "bored" : "calm"
}

/** Whatever is the most dangerous now, if it is near enough to be seen. */
const watched = ({ player, beast, duel, fires, goons }: Game) => {
  // Up at its head, or at what dangles in its mouth.
  if (duel) {
    const { isInside, head } = duel.state
    const at = isInside ? { x: PAGE_WIDTH / 2, y: 250 } : head
    return { x: at.x + DUEL_LEFT, y: at.y }
  }
  const far = ({ x, y }: { x: number; y: number }) =>
    Math.hypot(x - player.x, y - player.y)
  const near = [...fires, ...goons]
    .filter((each) => far(each) < (beast ? IN_SIGHT / 3 : IN_SIGHT))
    .toSorted((a, b) => far(a) - far(b))
  return near[0] ?? beast
}

export const createFeelings = () => {
  let kind: Kind = "calm"
  let since = 0
  let still = 0
  let look = { x: 0, y: 0 }
  const felt = new Map<Kind, number>()

  return {
    see(game: Game) {
      const { player, events, step } = game
      // A new game has begun.
      if (step < since) {
        felt.clear()
        since = 0
      }
      if (events.includes("hurt")) {
        // Only lava throws it up like this.
        felt.set(player.vy < -15 && !player.grounded ? "burnt" : "hurt", step)
      }
      if (events.includes("scribble") || events.includes("roar")) {
        felt.set("startled", step)
      }
      const good = ["goonDown", "reel", "crash"] as const
      if (good.some((each) => events.includes(each))) felt.set("glad", step)

      const isStill = player.vx === 0 && player.grounded && !player.last.shoot
      still = isStill && events.length === 0 ? still + 1 : 0

      const passing = PASSING.find(
        ([each, steps]) => step - (felt.get(each) ?? -Infinity) < steps,
      )
      const next = passing?.[0] ?? lasting(game, still)
      if (next !== kind) since = step
      kind = next

      const at = watched(game)
      const chest = player.y - 60
      const long = at ? Math.hypot(at.x - player.x, at.y - chest) || 1 : 1
      const to = at
        ? { x: (at.x - player.x) / long, y: (at.y - chest) / long }
        : isStill && game.talk.said
          ? // Up at what Waldo says.
            { x: 0.2, y: -1 }
          : player.aim
      look = {
        x: look.x + (to.x - look.x) * 0.25,
        y: look.y + (to.y - look.y) * 0.25,
      }
    },
    now: (game: Game): Feeling => ({
      kind,
      age: game.step - since,
      look,
      isWeak: game.player.hp === 1,
    }),
  }
}
