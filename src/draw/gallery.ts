import { ledgesOf, type Game } from "@/src/sim/game"
import {
  isPainted,
  ledgeAt,
  NOT_SUNK,
  type Ledge,
  type Painted,
} from "@/src/sim/ledge"
import { BOX, LEVEL } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import type { Fire } from "@/src/sim/shots"
import { GROUND_Y } from "@/src/sim/terrain"
import { lot, turnOf } from "./artists"
import type { Spot } from "./background"
import type { View } from "./camera"
import { createWall, popOf, type Drawing, type Drawings } from "./drawings"
import { cloud } from "./doodle/figures"
import { FLOATING } from "./doodle/fillers"
import { rockDoodle } from "./doodle/scenery"
import { drawnSoFar, place, spread, type Stroke } from "./doodle/strokes"
import { between, rocksDrawn } from "./view"

/** How long Waldo's own is left alone, and how soon the next of the kids has a go at it. */
const PACE = { wait: 1.2 * STEPS_PER_SECOND, every: 4.5 * STEPS_PER_SECOND }
/** Paler than who plays and who attacks, so that they stand out. */
const FAINT = 0.52
const TREE = 0.68
const CLEAR = 0.86

/** How wide the kids draw each, and how far below its top the middle is. */
const LOOKS: Readonly<
  Record<
    Exclude<Ledge["look"], Painted>,
    Readonly<{ width: number; below: number }>
  >
> = {
  rock: { width: 176, below: 2 },
  box: { width: 92, below: BOX.height / 2 },
  cloud: { width: 172, below: 36 },
  saucer: { width: 104, below: 14 },
}
/** Something soft gives way for so many steps. */
const SQUASH_STEPS = 11

const fillerOf = (name: Drawing) =>
  FLOATING.find((each) => each.name === name)!.doodle
const [box, saucer, star, fish] = (
  ["box", "saucer", "star", "fish"] as const
).map(fillerOf)
/** How Waldo draws them, around their middles. */
const WALDOS = { box, cloud, saucer }

