import type { Crew } from "@/src/sim/crew"
import type { Boss } from "@/src/sim/duels"
import type { Seen } from "@/src/sim/evolve"
import type { Game, Level } from "@/src/sim/game"
import type { Input } from "@/src/sim/input"

type Beginning = Readonly<{
  seed: number
  seen?: Seen
  crew?: Crew
  level?: Level
  isAtDuel?: boolean
  duel?: Boss
}>

/** With the same rules, the beginning and the buttons give the same game again. */
type Recording = Beginning &
  Readonly<{
    id: number
    keys: readonly (keyof Input)[]
    /** What was held, and for how many steps: a bit for each of the keys. */
    held: [number, number][]
    /** Where it hurt. This can still be read once the rules have changed. */
    hurts: { step: number; by: string; x: number }[]
    /** From which step on there were how many hearts, as it can be changed at any time. */
    hearts: { step: number; most: number }[]
    steps: number
    end: Game["phase"]
  }>

const KEYS: readonly (keyof Input)[] = [
  "left",
  "right",
  "up",
  "down",
  "jump",
  "shoot",
  "dash",
  "lock",
  "isInvincible",
]
const SEND_EVERY = 20 * 60

const whereOf = ({ beast, duel }: Game) =>
  duel
    ? `duel ${duel.name} ${duel.state.mood}`
    : beast
      ? `${beast.kind} ${beast.artist} ${beast.mood}`
      : "level"

/** Keeps how a game is played, so that it can be tuned by it. */
export const createRecorder = (send: (recording: Recording) => void) => {
  let recording: Recording | null = null
  const save = () => {
    if (recording && recording.steps > 0) send(recording)
  }
  return {
    save,
    begin(beginning: Beginning) {
      save()
      recording = {
        ...beginning,
        id: Date.now(),
        keys: KEYS,
        held: [],
        hurts: [],
        hearts: [],
        steps: 0,
        end: "playing",
      }
    },
    step(input: Input, game: Game) {
      if (!recording) return
      const now = KEYS.reduce(
        (sum, key, index) => sum + (input[key] ? 2 ** index : 0),
        0,
      )
      // It is added to in place, as this gets long and must not hold up the game.
      const { held, hurts, hearts } = recording
      const last = held.at(-1)
      if (last?.[0] === now) last[1] += 1
      else held.push([now, 1])
      const steps = recording.steps + 1
      const { most } = game.player
      if (hearts.at(-1)?.most !== most) hearts.push({ step: steps, most })
      if (game.events.includes("hurt")) {
        hurts.push({ step: steps, by: whereOf(game), x: game.player.x })
      }
      recording = { ...recording, steps, end: game.phase }
      if (steps % SEND_EVERY === 0) save()
    },
  }
}
