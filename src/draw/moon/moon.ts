import { Container, Graphics, Sprite } from "pixi.js"
import type { Game } from "@/src/sim/game"
import { isPainted, ledgeAt } from "@/src/sim/ledge"
import type { Goon } from "@/src/sim/goon"
import { sizeOf } from "@/src/sim/evolve"
import { heightOf, MOON } from "@/src/sim/moon"
import { FIRE_SIZE, type Fire } from "@/src/sim/shots"
import { GROUND_Y } from "@/src/sim/terrain"
import type { View } from "../camera"
import { flame } from "../doodle/figures"
import { INK, line, place, spread, type Stroke } from "../doodle/strokes"
import type { Drawings } from "../drawings"
import { squashOf } from "../gallery"
import { createGrounds } from "../paint/grounds"
import { createStanding } from "../paint/standing"
import { createTufts } from "../paint/tufts"
import { loadMoonArt } from "./art"
import { createFar } from "./far"
import { between } from "../view"
import { BUILDINGS } from "./spots"

type Place = Readonly<{ x: number; y: number }>

/** The paint takes this many steps to run over the page. */
const FLOOD = { steps: 130, width: 2400, before: 2100 }

/** What floats about on the way up. Most of it is from his dad's house. */
const LOOSE = [
  { name: "painting", high: 1150, x: 0.76, size: 0.75 },
  { name: "toilet", high: 1950, x: 0.22, size: 1 },
  { name: "piano", high: 2750, x: 0.8, size: 0.9 },
  { name: "sofa", high: 3450, x: 0.72, size: 0.95 },
  { name: "painting", high: 4500, x: 0.22, size: 0.9 },
  { name: "piano", high: 5350, x: 0.7, size: 1 },
  { name: "toilet", high: 6100, x: 0.2, size: 0.8 },
  { name: "sofa", high: 6900, x: 0.8, size: 0.8 },
] as const

/** Waldo's dad comes by up here, and takes this many steps for all of the screen. */
const DAD = { high: 4080, x: 0.63, steps: 95, size: 0.95 }

/** Where the fishbowl is on each that breathes, and how large. */
const BOWLS: Readonly<Partial<Record<Goon["kind"], Place & { size: number }>>> =
  {
    hopper: { x: 0, y: -38, size: 0.74 },
    thrower: { x: 1, y: -62, size: 0.8 },
    strong: { x: 0, y: -92, size: 0.72 },
    bird: { x: 12, y: -28, size: 0.6 },
  }

/** How far below where one stands on it the foot of each is. */
const FEET = { slab: 85, stump: 120, pillar: 260, sofa: 80, bed: 104 }

const PALE = "#fdf6ff"