/** How flat something is that has just thrown somebody up, from 0 to 1. */
export const squashOf = (
  ledge: Ledge,
  left: number,
  y: number,
  { player }: Game,
) => {
  if (!ledge.bounces || !player.isThrown) return 0
  const x = player.x - left
  const isAbove = x > -20 && x < ledge.right - ledge.left + 20
  const age = (y - player.y) / 21
  return isAbove && age >= 0 && age < SQUASH_STEPS ? 1 - age / SQUASH_STEPS : 0
}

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
  const nameOf = ({ name, at }: Spot) => `${name} ${at.join(" ")}`

  return {
    /** How Waldo draws what leaps out of the lava. */
    fish,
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
      { left, right, top, bottom }: View,
      time: number,
      seed: number,
      /** On dark paper they press harder. */
      isDark = false,
    ) {
      for (const spot of spots) {
        const [x, y] = spot.at
        const { name } = spot
        if (!name) continue
        const isTree = spot.isPainted
        const wide = isTree ? 330 : 110
        if (x < left - wide || x > right + wide) continue
        if (y < top - 110 || y > bottom + 110) continue
        const now = handled(nameOf(spot), time)
        if (!now) continue
        const turn = (spread(seed + x) - 0.5) * (isTree ? 0.008 : 0.035)
        behind.hang(
          now.kid,
          name,
          { x, y },
          {
            size: now.pop,
            turn,
            alpha: isTree ? TREE : isDark ? CLEAR : FAINT,
          },
        )
      }
    },
    /** Shows all that one can stand on, and returns what of it is still Waldo's. */
    showLedges(
      before: Game,
      game: Game,
      alpha: number,
      { left, right }: View,
      time: number,
    ): Stroke[] {
      const strokes: Stroke[] = []
      const part = rocksDrawn(game)
      for (const [id, ledge] of ledgesOf(game.level).entries()) {
        const { look } = ledge
        if (isPainted(look)) continue
        const later = game.level === 1 ? id - LEVEL.ledges.length : -1
        const drawn = later < 0 ? 1 : part * LEVEL.rocks.length - later
        if (drawn <= 0) continue
        const find = ({ terrain }: Game) =>
          terrain.platforms.find((each) => each.id === id)
        const now = find(game) ?? ledgeAt(ledge, id, game.clock, NOT_SUNK)
        const old = find(before) ?? now
        const at = between(
          { x: old.left, y: old.y },
          { x: now.left, y: now.y },
          alpha,
        )
        const wide = ledge.right - ledge.left
        if (at.x + wide < left - 100 || at.x > right + 100) continue
        const { width, below } = LOOKS[look]
        // It trembles as it goes down.
        const isLoose = (game.sunk[id] ?? 0) > 0
        const x = at.x + wide / 2 + (isLoose ? Math.sin(time * 1.7) * 1.8 : 0)
        const squash = squashOf(ledge, at.x, at.y, game)
        const y = at.y + squash * 26

        if (look === "box") {
          const across = Math.round(wide / BOX.width)
          const down = Math.round((GROUND_Y - ledge.y) / BOX.height)
          for (let index = 0; index < across * down; index += 1) {
            const name = `box ${id} ${index}`
            const column = index % across
            const row = down - 1 - Math.floor(index / across)
            const spot = {
              x: at.x + (column + 0.5) * BOX.width,
              y: at.y + below + row * BOX.height,
            }
            const kid = handled(name, time)
            const turn = (lot(name) - 0.5) * 0.09
            if (kid) {
              front.hang(kid.kid, look, spot, { size: kid.pop * 0.92, turn })
            } else {
              const doodle = place(box(), [spot.x - 3, spot.y], { scale: 1.32 })
              strokes.push(...doodle)
            }
          }
          continue
        }

        const kid = drawn < 1 ? null : handled(`${look} ${id}`, time)
        const size = wide / width
        if (kid) {
          front.hang(
            kid.kid,
            look,
            { x, y: y + below },
            {
              size: size * kid.pop * (1 + squash * 0.18),
              high: size * kid.pop * (1 - squash * 0.4),
              turn: look === "saucer" ? Math.sin(time / 19 + id) * 0.05 : 0,
            },
          )
          continue
        }
        strokes.push(
          ...(look === "rock"
            ? place(drawnSoFar(rockDoodle(wide), drawn), [x - wide / 2, y])
            : place(drawnSoFar(WALDOS[look](), drawn), [x, y + below], {
                scale: look === "saucer" ? 1.9 : 1.45,
              })),
        )
      }
      return strokes
    },
    showStars({ stars }: Game, { left, right }: View, time: number): Stroke[] {
      const strokes: Stroke[] = []
      for (const { x, y } of stars) {
        if (x < left - 50 || x > right + 50) continue
        const at = { x, y: y + Math.sin(time / 16 + x / 90) * 5 }
        const turn = Math.sin(time / 23 + x) * 0.16
        const kid = handled(`star ${x}`, time)
        if (kid) front.hang(kid.kid, "star", at, { size: kid.pop * 0.62, turn })
        else strokes.push(...place(star(), [at.x, at.y], { scale: 0.8, turn }))
      }
      return strokes
    },
    /** Shows what somebody throws, if the kids draw that. */
    showFire(
      { kind, x, vx, vy }: Fire,
      at: Readonly<{ x: number; y: number }>,
      time: number,
    ): boolean {
      if (kind === "fish") {
        const kid = drawings.artistOf(`fish ${x}`, 1)
        // It is drawn looking to the left, and leaps head first.
        const turn = Math.atan2(vy, -9)
        const flip = false
        front.hang(kid, "fish", at, { size: 0.95, turn: turn + Math.PI, flip })
        return true
      }
      if (kind !== "spiky") return false
      // It flies as fast as it did at first, by which it is known again.
      const kid = drawings.artistOf(`${kind} ${vx.toFixed(3)}`, 1)
      front.hang(kid, "spiky", at, { turn: time / 7 })
      return true
    },
  }
}
