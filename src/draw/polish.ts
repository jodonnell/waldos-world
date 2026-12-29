import type { Beast } from "@/src/sim/beast"
import type { Game } from "@/src/sim/game"
import type { Goon } from "@/src/sim/goon"
import { STEPS_PER_SECOND } from "@/src/sim/pace"

/** How long Waldo works on one until it is as beautiful as can be. */
const GOON_STEPS = 9 * STEPS_PER_SECOND
const BEAST_STEPS = 20 * STEPS_PER_SECOND
/** He comes back to it so many times, and each time stays for a while. */
const VISITS = 5
const STAY = 0.45

type Key = string
type Place = Readonly<{ x: number; y: number }>

/** Each keeps to its own ground, by which it is known again. */
const goonKey = ({ kind, min }: Goon): Key => `${kind} ${min}`

/** How far Waldo is with each of the bad guys, for as long as they live. */
export const createPolish = () => {
  let steps = new Map<Key, number>()
  const part = (key: Key, all: number) =>
    Math.min(1, (steps.get(key) ?? 0) / all)
  const ofGoon = (goon: Goon) => part(goonKey(goon), GOON_STEPS)
  const ofBeast = (kind: Beast["kind"]) => part(kind, BEAST_STEPS)

  return {
    /** Lets steps go by, in which he works on those that can be seen. */
    pass(
      { goons, beast }: Game,
      passed: number,
      view: Readonly<{ left: number; right: number }>,
    ) {
      const next = new Map<Key, number>()
      const keep = (key: Key, isWorkedOn: boolean) =>
        next.set(key, (steps.get(key) ?? 0) + (isWorkedOn ? passed : 0))
      for (const goon of goons) {
        keep(goonKey(goon), goon.x > view.left && goon.x < view.right)
      }
      if (beast) keep(beast.kind, beast.mood !== "drawn")
      // The tiger is still there, under the dragon.
      if (beast?.kind === "dragon") keep("tiger", false)
      steps = next
    },
    ofGoon,
    ofBeast,
    /** Of what they throw, which is as good as the best of them. */
    best: ({ goons, beast }: Game) =>
      Math.max(0, ...goons.map(ofGoon), beast ? ofBeast(beast.kind) : 0),
    /** Whom his pencil is at now, if it is at one. */
    at({ goons, beast }: Game): Place | null {
      const isAt = (done: number) =>
        done > 0 && done < 1 && (done * VISITS) % 1 < STAY
      if (beast) return isAt(ofBeast(beast.kind)) ? beast : null
      const goon = goons.find((each) => isAt(ofGoon(each)))
      return goon ? { x: goon.x, y: goon.y - 40 } : null
    },
  }
}
