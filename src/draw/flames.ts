import { Container, Graphics, Sprite, Texture } from "pixi.js"
import {
  BREATHE_STEPS,
  burningOf,
  INHALE_STEPS,
  jetAt,
  mouthOf,
  type Beast,
} from "@/src/sim/beast"
import type { Game } from "@/src/sim/game"
import type { Fire } from "@/src/sim/shots"
import { GROUND_Y } from "@/src/sim/terrain"
import { lot, type Kid } from "./artists"
import { turnsOf } from "./creatures"
import { createWall, type Drawings } from "./drawings"

type Place = Readonly<{ x: number; y: number }>
type Layer = Readonly<{ wide: number; color: string; licks: number }>

/** How many pieces the fire that it breathes is made of, and how fast they fly. */
const PIECES = 26
const FLOW = 0.03
/** The stream itself, from its edge to its middle: how wide, and of what color. */
const EDGE: readonly Layer[] = [
  { wide: 1.45, color: "#c4203f", licks: 0.5 },
  { wide: 1.2, color: "#ff5a1f", licks: 0.5 },
]
const MIDDLE: readonly Layer[] = [
  { wide: 0.66, color: "#ffb52e", licks: 0.4 },
  { wide: 0.36, color: "#fff6b0", licks: 0.3 },
]
const SLICES = 46
/** Steps until it reaches the ground, and those in which it dies down. */
const REACHES = 9
const DIES = 10
/** Behind it, the ground burns with one flame after so much of it. */
const FLAMES_APART = 34
/** The size of what a ball of fire bursts into, and for how many steps. */
const BURST = { pieces: 11, life: 26, wide: 120, high: 90 }
const TRAIL = 9
const GLOW_SIZE = 256

const glowTexture = () => {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = GLOW_SIZE
  const context = canvas.getContext("2d")!
  const middle = GLOW_SIZE / 2
  const light = context.createRadialGradient(
    ...([middle, middle, 0, middle, middle, middle] as const),
  )
  light.addColorStop(0, "rgba(255, 210, 120, 1)")
  light.addColorStop(0.3, "rgba(255, 130, 30, 0.5)")
  light.addColorStop(1, "rgba(255, 60, 0, 0)")
  context.fillStyle = light
  context.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE)
  return Texture.from(canvas)
}

