import { Container, Graphics, Sprite, Texture } from "pixi.js"
import {
  CROUCH_STEPS,
  isHidden,
  REDRAWN_STEPS,
  type Beast,
} from "@/src/sim/beast"
import { LEVEL } from "@/src/sim/level"
import { GROUND_Y, PAGE_HEIGHT } from "@/src/sim/terrain"

const { left: LEFT, right: RIGHT } = LEVEL.arena
/** It goes on past the walls, as more than the arena is seen. */
const BEYOND = 260
const APART = 15
const TUFT = { width: 150, height: 150 }
/** How far from it the grass bends away. */
const REACH = 120
const FADE_STEPS = 14

/** The same for the same number, between 0 and 1. */
const some = (index: number) => {
  const wild = Math.sin(index * 91.7 + 4.1) * 24634.6345
  return wild - Math.floor(wild)
}

/** Some blades of it, with light from behind. */
const tuft = (seed: number): Texture => {
  const canvas = document.createElement("canvas")
  canvas.width = TUFT.width * 2
  canvas.height = TUFT.height * 2
  const context = canvas.getContext("2d")!
  context.scale(2, 2)
  for (let index = 0; index < 24; index += 1) {
    const at = seed * 100 + index
    const x = TUFT.width / 2 + (some(at) - 0.5) * 54
    const high = 60 + some(at + 0.3) * 82
    const lean = (some(at + 0.6) - 0.5) * 66
    const wide = 1.6 + some(at + 0.8) * 2.4
    const [endX, endY] = [x + lean, TUFT.height - high]
    const color = context.createLinearGradient(0, TUFT.height, 0, endY)
    const hue = 62 + some(at + 0.45) * 34
    const light = 26 + (index / 24) * 24
    color.addColorStop(0, `hsl(${hue + 14}, 38%, 9%)`)
    color.addColorStop(0.55, `hsl(${hue}, 36%, ${light * 0.6}%)`)
    color.addColorStop(1, `hsl(${hue - 14}, 44%, ${light + 12}%)`)
    context.fillStyle = color
    context.beginPath()
    context.moveTo(x - wide, TUFT.height)
    const [bendX, bendY] = [x + lean * 0.15, TUFT.height - high * 0.6]
    context.quadraticCurveTo(bendX - wide, bendY, endX, endY)
    context.quadraticCurveTo(bendX + wide, bendY, x + wide, TUFT.height)
    context.fill()
  }
  return Texture.from(canvas)
}

/** Light that gets less all around. */
const glow = (): Texture => {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 128
  const context = canvas.getContext("2d")!
  const light = context.createRadialGradient(64, 64, 4, 64, 64, 64)
  light.addColorStop(0, "rgba(255, 176, 40, 0.9)")
  light.addColorStop(0.35, "rgba(255, 140, 20, 0.35)")
  light.addColorStop(1, "rgba(255, 120, 0, 0)")
  context.fillStyle = light
  context.fillRect(0, 0, 128, 128)
  return Texture.from(canvas)
}

