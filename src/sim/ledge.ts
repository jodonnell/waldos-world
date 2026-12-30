import { LAVA_Y, type Platform } from "./terrain"

/** What the kids draw. */
type Drawn = "rock" | "box" | "cloud" | "saucer"
/** What there is on the moon. */
const PAINTED = ["slab", "stump", "pillar", "sofa", "bed"] as const
export type Painted = (typeof PAINTED)[number]
export const isPainted = (look: Drawn | Painted): look is Painted =>
  PAINTED.some((each) => each === look)

/** Something to stand on that isn't the ground, and is where it is at first. */
export type Ledge = Readonly<{
  look: Drawn | Painted
  left: number
  right: number
  y: number
  /** It goes so far to both sides, and up and down, once in so many steps. */
  sways?: Readonly<{ x?: number; y?: number; every: number; part?: number }>
  /** It goes down while somebody stands on it. */
  sinks?: boolean
  /** It throws up whoever lands on it. */
  bounces?: boolean
}>

/** How deep each has sunk that isn't where it was. */
export type Sunk = Readonly<Record<number, number>>
export const NOT_SUNK: Sunk = {}

/** In a step. */
const SINKING = 1.1
const RISING = 2

const swayAt = ({ sways }: Ledge, step: number) => {
  if (!sways) return { x: 0, y: 0 }
  const { x = 0, y = 0, every, part = 0 } = sways
  const now = Math.sin((step / every + part) * Math.PI * 2)
  return { x: x * now, y: y * now }
}

/** Where it is, and how far it carries somebody until the next step. */
export const ledgeAt = (
  ledge: Ledge,
  id: number,
  step: number,
  sunk: Sunk,
): Platform => {
  const { left, right, y, sinks, bounces } = ledge
  const [now, next] = [swayAt(ledge, step), swayAt(ledge, step + 1)]
  return {
    id,
    left: left + now.x,
    right: right + now.x,
    y: y + now.y + (sunk[id] ?? 0),
    dx: next.x - now.x,
    dy: next.y - now.y + (sinks ? SINKING : 0),
    bounces,
  }
}

/** Those that sink do so under whoever stands `on` one, and the others come up again. */
export const sinkStep = (
  ledges: readonly Ledge[],
  sunk: Sunk,
  on: number | null,
): Sunk => {
  const next: Record<number, number> = {}
  for (const [id, { sinks, y }] of ledges.entries()) {
    if (!sinks) continue
    const deep = sunk[id] ?? 0
    // Not much deeper than out of sight, or it would be gone for long.
    if (id === on) next[id] = Math.min(LAVA_Y + 50 - y, deep + SINKING)
    else if (deep > RISING) next[id] = deep - RISING
  }
  return next
}