/** The fire of the dragon, made of many pieces by whoever has drawn the dragon. */
export const createFlames = (drawings: Drawings) => {
  const texture = glowTexture()
  const glows = new Container()
  const wall = createWall(drawings)
  const view = new Container()
  const body = new Graphics()
  const core = new Graphics()
  view.addChild(glows, body, wall.view, core)
  let used = 0
  let before: readonly Fire[] = []
  let bursts: (Place & { age: number })[] = []
  let shake = 0

  const glow = ({ x, y }: Place, across: number, alpha: number) => {
    const known = glows.children[used] as Sprite | undefined
    const sprite = known ?? glows.addChild(new Sprite(texture))
    used += 1
    sprite.anchor.set(0.5)
    sprite.blendMode = "add"
    sprite.position.set(x, y)
    sprite.scale.set(across / GLOW_SIZE)
    sprite.alpha = alpha
    sprite.visible = true
  }

  /** The stream from its mouth on, with flames that lick along its edges. */
  const stream = (
    pen: Graphics,
    beast: Beast,
    layers: readonly Layer[],
    reach: number,
    dying: number,
    time: number,
  ) => {
    for (const { wide, color, licks } of layers) {
      const sides: [number[], number[]] = [[], []]
      const last = Math.max(3, Math.floor(SLICES * reach))
      for (let i = 0; i <= last; i += 1) {
        const part = i / SLICES
        const at = jetAt(beast, part)
        const next = jetAt(beast, part + 0.01)
        const angle = Math.atan2(next.y - at.y, next.x - at.x)
        // It ends in a point while it is still on its way.
        const tip = reach < 1 ? Math.min(1, (last - i) / 6) : 1
        for (const side of [0, 1]) {
          // A slow swell and quick teeth, that both go along with the fire.
          const along = i * 0.9 - time * 0.95 + side * 2
          const swell = Math.sin(along * 0.45) * 0.3
          const tooth = (((along % 3) + 3) % 3) / 3
          const thick =
            at.size * 0.5 * wide * dying * tip * (1 + (swell + tooth) * licks)
          const way = side ? 1 : -1
          sides[side].push(
            at.x - Math.sin(angle) * thick * way,
            at.y + Math.cos(angle) * thick * way,
          )
        }
      }
      const back: number[] = []
      for (let i = sides[1].length - 2; i >= 0; i -= 2) {
        back.push(sides[1][i], sides[1][i + 1])
      }
      pen.poly([...sides[0], ...back]).fill({ color })
    }
  }

  const drawInhale = (beast: Beast, kid: Kid, time: number) => {
    const part = Math.min(1, beast.since / INHALE_STEPS)
    const mouth = mouthOf(beast)
    // Air and sparks go in, faster and faster.
    for (let i = 0; i < 14; i += 1) {
      const way = (lot(`in ${i}`) + time * (0.02 + part * 0.03)) % 1
      const angle = (lot(`from ${i}`) - 0.5) * 2.4
      const far = (1 - way) ** 1.5 * 190
      const at = {
        x: mouth.x + Math.cos(angle) * far * beast.facing,
        y: mouth.y + Math.sin(angle) * far,
      }
      const size = 0.07 + 0.16 * way * part
      wall.hang(kid, "puff", at, { size, turn: way * 5, alpha: way })
    }
    const throb = 1 + Math.sin(time * 1.4) * 0.12
    glow(mouth, (90 + part * 270) * throb, 0.35 + part * 0.6)
    wall.hang(kid, "puff", mouth, { size: part * 0.5 * throb, turn: time / 5 })
    // Where it will come down, it begins to smoulder.
    const wallX = beast.burnsAt + beast.facing * -30
    glow({ x: wallX, y: GROUND_Y }, 260 * part * throb, part)
    for (let i = 0; i < 4; i += 1) {
      const at = { x: wallX - beast.facing * i * 26, y: GROUND_Y + 3 }
      const high = part * (0.5 + 0.25 * Math.sin(time * 0.8 + i * 2))
      wall.hang(kid, "fire", at, { size: 0.55, high })
    }
  }

  const drawBreath = (beast: Beast, kid: Kid, time: number) => {
    const { since, facing } = beast
    const reach = Math.min(1, since / REACHES)
    const dying = Math.min(1, (BREATHE_STEPS - since) / DIES)
    const { from, to } = burningOf(beast)
    const many = Math.floor(Math.abs(to - from) / FLAMES_APART)
    for (let i = many; i >= 0; i -= 1) {
      // They stay where they are, as the fire goes on.
      const first = Math.ceil((from * facing) / FLAMES_APART)
      const x = (first + i) * FLAMES_APART * facing
      const left = 1 - (Math.abs(x - from) / (Math.abs(to - from) + 1)) * 0.75
      const flicker = 1 + Math.sin(time * 0.9 + x) * 0.2
      const at = { x, y: GROUND_Y + 4 }
      wall.hang(kid, "fire", at, {
        size: 0.6 + left * 0.35,
        high: left * flicker * 1.6,
        flip: lot(`flame ${x}`) > 0.5,
      })
    }
    glow({ x: (from + to) / 2, y: GROUND_Y - 10 }, 420, 0.5)
    for (const part of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
      if (part > reach) continue
      const at = jetAt(beast, part)
      glow(at, 150 + at.size * 4.6, 0.55 * dying)
    }
    // What is real has no edges.
    if (kid !== "real") stream(body, beast, EDGE, reach, dying, time)
    core.alpha = kid === "real" ? 0.4 : 0.92
    stream(core, beast, MIDDLE, reach, dying, time)
    // The furthest first, for the hottest to be on top.
    const pieces = Array.from({ length: PIECES }, (_, i) => ({
      i,
      part: (i / PIECES + time * FLOW) % 1,
    })).toSorted((a, b) => b.part - a.part)
    for (const { i, part } of pieces) {
      if (part > reach) continue
      const at = jetAt(beast, part)
      const next = jetAt(beast, part + 0.01)
      const off = (lot(`piece ${i}`) - 0.5) * at.size * 0.95
      const size = (at.size / 84) * (0.75 + lot(`size ${i}`) * 0.6)
      wall.hang(
        kid,
        "puff",
        { x: at.x + off * 0.4, y: at.y + off },
        {
          // Drawn out along the way that it flies.
          size: size * 1.7 * (0.4 + 0.6 * dying),
          high: size * (0.4 + 0.6 * dying),
          turn:
            Math.atan2(next.y - at.y, next.x - at.x) +
            Math.sin(time * 0.3 + i) * 0.25,
        },
      )
    }
    if (reach < 1) return
    // It splashes on the ground, to both sides.
    for (let i = 0; i < 12; i += 1) {
      const way = (lot(`splash ${i}`) + time * 0.055) % 1
      const side = i % 2 ? 1 : -1
      const wide = 60 + lot(`wide ${i}`) * 70
      const up = Math.sin(way * Math.PI) * (30 + lot(`up ${i}`) * 60)
      const at = { x: from + side * way * wide, y: GROUND_Y - 12 - up }
      const size = (1 - way) * 0.75 * dying
      wall.hang(kid, "puff", at, { size, turn: way * 4 * side })
    }
  }

  const drawBall = (fire: Fire, at: Place, kid: Kid, time: number) => {
    const { vx, vy } = fire
    const flip = vx < 0
    for (let i = TRAIL; i > 0; i -= 1) {
      const left = 1 - i / (TRAIL + 1)
      const sway = Math.sin(time * 0.7 + i * 1.3) * (1 - left) * 9
      wall.hang(
        kid,
        "puff",
        { x: at.x - vx * i * 2 + sway, y: at.y - vy * i * 2 + sway },
        { size: 0.16 + left * 0.52, turn: time * 0.2 + i, alpha: 0.45 + left },
      )
    }
    const throb = 1 + Math.sin(time * 1.1) * 0.08
    glow(at, 260 * throb, 0.8)
    const turn = Math.atan2(vy, vx) + (flip ? Math.PI : 0)
    wall.hang(kid, "ball", at, { size: 1.35 * throb, turn, flip })
  }

  return {
    view,
    see(game: Game) {
      shake *= 0.85
      const { fires, beast, freeze } = game
      if (freeze > 0) return
      if (beast?.mood === "breathe") shake = 5
      bursts = bursts
        .map((burst) => ({ ...burst, age: burst.age + 1 }))
        .filter(({ age }) => age < BURST.life)
      // What has gone into the ground is gone in the next step.
      for (const { kind, x, y } of before) {
        if (kind !== "ball" || y <= GROUND_Y) continue
        bursts.push({ x, y: GROUND_Y, age: 0 })
        shake = Math.max(shake, 7)
      }
      before = fires
    },
    /** How far the page is thrown off its place. */
    shake: () => shake,
    show(game: Game, dragon: Place | null, back: number, time: number) {
      used = 0
      for (const sprite of glows.children) sprite.visible = false
      wall.clear()
      body.clear()
      core.clear()
      const { beast, fires } = game
      if (beast?.kind !== "dragon" || !dragon) return
      const turns = Math.max(1, turnsOf("dragon", beast, game.seen))
      const kid = drawings.artistOf("dragon", turns)
      const now = { ...beast, ...dragon }
      if (beast.mood === "inhale") drawInhale(now, kid, time)
      if (beast.mood === "breathe") drawBreath(now, kid, time)
      for (const { x, age } of bursts) {
        const part = age / BURST.life
        glow({ x, y: GROUND_Y - 20 }, 420, 1 - part)
        for (let i = 0; i < BURST.pieces; i += 1) {
          const angle = Math.PI * (i / (BURST.pieces - 1))
          const far = Math.sqrt(part) * (0.6 + lot(`burst ${i}`) * 0.6)
          const at = {
            x: x + Math.cos(angle) * BURST.wide * far,
            y: GROUND_Y - 8 - Math.sin(angle) * BURST.high * far,
          }
          const size = (1 - part) * 0.8
          wall.hang(kid, "puff", at, { size, turn: angle + part * 3 })
        }
      }
      for (const fire of fires) {
        if (fire.kind !== "ball") continue
        const at = { x: fire.x - fire.vx * back, y: fire.y - fire.vy * back }
        drawBall(fire, at, kid, time)
      }
    },
  }
}
