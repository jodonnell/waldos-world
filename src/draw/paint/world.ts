import {
  CanvasSource,
  Container,
  Graphics,
  MeshPlane,
  Sprite,
  Texture,
  TilingSprite,
} from "pixi.js"
import type { Game } from "@/src/sim/game"
import { LEVEL } from "@/src/sim/level"
import { GROUND_Y, LAVA_Y, PAGE_WIDTH } from "@/src/sim/terrain"
import { SCENERY } from "../doodle/scenery"
import { spread } from "../doodle/strokes"
import { turnOf } from "../artists"
import type { Drawings } from "../drawings"
import type { Context } from "./brush"
import {
  DIRT_SIZE,
  FAR_SIZE,
  FAR_TREES,
  GRASS_SIZE,
  GRASSES,
  paintDirt,
  paintFarTree,
  paintGrass,
  paintPuff,
  paintTree,
  PUFF_SIZE,
  PUFFS,
  TREE_SIZE,
  TREES,
} from "./woods"

type Size = Readonly<{ width: number; height: number }>
type View = Readonly<{ left: number; right: number }>
type Place = Readonly<{ x: number; y: number }>

/** Paintings are this much finer than the page, as the page is seen from near. */
const FINE = 2

const painting = (
  { width, height }: Size,
  paint: (context: Context) => void,
  fine = FINE,
): Texture => {
  const canvas = document.createElement("canvas")
  canvas.width = width * fine
  canvas.height = height * fine
  const context = canvas.getContext("2d")!
  context.scale(fine, fine)
  paint(context)
  return new Texture({ source: new CanvasSource({ resource: canvas }) })
}

const several = (
  count: number,
  size: Size,
  paint: (context: Context, kind: number) => void,
  fine = FINE,
) =>
  Array.from({ length: count }, (_, kind) =>
    painting(size, (context) => paint(context, kind), fine),
  )

/** What is far away goes by more slowly. */
const SKY_SPEED = 0.25
const WOODS_SPEED = 0.55
/** Paint takes this many steps to soak into the page. */
const SOAK_STEPS = 70
/** The third tree. Until then there are only three, as Waldo says. */
const WOODS_FROM = Math.max(
  ...SCENERY.filter(({ hangs }) => !hangs)
    .map(({ at }) => at[0])
    .slice(0, 3),
)

/** From the morning at the beginning to the evening where the tigers are. */
const SKIES = [
  ["#8fc4c4", "#f3d79a", "#9fc6d8"],
  ["#6fa3b4", "#8fb9c9", "#b9a8cf"],
  ["#6fa3b4", "#76749f", "#eec08c"],
  ["#76749f", "#f0a45c", "#a4688f"],
  ["#f0a45c", "#e2694c", "#8a6a9a"],
]

/** Something far away, `x` along its own layer. */
type Far = {
  sprite: Sprite
  x: number
  wide: number
  strength: number
  speed: number
  since: number | null
  /** How whoever has it now draws. */
  look: string
}

/** The kids' trees are wider, so that half as many of them do. */
const KIDS_TREES = ["tree0", "tree1", "tree2"] as const
const FAR_TREE = 0.7
const WOODS_PACE = { wait: 150, every: 420 }

const alongOf = (speed: number) =>
  (LEVEL.arena.right - LEVEL.left - PAGE_WIDTH) * speed + PAGE_WIDTH

const createSky = (): Far[] => {
  const puffs = several(
    PUFFS,
    { width: PUFF_SIZE, height: PUFF_SIZE },
    paintPuff,
    1,
  )
  const along = alongOf(SKY_SPEED)
  const count = Math.floor(along / 125)
  return Array.from({ length: count }, (_, index) => {
    const x = (index + 0.5) * (along / count)
    const part = (index / count) * SKIES.length
    const colors = SKIES[Math.min(SKIES.length - 1, Math.floor(part))]
    const sprite = new Sprite(puffs[index % PUFFS])
    const wide = 560 + spread(index) * 340
    sprite.anchor.set(0.5)
    sprite.width = wide
    sprite.height = 250 + spread(index + 50) * 170
    // Cold colors above, and warm ones near the woods.
    sprite.y = [200, 390, 150][index % 3] + spread(index + 90) * 60
    sprite.tint = colors[index % 3]
    sprite.blendMode = "multiply"
    return {
      sprite,
      x,
      wide,
      strength: 0.72,
      speed: SKY_SPEED,
      since: null,
      look: "",
    }
  })
}

