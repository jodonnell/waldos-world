import { Application, Container, Graphics, Text } from "pixi.js"
import { isHidden, type Beast } from "@/src/sim/beast"
import type { Goon } from "@/src/sim/goon"
import { SHOOT_EVERY, type Game } from "@/src/sim/game"
import { grown } from "@/src/sim/evolve"
import { LEVEL } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { MOON } from "@/src/sim/moon"
import { turned } from "@/src/sim/player"
import { GROUND_Y, LAVA_Y, PAGE_HEIGHT, PAGE_WIDTH } from "@/src/sim/terrain"
import { dizzy, hazard, underpants } from "./doodle/figures"
import { handOf, kid } from "./doodle/kid"
import { foeDoodle, goonDoodle } from "./doodle/foes"
import { FONT, groundLine, NOTE_COLOR, NOTES } from "./doodle/scenery"
import {
  brushed,
  crayon,
  drawnSoFar,
  INK,
  line,
  place,
  trace,
  type Point,
  type Stroke,
} from "./doodle/strokes"
import { warmUp } from "./warmUp"
import { createArsenal } from "./arsenal"
import { createBackground } from "./background"
import { createCamera, viewOf } from "./camera"
import { landOf, type Land } from "./land"
import { createMoon } from "./moon/moon"
import { MOON_NOTES, moonSpots } from "./moon/spots"
import { createShadows } from "./shadows"
import { createFeelings } from "./feelings"
import { createEffects } from "./effects"
import { createWorld } from "./paint/world"
import { createAnime } from "./anime"
import { createGrass } from "./grass"
import { createTigerArt } from "./tiger"
import { createCreatures, turnsOf } from "./creatures"
import { loadDrawings } from "./drawings"
import { createGallery } from "./gallery"
import { createDuelArt } from "./duels/duels"
import { fitPage } from "./fit"
import { between, boil, pencil, shaking, touchUp, type View } from "./view"

/** Bad guys are drawn anew after so many steps. */
const STEPS_PER_DRAWING = 3

const pencilDoodle = (): Stroke[] => [
  line(
    [
      [0, 0],
      [12, -30],
      [30, -20],
      [0, 0],
    ],
    INK,
    3,
    "#f0d2a0",
  ),
  line(
    [
      [0, 0],
      [4, -10],
      [10, -7],
      [0, 0],
    ],
    INK,
    3,
    INK,
  ),
  line(
    [
      [12, -30],
      [92, -168],
      [110, -158],
      [30, -20],
      [12, -30],
    ],
    INK,
    3.5,
    "#f7c325",
  ),
  line(
    [
      [21, -25],
      [101, -163],
    ],
    "#c9930f",
    3,
  ),
  line(
    [
      [92, -168],
      [101, -184],
      [119, -174],
      [110, -158],
      [92, -168],
    ],
    INK,
    3.5,
    "#ee9aa6",
  ),
]

const PAPER = "#fffef8"
/** The same line cut out of paper, a little wider. */
const paperOf = (stroke: Stroke): Stroke => ({
  ...stroke,
  color: PAPER,
  width: stroke.width + 8,
  isBrushed: false,
  ...(stroke.fill && { fill: PAPER }),
})

/** A shot that flies to the right, with what it leaves behind it. */
const shotDoodle = (): Stroke[] => {
  const speed = [-7, 6].map((y) =>
    line(
      [
        [-20, y],
        [-44 + Math.abs(y), y * 0.8],
      ],
      INK,
      1.8,
    ),
  )
  const body: Point[] = [
    [15, 0],
    [8, -7],
    [-10, -7],
    [-13, 0],
    [-10, 7],
    [8, 7],
    [15, 0],
  ]
  return [...speed, { ...line(body, INK, 3.4, "#ffffff"), wobble: 0.8 }]
}

