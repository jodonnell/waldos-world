import { LEVEL } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import type { Fire } from "@/src/sim/shots"
import { turnOf } from "./artists"
import type { Spot } from "./background"
import { createWall, popOf, type Drawings } from "./drawings"
import { spread } from "./doodle/strokes"

/** How long Waldo's own is left alone, and how soon the next of the kids has a go at it. */
const PACE = { wait: 1.2 * STEPS_PER_SECOND, every: 4.5 * STEPS_PER_SECOND }
/** Paler than who plays and who attacks, so that they stand out. */
const FAINT = 0.52
const TREE = 0.68

/** How wide the rock is that the kids draw. */
const ROCK_WIDTH = 176

type View = Readonly<{ left: number; right: number }>

/** What Waldo has drawn that the kids then draw as well, over and over. */
export const createGallery = (drawings: Drawings) => {
  const behind = createWall(drawings)
  const front = createWall(drawings)
  /** When each thing was ready for somebody else, and when it last changed hands. */
  let known = new Map<
    string,
    { since: number; turn: number; look: string; at: number }
  >()

  /** Whose turn it is with a thing, and how much larger that makes it just now. */
  const handled = (name: string, time: number) => {
    const old = known.get(name) ?? { since: time, turn: 0, look: "", at: time }
    const turn = turnOf(name, time - old.since, PACE)
    if (turn === 0) {
      known.set(name, old)
      return null
    }
    const kid = drawings.artistOf(name, turn)
    const look = drawings.lookOf(kid)
    const isSame = turn === old.turn && look === old.look
    const now = isSame ? old : { ...old, turn, look, at: time }
    known.set(name, now)
    return { kid, pop: popOf(time - now.at) }
  }
  const nameOf = ({ name, at }: Spot) => `${name} ${at[0]}`

  return {
    behind: behind.view,
    front: front.view,
    /** The page is empty again. */
    clear() {
      known = new Map()
    },
    begin() {
      behind.clear()
      front.clear()
    },
    /** Whether it is no longer Waldo's. */
    isTaken: (spot: Spot): boolean => (known.get(nameOf(spot))?.turn ?? 0) > 0,
    showSpots(
      spots: readonly Spot[],
      { left, right }: View,
      time: number,
      seed: number,
    ) {
      for (const spot of spots) {
        const [x, y] = spot.at
        const isTree = spot.isPainted
        const wide = isTree ? 330 : 110
        if (x < left - wide || x > right + wide) continue
        const now = handled(nameOf(spot), time)
        if (!now) continue
        const turn = (spread(seed + x) - 0.5) * (isTree ? 0.008 : 0.035)
        behind.hang(
          now.kid,
          spot.name,
          { x, y },
          {
            size: now.pop,
            turn,
            alpha: isTree ? TREE : FAINT,
          },
        )
      }
    },
    isRockTaken: (index: number): boolean =>
      (known.get(`rock ${index}`)?.turn ?? 0) > 0,
    showRocks(time: number) {
      LEVEL.rocks.forEach(({ left, right, y }, index) => {
        const now = handled(`rock ${index}`, time)
        if (!now) return
        const at = { x: (left + right) / 2, y: y + 2 }
        const size = ((right - left) / ROCK_WIDTH) * now.pop
        front.hang(now.kid, "rock", at, { size, high: now.pop })
      })
    },
    /** Shows what somebody throws, if the kids draw that. */
    showFire(
      { kind, vx }: Fire,
      at: Readonly<{ x: number; y: number }>,
      time: number,
    ): boolean {
      if (kind === "wave" || kind === "stripe") return false
      // It flies as fast as it did at first, by which it is known again.
      const kid = drawings.artistOf(`${kind} ${vx.toFixed(3)}`, 1)
      const flip = vx < 0
      if (kind === "spiky") {
        front.hang(kid, "spiky", at, { turn: time / 7 })
      } else if (kind === "ball") {
        front.hang(kid, "ball", at, { flip })
      } else {
        const high = 1 + Math.sin(time * 0.9) * 0.1
        front.hang(kid, "fire", { x: at.x, y: at.y + 22 }, { flip, high })
      }
      return true
    },
  }
}