const createWoods = (): Far[] => {
  const paintings = several(FAR_TREES, FAR_SIZE, paintFarTree, 1.5)
  const count = Math.floor(alongOf(WOODS_SPEED) / 62)
  return Array.from({ length: count }, (_, index) => {
    const sprite = new Sprite(paintings[(index * 3) % FAR_TREES])
    const size = 0.95 + spread(index) * 0.45
    sprite.anchor.set(0.5, 1)
    sprite.scale.set((size / 1.5) * (index % 2 ? 1 : -1), size / 1.5)
    // Their feet are out of sight, also where there is a pit.
    sprite.y = LAVA_Y
    return {
      sprite,
      x: index * 62 + spread(index + 20) * 44,
      wide: FAR_SIZE.width,
      strength: 0.13 + spread(index + 40) * 0.15,
      speed: WOODS_SPEED,
      since: null,
      look: "",
    }
  })
}

const MESH = 11
/** How far the wobble moves a part of a painting. */
const LOOSE = 1.5

const createTrees = () => {
  const paintings = several(TREES, TREE_SIZE, paintTree)
  return SCENERY.flatMap(({ at: [x, y], tree }) => {
    if (tree === undefined) return []
    const mesh = new MeshPlane({
      texture: paintings[tree % TREES],
      verticesX: MESH,
      verticesY: MESH,
    })
    mesh.scale.set(1 / FINE)
    mesh.position.set(x - TREE_SIZE.width / 2, y - TREE_SIZE.foot)
    const buffer = mesh.geometry.getAttribute("aPosition").buffer
    return [{ x, mesh, buffer, flat: Float32Array.from(buffer.data) }]
  })
}

/** So many tufts belong together, and change hands together. */
const PATCH = 4
const GRASS_PACE = { wait: 60, every: 300 }

const createGrass = () => {
  const paintings = several(GRASSES, GRASS_SIZE, paintGrass)
  const every = 24
  const count = Math.floor((LEVEL.arena.right - LEVEL.left) / every)
  return Array.from({ length: count }, (_, index) => {
    const sprite = new Sprite(paintings[(index * 5) % GRASSES])
    // It grows in patches.
    const size = 0.35 + spread(Math.floor(index / PATCH)) * 0.6
    const x = LEVEL.left + index * every + spread(index + 7) * 20
    sprite.anchor.set(0.5, 1 - 4 / GRASS_SIZE.height)
    sprite.scale.set(size / FINE)
    sprite.position.set(x, GROUND_Y + 1)
    return { sprite, x, size, since: null as number | null, look: "" }
  })
}

