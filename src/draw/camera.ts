import { GROUND_Y, PAGE_HEIGHT, PAGE_WIDTH } from "@/src/sim/terrain"
import { FOREST, type Land } from "./land"

/** How much larger than the page everything is seen, with nobody to fight. */
const NEAREST = 1.3
/** What there is around the two in a fight, both sides taken together. */
const ROOM = 340
/** The player is seen this far from the left, as what comes is on the right. */
const PLAYER_AT = 0.36
/** Where the ground is on the screen, however near it is seen. */
const GROUND_AT = 600
/** So high one gets before the page follows: in a jump, and while one floats. */
const LOW = { jump: 230, light: 130, afloat: 150 }

export type Seen = Readonly<{
  left: number
  zoom: number
  /** How far it has gone up from where the ground is seen. */
  up: number
}>
export type View = Readonly<{
  left: number
  right: number
  top: number
  bottom: number
}>

/** The part of the world that is on the screen. */
export const viewOf = ({ left, zoom, up }: Seen): View => {
  const top = GROUND_Y - GROUND_AT / zoom - up
  return {
    left,
    right: left + PAGE_WIDTH / zoom,
    top,
    bottom: top + PAGE_HEIGHT / zoom,
  }
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

/** Follows the player, and keeps whoever is being fought in sight as well. */
export const createCamera = () => {
  let seen: Seen | null = null
  let last = 0

  return (
    player: Readonly<{ x: number; y: number }>,
    /** Where it is, if there is one. */
    foe: number | "everywhere" | null,
    seconds: number,
    land: Land = FOREST,
  ): Seen => {
    const { room } = land
    // One that is as large as the page is seen best from its middle, and from afar.
    const isHuge = foe === "everywhere" || land.isAfloat
    const beast = isHuge ? (room.left + room.right) / 2 : (foe as number | null)
    const apart = beast === null ? 0 : Math.abs(beast - player.x)
    const zoom =
      beast === null
        ? NEAREST
        : isHuge
          ? 1
          : clamp(PAGE_WIDTH / (apart + ROOM), 1, NEAREST)
    const wide = PAGE_WIDTH / zoom
    const left =
      beast === null
        ? player.x - wide * PLAYER_AT
        : (player.x + beast) / 2 - wide / 2
    const ends = beast === null ? land : room
    const high = GROUND_Y - player.y
    const low = land.isAfloat ? LOW.afloat : land.isLight ? LOW.light : LOW.jump
    const to = {
      zoom,
      left: clamp(left, ends.left, ends.right - wide),
      up: land.isHigh ? Math.max(0, high - low) : 0,
    }

    const passed = Math.max(0, seconds - last)
    last = seconds
    if (
      !seen ||
      Math.abs(to.left - seen.left) > PAGE_WIDTH ||
      Math.abs(to.up - seen.up) > PAGE_HEIGHT
    ) {
      seen = to
      return seen
    }
    // Zooming is slower than following, so that it isn't noticed much.
    const follow = 1 - Math.exp(-passed * (beast === null ? 9 : 5))
    const lift = 1 - Math.exp(-passed * 9)
    const near = seen.zoom + (zoom - seen.zoom) * (1 - Math.exp(-passed * 4))
    seen = {
      zoom: near,
      left: clamp(
        seen.left + (to.left - seen.left) * follow,
        land.left,
        land.right - PAGE_WIDTH / near,
      ),
      up: seen.up + (to.up - seen.up) * lift,
    }
    return seen
  }
}