/** The moon, as wet as it can be. */
export const createMoon = async (drawings: Drawings) => {
  const art = await loadMoonArt()
  const behind = new Container()
  const front = new Container()
  const near = new Container()
  const far = createFar(art)
  const standing = createStanding(
    BUILDINGS.map(({ name, x, size }) => {
      const { texture, at, ratio } = art.piece(name)
      return { x, y: GROUND_Y, texture, ratio, foot: at, size }
    }),
  )
  const grounds = createGrounds(
    art.dust,
    { height: art.dust.height / 1.5, ratio: 1.5 },
    MOON.pits.length,
    MOON,
  )
  const crystals = [0, 1, 2, 3, 4, 5].map((kind) =>
    art.piece(`crystals${kind}` as "crystals0"),
  )
  const { at: foot, ratio } = crystals[0]
  const tufts = createTufts(
    drawings,
    crystals.map(({ texture }) => texture),
    { ratio, foot: foot[1] / (crystals[0].texture.height / ratio) },
    MOON,
  )

  const show = (name: Parameters<typeof art.piece>[0]) => {
    const { texture, at, ratio } = art.piece(name)
    const sprite = new Sprite(texture)
    const { width, height } = texture
    // What has nothing to stand on turns around its middle.
    sprite.anchor.set(0.5)
    return { sprite, ratio, middle: at[1] - height / ratio / 2, width }
  }
  const { column } = MOON
  const wide = column.right - column.left
  const loose = LOOSE.map((each) => ({ ...each, ...show(each.name) }))
  const dad = show("rocket")
  const smoke = new Graphics()
  /** When he came by. */
  let dadAt: number | null = null

  behind.addChild(far.view, ...standing.views)
  behind.addChild(...loose.map(({ sprite }) => sprite), smoke, dad.sprite)
  const ledges = new Container()
  front.addChild(ledges, ...grounds.views, ...tufts.views)

  /** Each half of the page is wet by itself, as somebody draws between them. */
  const floods = [behind, front].map((part) => {
    const flood = new Sprite(art.flood)
    part.addChild(flood)
    return { part, flood }
  })
  let since: number | null = null
  const soak = (view: View, time: number) => {
    since ??= time
    const part = (time - since) / FLOOD.steps
    for (const { part: layer, flood } of floods) {
      const isWet = part < 1
      flood.visible = isWet
      if (!isWet) {
        if (layer.mask) layer.mask = null
        continue
      }
      if (!layer.mask) layer.mask = flood
      flood.width = FLOOD.width
      flood.height = view.bottom - view.top
      flood.position.set(
        view.left - FLOOD.before * (1 - Math.max(0, part)),
        view.top,
      )
    }
  }

  const bringDad = (game: Game, view: View, time: number) => {
    const high = heightOf(game.player)
    const isUp = game.flight?.mood === "up"
    if (isUp && dadAt === null && high > DAD.high) dadAt = time
    if (!isUp || high < DAD.high - 300) dadAt = null
    smoke.clear()
    const part = dadAt === null ? 1 : (time - dadAt) / DAD.steps
    dad.sprite.visible = part < 1
    if (part >= 1) return
    const tall = view.bottom - view.top
    const at = {
      x: column.left + wide * (DAD.x + part * 0.06),
      y: view.bottom + 260 - part * (tall + 1000),
    }
    dad.sprite.position.set(at.x, at.y)
    dad.sprite.rotation = 0.08
    dad.sprite.scale.set(DAD.size / dad.ratio)
    // The last of it first, so that what is new covers it.
    for (let i = 25; i >= 0; i -= 1) {
      const y = at.y + 165 + i * 30
      const size = 17 + i * 1.3 + spread(i + 3) * 13
      const x = at.x - 12 - i * 2.4 + (spread(i) - 0.5) * (22 + i * 3)
      const color = i < 2 ? "#ffd23b" : i < 5 ? "#f2643e" : PALE
      const alpha = Math.min(1, (26 - i) / 9)
      smoke
        .circle(x, y, size)
        .fill({ color, alpha })
        .stroke({ color: INK, width: 3, alpha })
        .circle(x + size * 0.25, y + size * 0.3, size * 0.55)
        .fill({ color: "#8f7fc4", alpha: 0.3 * alpha })
    }
  }

  const pool = (parent: Container) => {
    let used = 0
    return {
      begin() {
        used = 0
        for (const sprite of parent.children) sprite.visible = false
      },
      next() {
        const known = parent.children[used] as Sprite | undefined
        const sprite = known ?? parent.addChild(new Sprite())
        used += 1
        sprite.anchor.set(0.5)
        sprite.visible = true
        return sprite
      },
    }
  }
  const sprites = pool(near)
  const stands = pool(ledges)
  /** Shows all that one can stand on, if it is painted. */
  const showLedges = (before: Game, game: Game, alpha: number, view: View) => {
    stands.begin()
    for (const [id, ledge] of MOON.ledges.entries()) {
      const { look } = ledge
      if (!isPainted(look) || game.duel) continue
      if (ledge.right < view.left - 200 || ledge.left > view.right + 200) {
        continue
      }
      const placeIn = ({ clock, sunk }: Game) => {
        const { left, y } = ledgeAt(ledge, id, clock, sunk)
        return { x: left, y }
      }
      const at = between(placeIn(before), placeIn(game), alpha)
      const squash = squashOf(ledge, at.x, at.y, game)
      const { texture, ratio, at: foot } = art.piece(look)
      const sprite = stands.next()
      sprite.texture = texture
      sprite.anchor.set(
        (foot[0] * ratio) / texture.width,
        (foot[1] * ratio) / texture.height,
      )
      sprite.position.set(
        at.x + (ledge.right - ledge.left) / 2,
        at.y + FEET[look],
      )
      sprite.scale.set((1 + squash * 0.1) / ratio, (1 - squash * 0.3) / ratio)
    }
  }
  let wobbled = -1

  return {
    /** The sky and what stands there, then the ground, and then what is before the bad guys. */
    behind,
    front,
    near,
    textures: art.textures,
    /** The page is empty again. */
    clear() {
      since = null
      dadAt = null
      tufts.clear()
    },
    draw(
      before: Game,
      game: Game,
      alpha: number,
      view: View,
      up: number,
      time: number,
      seed: number,
      partAt: (x: number) => number,
    ) {
      const isNew = seed !== wobbled
      wobbled = seed
      soak(view, time)
      far.draw(view, up)
      standing.draw(view, seed, isNew, partAt)
      showLedges(before, game, alpha, view)
      grounds.draw(game.terrain.pits)
      tufts.draw(view, game.terrain.pits, time, seed, isNew)
      loose.forEach(({ sprite, high, x, size, ratio }, index) => {
        const y = GROUND_Y - high + Math.sin(time * 0.017 + index) * 22
        sprite.visible = y > view.top - 200 && y < view.bottom + 200
        const way = index % 2 ? 1 : -1
        sprite.position.set(column.left + wide * x, y)
        sprite.rotation = way * (0.25 + time * 0.0035)
        sprite.scale.set(size / ratio)
      })
      bringDad(game, view, time)
      sprites.begin()
    },
    /** Something to breathe in, for one that is shown there. */
    showBowl({ kind, form, facing }: Goon, at: Place) {
      const bowl = BOWLS[kind]
      if (!bowl) return
      const { texture, ratio } = art.piece("bowl")
      const size = sizeOf(form)
      const sprite = sprites.next()
      sprite.texture = texture
      sprite.rotation = 0
      sprite.position.set(at.x + bowl.x * size * facing, at.y + bowl.y * size)
      sprite.scale.set((bowl.size * size) / ratio)
    },
    /** A rock, and the fire that it drags behind it. */
    showMeteor({ vx, vy }: Fire, at: Place, time: number): Stroke[] {
      const { texture, ratio } = art.piece(vx < 0 ? "meteor0" : "meteor1")
      const sprite = sprites.next()
      sprite.texture = texture
      sprite.position.set(at.x, at.y)
      sprite.rotation = time / 11
      const size = FIRE_SIZE.meteor / (texture.height / ratio)
      sprite.scale.set((size * 1.15) / ratio)
      const turn = Math.atan2(vy, vx) - Math.PI / 2
      return place(flame(FIRE_SIZE.meteor * 1.9, time), [at.x, at.y], { turn })
    },
    /** All rushes by while one falls. */
    streaks({ flight, player }: Game, view: View, seed: number): Stroke[] {
      if (flight?.mood !== "down" || player.vy < 7) return []
      return Array.from({ length: 16 }, (_, index) => {
        const x = view.left + spread(seed + index) * (view.right - view.left)
        const y = view.top + spread(seed + index + 40) * 720
        const long = 60 + spread(index) * 150
        return line(
          [
            [x, y],
            [x, y - long],
          ],
          PALE,
          1.6 + spread(index + 9) * 2.4,
        )
      })
    },
  }
}