/** The painted world, which stands still while all else goes on in it. */
export const createWorld = (drawings: Drawings) => {
  const behind = new Container()
  /** What the kids' trees stand behind. */
  const front = new Container()
  const shadows = new Graphics()
  const sky = createSky()
  const woods = createWoods()
  const far = [...sky, ...woods]
  const trees = createTrees()
  const grass = createGrass()
  const dirt = painting(DIRT_SIZE, paintDirt, 1.5)
  const grounds = Array.from({ length: LEVEL.pits.length + 2 }, () => {
    const ground = new TilingSprite({ texture: dirt, height: DIRT_SIZE.height })
    ground.tileScale.set(1 / 1.5)
    ground.y = GROUND_Y
    return ground
  })
  behind.addChild(
    ...far.map(({ sprite }) => sprite),
    ...trees.map(({ mesh }) => mesh),
  )
  front.addChild(...grounds, ...grass.map(({ sprite }) => sprite), shadows)
  let wobbled = -1

  return {
    behind,
    front,
    /** The page is empty again. */
    clear() {
      for (const each of far) each.since = null
      for (const each of grass) each.since = null
    },
    /** `treeAt` is how much of the tree at a place is drawn, from 0 to 1. */
    draw(
      { terrain, player }: Game,
      view: View,
      time: number,
      seed: number,
      treeAt: (x: number) => number,
    ) {
      const { left, right } = view
      for (const [index, each] of far.entries()) {
        const { sprite, speed, wide } = each
        const x = LEVEL.left + each.x + (left - LEVEL.left) * (1 - speed)
        sprite.visible = x > left - wide / 2 && x < right + wide / 2
        if (!sprite.visible) continue
        const isReady = speed === SKY_SPEED || player.x > WOODS_FROM
        // One after the other, from where the player comes.
        if (each.since === null && isReady) {
          each.since = time + ((x - left) / PAGE_WIDTH) * 45
        }
        const part =
          each.since === null
            ? 0
            : Math.max(0, Math.min(1, (time - each.since) / SOAK_STEPS))
        sprite.alpha = each.strength * part * (2 - part)
        sprite.x = x
        if (each.since === null || speed === SKY_SPEED) continue
        const name = `wood ${each.x}`
        const turn = turnOf(name, time - each.since, WOODS_PACE)
        if (turn > 0 && index % 2) sprite.visible = false
        if (turn === 0) continue
        const kid = drawings.artistOf(name, turn)
        const look = drawings.lookOf(kid)
        if (look === each.look) continue
        each.look = look
        drawings.dress(sprite, kid, KIDS_TREES[index % KIDS_TREES.length])
        sprite.anchor.set(0)
        sprite.scale.set(sprite.scale.x * FAR_TREE)
      }

      const isNew = seed !== wobbled
      wobbled = seed
      trees.forEach(({ x, mesh, buffer, flat }, index) => {
        const part = treeAt(x)
        const half = TREE_SIZE.width / 2
        mesh.visible = part > 0.35 && x > left - half && x < right + half
        if (!mesh.visible) return
        mesh.alpha = Math.min(1, (part - 0.35) / 0.65)
        if (!isNew) return
        const { data } = buffer
        for (let i = 0; i < flat.length; i += 1) {
          const off = spread(seed + i * 0.37 + index) * 2 - 1
          data[i] = flat[i] + off * LOOSE * FINE
        }
        buffer.update()
      })

      const { pits } = terrain
      grounds.forEach((ground, index) => {
        const from = index === 0 ? LEVEL.left - 60 : pits[index - 1]?.right
        ground.visible = from !== undefined && index <= pits.length
        if (!ground.visible) return
        ground.x = from
        ground.width = (pits[index]?.left ?? LEVEL.arena.right + 60) - from
        // So that the paint stays where it is as a pit gets wider.
        ground.tilePosition.x = -from
      })

      grass.forEach((each, index) => {
        const { sprite, x, size } = each
        sprite.visible =
          x > left - 40 &&
          x < right + 40 &&
          !pits.some((pit) => x > pit.left - 10 && x < pit.right + 10)
        if (!isNew || !sprite.visible) return
        sprite.skew.x = (spread(seed + index) - 0.5) * 0.16
        each.since ??= time
        const patch = `grass ${Math.floor(index / PATCH)}`
        const turn = turnOf(patch, time - each.since, GRASS_PACE)
        if (turn === 0) return
        const kid = drawings.artistOf(patch, turn)
        const look = drawings.lookOf(kid)
        if (look === each.look) return
        each.look = look
        drawings.dress(sprite, kid, "grass")
        sprite.anchor.set(0)
        // One of theirs is as wide as two of the painted ones.
        const wide = index % 2 ? 0 : size
        sprite.scale.set(sprite.scale.x * wide, sprite.scale.y * wide)
      })
    },
    /** Under everyone, on the ground below them, less the higher they are. */
    shade(
      { terrain }: Game,
      all: readonly Readonly<{ at: Place; wide: number }>[],
    ) {
      shadows.clear()
      for (const { at, wide } of all) {
        const isOver = terrain.pits.some(
          ({ left, right }) => at.x > left && at.x < right,
        )
        if (isOver) continue
        const near = Math.max(0.35, 1 - Math.max(0, GROUND_Y - at.y) / 420)
        for (const part of [1, 0.75]) {
          shadows
            .ellipse(at.x, GROUND_Y + 9, wide * near * part, 7 * near * part)
            .fill({ color: "#2c2638", alpha: 0.3 * near })
        }
      }
    },
  }
}
