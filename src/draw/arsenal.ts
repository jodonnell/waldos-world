import type { Game, Impact } from "@/src/sim/game"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import type { Player } from "@/src/sim/player"
import type { Shot, Weapon } from "@/src/sim/shots"
import { lot, turnOf } from "./artists"
import { createWall, popOf, type Drawing, type Drawings } from "./drawings"
import type { Point } from "./doodle/strokes"

/** How soon somebody else draws the player a gun, and how soon the next one does. */
const PACE = { wait: 3 * STEPS_PER_SECOND, every: 9 * STEPS_PER_SECOND }
const GUNS: Readonly<Record<Weapon, Drawing>> = {
  bullet: "gun",
  water: "soaker",
}
const SHOTS: Readonly<Record<Weapon, Drawing>> = {
  bullet: "bullet",
  water: "drop",
}
/** From the hand to where the shots come out. */
const MUZZLE = 78
/** How large each hit is, and for how many steps it is seen. */
const BOOMS: Readonly<
  Record<Impact["kind"], Readonly<{ size: number; life: number }>>
> = {
  hit: { size: 0.75, life: 8 },
  down: { size: 1.7, life: 15 },
  burnUp: { size: 0.3, life: 5 },
  sizzle: { size: 0.4, life: 7 },
  ground: { size: 0.36, life: 6 },
}

type Boom = Readonly<{
  x: number
  y: number
  size: number
  life: number
  turn: number
  age: number
}>

/** The gun and all that comes out of it, once one of the kids has drawn it. */
export const createArsenal = (drawings: Drawings) => {
  const shots = createWall(drawings)
  const front = createWall(drawings)
  let booms: Boom[] = []
  let count = 0
  let look = ""
  let changedAt = -Infinity

  const turnAt = (time: number) => turnOf("gun", time, PACE)

  return {
    /** Behind the player, for the shots to come out of the gun. */
    behind: shots.view,
    front: front.view,
    /** Whether it is still the one that Waldo drew. */
    isWaldos: (time: number): boolean => turnAt(time) === 0,
    see(game: Game) {
      if (game.freeze === 0 || game.impacts.length > 0) {
        booms = booms
          .map((boom) => ({ ...boom, age: boom.age + 1 }))
          .filter(({ age, life }) => age < life)
      }
      if (turnAt(game.step) === 0) return
      for (const { kind, x, y } of game.impacts) {
        count += 1
        const turn = lot(`boom ${count}`) * Math.PI * 2
        booms.push({ x, y, ...BOOMS[kind], turn, age: 0 })
      }
    },
    begin() {
      shots.clear()
      front.clear()
    },
    showShots(all: readonly Shot[], back: number, time: number) {
      const kid = drawings.artistOf("gun", turnAt(time))
      for (const { kind, x, y, vx, vy, life } of all) {
        const flip = vx < 0
        shots.hang(
          kid,
          SHOTS[kind],
          { x: x - vx * back, y: y - vy * back },
          {
            // It throbs as it flies.
            size: 1 + Math.sin(life * 1.3) * 0.08,
            high: 1 - Math.sin(life * 1.3) * 0.12,
            turn: Math.atan2(vy, vx) + (flip ? Math.PI : 0),
            flip,
          },
        )
      }
    },
    showGun(
      { aim, facing }: Player,
      weapon: Weapon,
      hand: Readonly<{ x: number; y: number }>,
      kick: number,
      time: number,
    ) {
      const kid = drawings.artistOf("gun", turnAt(time))
      const now = `${drawings.lookOf(kid)} ${weapon}`
      if (now !== look) {
        look = now
        changedAt = time
      }
      const flip = facing < 0
      const angle = Math.atan2(aim.y, aim.x * facing)
      const along: Point = [aim.x, aim.y]
      // The shot throws it back, and its end up.
      const at = {
        x: hand.x - along[0] * kick * 14,
        y: hand.y - along[1] * kick * 14,
      }
      const turn = facing * (angle - kick * 0.2)
      const size = popOf(time - changedAt)
      front.hang(kid, GUNS[weapon], at, { size, turn, flip })
      if (kick <= 0) return
      const muzzle = {
        x: at.x + along[0] * MUZZLE,
        y: at.y + along[1] * MUZZLE,
      }
      front.hang(kid, "boom", muzzle, { size: 0.2 + kick * 0.32, turn: time })
    },
    showBooms(time: number) {
      const kid = drawings.artistOf("gun", Math.max(1, turnAt(time)))
      for (const { x, y, size, life, turn, age } of booms) {
        const part = age / life
        front.hang(
          kid,
          "boom",
          { x, y },
          {
            size: size * (0.75 + 0.45 * Math.sqrt(part)),
            turn: turn + part * 0.5,
            alpha: Math.min(1, (1 - part) * 2),
          },
        )
      }
    },
  }
}