/** What Juno puts around the real tiger: a real night, and tall grass to hide in. */
export const createGrass = () => {
  const textures = [1, 2, 3, 4, 5].map(tuft)
  const night = new Graphics()
    .rect(LEFT - 600, -400, RIGHT - LEFT + 1200, PAGE_HEIGHT + 800)
    .fill({ color: "#0a1420", alpha: 0.62 })
  const behind = new Container()
  behind.addChild(night)
  const front = new Container()
  const row = (
    parent: Container,
    tint: number,
    high: number,
    shift: number,
  ) => {
    const count = Math.ceil((RIGHT - LEFT + BEYOND * 2) / APART)
    return Array.from({ length: count }, (_, index) => {
      const sprite = new Sprite(textures[(index * 3 + shift) % textures.length])
      sprite.anchor.set(0.5, 1)
      sprite.position.set(
        LEFT - BEYOND + (index + some(index + shift)) * APART,
        GROUND_Y + 4 + some(index + shift * 7) * 5,
      )
      sprite.tint = tint
      parent.addChild(sprite)
      const size = high * (0.85 + some(index + 40 + shift) * 0.35)
      return { sprite, size: size / 2, flip: index % 2 ? 1 : -1 }
    })
  }
  const rows = [row(behind, 0x5d6b66, 1.05, 2), row(front, 0xc3d2cc, 0.86, 0)]
  const shine = new Sprite(glow())
  shine.anchor.set(0.5)
  shine.blendMode = "add"
  const eyes = new Graphics()
  front.addChild(shine, eyes)

  /** How far it has grown, from 0 to 1. */
  let high = 0
  let last = 0

  const look = (beast: Beast, x: number, time: number) => {
    const { mood, plan, since, facing } = beast
    const isReady = mood === "crouch"
    const part = isReady ? since / CROUCH_STEPS : 0
    // Up before it leaps, and down before it rushes.
    const lift = !isReady && mood !== "rush" ? 0 : plan === "leap" ? -34 : 14
    const y = GROUND_Y - 74 + (isReady ? lift * Math.min(1, part * 2) : lift)
    const blinks = mood === "stalk" && time % 130 < 9
    const open = blinks ? 0.08 : isReady ? 1 + 0.35 * part : 0.72
    shine.visible = true
    shine.position.set(x + facing * 52, y)
    shine.scale.set(1.1 + part * 0.9, 0.7 + part * 0.6)
    shine.alpha = blinks ? 0.05 : 0.3 + part * 0.6
    for (const side of [-15, 15]) {
      const at = x + facing * 52 + side
      eyes
        .ellipse(at, y, 11, 8.5 * open)
        .fill("#1a0f04")
        .ellipse(at, y, 9.5, 7.2 * open)
        .fill("#f0a11f")
        .ellipse(at, y + 1.5 * open, 7, 4.4 * open)
        .fill({ color: "#ffe27a", alpha: 0.85 })
        .ellipse(at + facing * 1.5, y, isReady ? 1.7 : 3, 6.4 * open)
        .fill("#0d0803")
        .circle(at - 3, y - 3 * open, blinks ? 0 : 1.7)
        .fill("#ffffff")
    }
  }

  /** Blades that fly up where it bursts out, or shakes them off. */
  const scatter = (x: number, y: number, since: number, wild: number) => {
    for (let index = 0; index < 16; index += 1) {
      const age = since - some(index) * wild
      if (age < 0 || age > 40) continue
      const way = (some(index + 20) - 0.5) * 9
      const at = x + (some(index + 60) - 0.5) * 130 + way * age
      const up = y - (3 + some(index + 80) * 6) * age + 0.17 * age * age
      const turn = age * 0.2 + index
      const [dx, dy] = [Math.cos(turn) * 11, Math.sin(turn) * 11]
      eyes
        .moveTo(at - dx, up - dy)
        .lineTo(at + dx, up + dy)
        .stroke({ color: index % 2 ? "#8f9a4a" : "#56682e", width: 3 })
    }
  }

  return {
    behind,
    front,
    show(beast: Beast | null, view: Container, time: number) {
      const passed = Math.max(0, Math.min(5, time - last))
      last = time
      eyes.clear()
      shine.visible = false
      view.alpha = 1
      const isReal = beast?.kind === "tiger" && beast.artist === "real"
      if (!beast) high = 0
      else high += ((isReal ? 1 : -1) * passed) / (REDRAWN_STEPS * 0.8)
      high = Math.max(0, Math.min(1, high))
      behind.visible = front.visible = high > 0
      if (!beast || high === 0) return
      behind.alpha = Math.min(1, high * 1.5)

      const hides = isReal && isHidden(beast)
      const { x } = view
      // Out in the open it is to be seen.
      const trampled = hides ? 0.12 : 0.62
      const isMoving = hides && beast.mood !== "crouch"
      const isIn = isReal && beast.y > GROUND_Y - 90
      for (const [index, tufts] of rows.entries()) {
        for (const { sprite, size, flip } of tufts) {
          const wind =
            Math.sin(time * 0.025 + sprite.x * 0.008) * 0.06 +
            Math.sin(time * 0.06 + sprite.x * 0.03) * 0.025
          const far = sprite.x - x
          const near = isIn ? Math.max(0, 1 - Math.abs(far) / REACH) : 0
          const shiver = isMoving ? Math.sin(time * 0.7 + sprite.x) * 0.16 : 0
          const bend = near * (Math.sign(far) * 0.42 + shiver)
          // Leaning, and not turned, so that it stays on the ground.
          sprite.skew.x = -(wind + bend * (index === 0 ? 0.6 : 1)) * flip
          const grown = Math.min(
            1,
            Math.max(0, high * 1.6 - some(sprite.x) * 0.6),
          )
          sprite.scale.set(
            size * flip,
            size * grown * (1 - Math.min(1, near * 1.8) * trampled),
          )
        }
      }
      if (!isReal) return
      if (hides) {
        const isNew = beast.mood === "stalk" && beast.since < FADE_STEPS
        view.alpha = isNew ? 1 - beast.since / FADE_STEPS : 0
        look(beast, x, time)
        if (beast.mood === "rush") scatter(x, GROUND_Y - 60, time % 20, 14)
      }
      if (beast.mood === "leap") {
        scatter(beast.from.x, GROUND_Y - 50, beast.since, 4)
      }
      if (beast.mood === "shake") scatter(x, view.y - 30, beast.since, 60)
    },
  }
}