/** The game as a drawing on a page of a notebook. */
export const createPixiView = async (): Promise<View> => {
  const app = new Application()
  await app.init({
    background: "#fbf9f1",
    antialias: true,
    autoStart: false,
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT,
  })
  document.body.appendChild(app.canvas)

  const page = new Container()
  const world = new Container()
  const paper = new Graphics()
  const still = new Graphics()
  const moving = new Graphics()
  const drawings = await loadDrawings()
  const painted = createWorld(drawings)
  const moon = await createMoon(drawings)
  const shadows = createShadows()
  const gallery = createGallery(drawings)
  const creatures = createCreatures(drawings)
  const arsenal = createArsenal(drawings)
  world.addChild(paper, painted.behind, moon.behind, gallery.behind)
  world.addChild(painted.front, moon.front, shadows.view, still)
  /** How to play is written on the page. */
  const [notes, moonNotes] = [NOTES, MOON_NOTES].map((all) => {
    const holder = world.addChild(new Container())
    for (const { at, text, size } of all) {
      const note = new Text({
        text,
        resolution: 2,
        style: {
          fontFamily: FONT,
          fontSize: size,
          fill: NOTE_COLOR,
          align: "center",
          // Paper around it, where it goes over a painting.
          stroke: { color: "#fbf9f1", width: size / 5, join: "round" },
        },
      })
      note.anchor.set(0.5)
      note.position.set(...at)
      holder.addChild(note)
    }
    return holder
  })
  const foePens = new Container()
  const front = new Graphics()
  const [tiger, duels] = await Promise.all([createTigerArt(), createDuelArt()])
  const anime = createAnime(tiger.view)
  const grass = createGrass()
  world.addChild(anime.behind, grass.behind, moving, tiger.view, foePens)
  world.addChild(creatures.view, moon.near, gallery.front, duels.behind)
  world.addChild(grass.front, arsenal.behind, front, arsenal.front)
  world.addChild(anime.front, duels.front)
  page.addChild(world)
  app.stage.addChild(page)

  for (let y = 40 - PAGE_HEIGHT; y < PAGE_HEIGHT; y += 36) {
    paper
      .moveTo(LEVEL.left - 50, y)
      .lineTo(LEVEL.arena.right + 50, y)
      .stroke({ width: 1.5, color: "#cfe0ee" })
  }
  for (let x = LEVEL.left; x < LEVEL.arena.right; x += PAGE_WIDTH) {
    paper
      .moveTo(x + 90, -PAGE_HEIGHT)
      .lineTo(x + 90, PAGE_HEIGHT)
      .stroke({ width: 2, color: "#f0b5b5" })
  }

  const draw = (pen: Graphics, strokes: readonly Stroke[], seed: number) =>
    strokes.forEach((stroke, index) => {
      const { color, width, fill, alpha = 1 } = stroke
      // Paint that he hasn't come to yet.
      if (!fill && (width === 0 || stroke.points.length < 2)) return
      if (fill || !stroke.isBrushed) trace(pen, stroke, seed + index)
      if (fill) pen.fill({ color: fill, alpha })
      // Paint alone, with no line around it.
      if (width === 0) return
      if (stroke.isBrushed) {
        pen.poly(brushed(stroke, seed + index).flat()).fill({ color, alpha })
        return
      }
      if (fill) trace(pen, stroke, seed + index)
      pen.stroke({ color, width, alpha, cap: "round", join: "round" })
    })

  const lava = (left: number, right: number, time: number): Stroke[] => {
    const wave = (y: number, shift: number): Point[] => {
      const points: Point[] = []
      for (let x = left; x < right; x += 22) {
        points.push([x, y + Math.sin(x / 26 + time / 14 + shift) * 5])
      }
      return [...points, [right, y]]
    }
    const top = wave(LAVA_Y - 22, 0)
    const shape: Point[] = [
      ...top,
      [right, PAGE_HEIGHT + 10],
      [left, PAGE_HEIGHT + 10],
      top[0],
    ]
    return [
      line(shape, "#8e1f1a", 4, "#e4572e"),
      line(
        [...wave(LAVA_Y - 4, 2), ...shape.slice(-3, -1)],
        "#f3a13c",
        2.6,
        "#d63c28",
      ),
      line(
        [...wave(LAVA_Y + 22, 4), ...shape.slice(-3, -1)],
        "#ef7a2c",
        2.6,
        "#b02a22",
      ),
      ...crayon(shape, "#7d1a1a", 19, 1.6),
      line(
        [
          [left, GROUND_Y],
          [left, PAGE_HEIGHT],
        ],
        INK,
        4,
      ),
      line(
        [
          [right, GROUND_Y],
          [right, PAGE_HEIGHT],
        ],
        INK,
        4,
      ),
    ]
  }

  const emptyPage = (level: Game["level"]) =>
    createBackground(level === 2 ? moonSpots() : undefined)
  let level: Game["level"] = 1
  let background = emptyPage(level)
  /** The time up to which he has drawn it. */
  let drawnUpTo = 0

  const drawStill = (
    game: Game,
    land: Land,
    { left, top, bottom }: ReturnType<typeof viewOf>,
    seed: number,
  ) => {
    still.clear()
    const isSeen = (from: number, to: number) =>
      to > left - 200 && from < left + PAGE_WIDTH + 200
    for (const spot of background.done()) {
      const { at, doodle, isPainted } = spot
      if (isPainted || gallery.isTaken(spot)) continue
      if (at[1] < top - 150 || at[1] > bottom + 150) continue
      if (isSeen(at[0] - 100, at[0] + 100)) {
        draw(still, place(doodle(game.step), at), seed + at[0])
      }
    }
    let from = land.left
    const solid = (to: number) => {
      const start = Math.max(from, left - 100)
      const end = Math.min(to, left + PAGE_WIDTH + 100)
      if (start >= end) return
      draw(still, [groundLine(from, to)], seed)
    }
    for (const pit of game.terrain.pits) {
      solid(pit.left)
      if (isSeen(pit.left, pit.right)) {
        draw(still, lava(pit.left, pit.right, game.step), seed)
      }
      from = pit.right
    }
    solid(land.right)
  }

  /** One that is drawn by itself, and moved between one drawing and the next. */
  const figures = new Map<string, { pen: Graphics; drawn: string }>()
  const drawFoe = (
    name: string,
    foe: Goon | Beast,
    at: Readonly<{ x: number; y: number }>,
    time: number,
    seed: number,
    doodle: () => readonly Stroke[],
  ) => {
    const known = figures.get(name)
    const pen = known?.pen ?? foePens.addChild(new Graphics())
    pen.position.set(at.x, at.y)
    pen.scale.x = foe.facing
    // Not all of them in the same frame, as there can be a lot to draw.
    const turn = Math.floor((time + name.length) / STEPS_PER_DRAWING)
    const drawn = [turn, foe.mood, foe.hurt > 3].join()
    if (known?.drawn === drawn) return
    figures.set(name, { pen, drawn })
    pen.clear()
    draw(pen, doodle(), seed)
  }

  warmUp(app.renderer, app.stage, [
    ...drawings.textures,
    ...tiger.textures,
    ...duels.textures,
    ...moon.textures,
  ])

  const camera = createCamera()
  const effects = createEffects()
  const feelings = createFeelings()
  let stillKey = ""

  return {
    see(game) {
      effects.see(game)
      arsenal.see(game)
      drawings.learn(game.crew)
      feelings.see(game)
    },
    draw(before, game, alpha) {
      const { width, height, scale, pixels } = fitPage(app.canvas)
      if (
        app.renderer.width !== width * pixels ||
        app.renderer.height !== height * pixels
      ) {
        app.renderer.resize(width * pixels, height * pixels)
        fitPage(app.canvas)
      }
      page.scale.set(scale * pixels)

      const time = game.step - 1 + alpha
      const seed = boil(time)
      const { player } = game
      const at = between(before.player, player, alpha)
      const foe = game.duel
        ? "everywhere"
        : game.beast && between(before.beast, game.beast, alpha).x
      const land = landOf(game)
      const seen = camera(at, foe, time / STEPS_PER_SECOND, land)
      const { left, zoom, up } = seen
      const view = viewOf(seen)
      const isMoon = game.level === 2
      const jolt = shaking(game, time) * 8 + effects.shake()
      world.scale.set(zoom)
      world.position.set(
        -left * zoom + Math.sin(time * 1.9) * jolt,
        -view.top * zoom + Math.cos(time * 2.3) * jolt * 0.6,
      )

      // A new game begins on an empty page.
      if (time < drawnUpTo - 1 || game.level !== level) {
        level = game.level
        background = emptyPage(level)
        painted.clear()
        moon.clear()
        gallery.clear()
      }
      const needed = pencil(game, time)
      const passed = Math.max(0, Math.min(5, time - drawnUpTo))
      const tip = background.pass(
        passed,
        view,
        at.x,
        needed ?? touchUp(game, time, view),
      )
      drawnUpTo = time

      const drawn = new Map([
        ...background.begun().map(
          ([
            {
              at: [x],
            },
            part,
          ]) => [x, part] as const,
        ),
        // His own is gone once the kids have it.
        ...background
          .done()
          .map((spot) => [spot.at[0], gallery.isTaken(spot) ? 0 : 1] as const),
      ])
      gallery.begin()
      gallery.showSpots(background.done(), view, time, seed, isMoon)
      painted.behind.visible = painted.front.visible = !isMoon
      moon.behind.visible = moon.front.visible = moon.near.visible = isMoon
      notes.visible = !isMoon
      moonNotes.visible = isMoon && land.isAfloat
      // Once it fights, it is drawn along with all that it does.
      const isUp = game.duel?.name === "house"
      const partAt = (x: number) =>
        isUp && x === MOON.door ? 0 : (drawn.get(x) ?? 0)
      if (isMoon) moon.draw(before, game, alpha, view, up, time, seed, partAt)
      else painted.draw(game, view, time, seed, partAt)
      shadows.draw(game.terrain, [
        ...(player.isUpside ? [] : [{ at, wide: 24 }]),
        ...game.goons.map((goon) => ({
          at: goon,
          wide: goon.kind === "strong" ? 48 : 26,
        })),
        ...(game.beast && !isHidden(game.beast)
          ? [{ at: game.beast, wide: 74 }]
          : []),
      ])

      const key = [
        seed,
        Math.floor(left / 90),
        Math.floor(up / 90),
        level,
        game.trick.pit.right,
        background.done().length,
        background.done().filter(gallery.isTaken).length,
      ].join()
      if (key !== stillKey) {
        stillKey = key
        drawStill(game, land, view, seed)
      }

      moving.clear()
      front.clear()
      for (const [{ at: spot, doodle }, part] of background.begun()) {
        if (isUp && spot[0] === MOON.door) continue
        const strokes = drawnSoFar(place(doodle(time), spot), part)
        draw(moving, strokes, seed + spot[0])
      }
      // On the way up there is none of that.
      if (!land.isAfloat) {
        const things = [
          ...gallery.showLedges(before, game, alpha, view, time),
          ...gallery.showStars(game, view, time),
        ]
        if (isMoon) draw(moving, things.map(paperOf), seed)
        draw(moving, things, seed)
      }
      draw(moving, effects.strokes(true), seed)
      const drawPencil = (pen: Graphics) => {
        if (!tip) return
        const doodle = place(pencilDoodle(), [tip.x, tip.y], { scale: 1.2 })
        draw(pen, doodle, 1)
      }
      // It is in front only when it matters to who plays.
      if (!needed) drawPencil(moving)
      const shown = new Set<string>()
      for (const goon of game.goons) {
        // Each keeps to its own ground, by which it is known again.
        const { kind, min } = goon
        const was = before.goons.find(
          (each) => each.kind === kind && each.min === min,
        )
        if (goon.x < view.left - 150 || goon.x > view.right + 150) continue
        if (goon.y < view.top - 50 || goon.y > view.bottom + 250) continue
        const name = `${kind} ${min}`
        shown.add(name)
        const spot = between(was ?? null, goon, alpha)
        const turns = turnsOf(name, goon, game.seen)
        if (turns > 0) creatures.show(name, goon, spot, time, turns)
        drawFoe(name, goon, spot, time, seed, () => {
          if (turns > 0) return []
          const doodle = goonDoodle(goon, time, game.seen)
          return isMoon ? [...doodle.map(paperOf), ...doodle] : doodle
        })
        if (isMoon) moon.showBowl(goon, spot)
      }
      if (game.beast) {
        const { beast } = game
        shown.add(beast.kind)
        const spot = between(before.beast, beast, alpha)
        const isArt = tiger.show(beast, time)
        tiger.view.position.set(spot.x, spot.y)
        tiger.view.scale.x = beast.facing
        drawFoe(beast.kind, beast, spot, time, seed, () => {
          if (!isArt) return foeDoodle(beast, time, game.seen)
          if (beast.mood === "bald") return underpants(0)
          return beast.mood === "reeling" ? dizzy(time) : []
        })
      } else tiger.show(null, time)
      for (const { goon, ...spot } of effects.tossed()) {
        const name = `${goon.kind} ${goon.min}`
        const turns = turnsOf(name, goon, game.seen)
        creatures.toss(name, goon, spot, time, turns)
      }
      creatures.sweep()
      anime.show(game.beast, tiger.view, time)
      duels.show(before.duel, game.duel, alpha, time, at)
      grass.show(game.beast, tiger.view, time)
      for (const [name, { pen }] of figures) {
        if (shown.has(name)) continue
        pen.destroy()
        figures.delete(name)
      }
      arsenal.begin()
      const isWaldosGun = arsenal.isWaldos(time)
      if (player.safe % 10 <= 5 || game.phase === "dead") {
        const isDead = game.phase === "dead"
        // On the ceiling it is drawn as on the ground, and then turned over.
        const { isUpside } = player
        const way = isUpside ? -1 : 1
        const posed = { ...player, ...at }
        const felt = feelings.now(game)
        const { look } = felt
        const feeling = { ...felt, look: { x: look.x, y: look.y * way } }
        const upright = isUpside ? { ...turned(player), ...at } : posed
        const kick = Math.max(0, (game.reload - SHOOT_EVERY + 4) / 4)
        const doodle = kid(upright, isWaldosGun, isDead, feeling, time, kick)
        if (!isWaldosGun && !isDead) {
          const [x, y] = handOf(upright, feeling, time)
          const hand = { x: at.x + x, y: at.y + y * way }
          arsenal.showGun(posed, hand, kick, time)
        }
        const placed = place(doodle, [at.x, at.y], {
          // Half a turn, and the other side of it.
          flip: player.facing < 0 !== isUpside,
          turn: isUpside ? Math.PI : 0,
        })
        // Its thin lines would be lost in a mouth or in the dark, so there is paper around them.
        if (game.duel || isMoon) draw(front, placed.map(paperOf), seed)
        draw(front, placed, seed)
      }
      // They fly straight on, but not while all holds still.
      const back = before.freeze > 0 ? 0 : 1 - alpha
      if (!isWaldosGun) arsenal.showShots(game.shots, back, time)
      for (const { x, y, vx, vy } of isWaldosGun ? game.shots : []) {
        const spot: Point = [x - vx * back, y - vy * back]
        const turn = Math.atan2(vy, vx)
        draw(front, place(shotDoodle(), spot, { turn }), seed)
      }
      // What they throw is as well made as the best of them.
      const foes = [...game.goons, ...(game.beast ? [game.beast] : [])]
      const best = Math.max(
        0,
        ...foes.map(({ kind }) => grown(game.seen, kind)),
      )
      const finest = Math.min(1, best)
      for (const fire of game.fires) {
        const { kind, x, y, vx, vy } = fire
        const spot: Point = [x - vx * back, y - vy * back]
        const at = { x: spot[0], y: spot[1] }
        if (kind === "meteor") {
          draw(moving, moon.showMeteor(fire, at, time), seed)
          continue
        }
        if (best >= 1 && gallery.showFire(fire, at, time)) continue
        const flip = vx < 0
        if (kind === "fish") {
          const turn = Math.atan2(vy, 9)
          draw(front, place(gallery.fish(), spot, { turn, scale: 1.1 }), seed)
          continue
        }
        draw(front, place(hazard(kind, time, finest), spot, { flip }), seed)
      }
      draw(front, effects.strokes(), seed)
      if (isMoon) draw(moving, moon.streaks(game, view, seed), seed)
      arsenal.showBooms(time)
      if (needed) drawPencil(front)
      app.render()
    },
  }
}
