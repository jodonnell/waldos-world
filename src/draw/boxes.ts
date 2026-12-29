import { Application, Container, Graphics, Text } from "pixi.js"
import { beastBox } from "@/src/sim/beast"
import type { Box } from "@/src/sim/box"
import type { Game } from "@/src/sim/game"
import { goonBox } from "@/src/sim/goon"
import { LEVEL } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { MAX_HP, playerBox } from "@/src/sim/player"
import { FIRE_SIZE } from "@/src/sim/shots"
import { GROUND_Y, LAVA_Y, PAGE_HEIGHT, PAGE_WIDTH } from "@/src/sim/terrain"
import { between, createCamera, pencil, words, type View } from "./view"

const INK = 0x33333d
const HINTS: readonly (readonly [number, string])[] = [
  [-900, "SHOOT\npad X / left mouse, F or X"],
  [640, "JUMP\npad A / Space or Z"],
  [1180, "DUCK: down\nSTAND AND AIM\npad RB / right mouse or C"],
  [2740, "DASH, in the air too\npad Y / Shift"],
]
const SHAKE_STEPS = 18

/** Plain boxes, to find out how the game plays before it is drawn. */
export const createBoxView = async (): Promise<View> => {
  const app = new Application()
  await app.init({
    background: "#d8d2c4",
    resizeTo: window,
    antialias: true,
    autoDensity: true,
    resolution: window.devicePixelRatio,
    autoStart: false,
  })
  document.body.appendChild(app.canvas)

  const page = new Container()
  const world = new Container()
  const pen = new Graphics()
  const top = new Graphics()
  const edge = new Graphics().rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT).fill("white")
  const paper = new Graphics()
    .rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT)
    .fill("#fbf9f1")
  const said = new Text({
    style: {
      fontFamily: "Comic Sans MS, sans-serif",
      fontSize: 36,
      fill: INK,
      align: "center",
      wordWrap: true,
      wordWrapWidth: 900,
    },
  })
  said.anchor.set(0.5, 0)
  said.position.set(PAGE_WIDTH / 2, 70)
  for (const [x, text] of HINTS) {
    const hint = new Text({
      text,
      style: { fontSize: 20, fill: 0x8a8a99, align: "center" },
    })
    hint.anchor.set(0.5, 1)
    hint.position.set(x, GROUND_Y - 170)
    world.addChild(hint)
  }
  world.addChild(pen)
  page.addChild(paper, world, top, said, edge)
  page.mask = edge
  app.stage.addChild(page)

  const camera = createCamera()

  const box = ({ left, top, width, height }: Box, color: number, alpha = 1) =>
    pen.rect(left, top, width, height).fill({ color, alpha })

  const drawGround = ({ terrain }: Game) => {
    let from: number = LEVEL.left
    for (const { left, right } of terrain.pits) {
      pen.rect(from, GROUND_Y, left - from, PAGE_HEIGHT).fill(0xb9b6ad)
      pen.rect(left, LAVA_Y - 20, right - left, PAGE_HEIGHT).fill(0xf0602c)
      from = right
    }
    pen
      .rect(from, GROUND_Y, LEVEL.arena.right - from, PAGE_HEIGHT)
      .fill(0xb9b6ad)
    for (const { left, right, y } of terrain.platforms) {
      pen.rect(left, y, right - left, 18).fill(0x77746c)
    }
  }

  const drawPlayer = (before: Game, game: Game, alpha: number) => {
    const { player, weapon } = game
    // While nothing can hurt it, it blinks.
    if (player.safe % 10 > 5 && game.phase !== "dead") return
    const place = between(before.player, player, alpha)
    const moved = { ...player, ...place }
    box(playerBox(moved), game.phase === "dead" ? 0xaaaaaa : 0x3465c9)
    const chest = place.y - (player.ducking ? 24 : 50)
    pen
      .moveTo(place.x, chest)
      .lineTo(place.x + player.aim.x * 40, chest + player.aim.y * 40)
      .stroke({ width: 9, color: weapon === "water" ? 0x2aa9e0 : INK })
  }

  const drawBeast = (before: Game, game: Game, alpha: number) => {
    const { beast } = game
    if (!beast) return
    const place = between(before.beast, beast, alpha)
    const shape = beastBox({ ...beast, ...place })
    const isDragon = beast.kind === "dragon"
    const colors = { doused: 0x7fa6b5, beaten: 0xaaaaaa }
    const color =
      beast.mood === "doused" || beast.mood === "beaten"
        ? colors[beast.mood]
        : isDragon
          ? 0x3f9a4d
          : 0xf29a2e
    box(shape, color, beast.mood === "drawn" ? 0.35 : 1)
    if (beast.mood === "drawn") return
    // Its head shows which way it looks, and the tiger's what it is going to do.
    const crouches = beast.mood === "prowl" && beast.plan === "pounce"
    const lowers = beast.mood === "prowl" && beast.plan === "charge"
    pen
      .circle(
        place.x + (beast.facing * shape.width) / 2,
        shape.top + (lowers ? shape.height * 0.75 : crouches ? -14 : 20),
        24,
      )
      .fill(crouches || lowers ? 0xd83a2e : color)
    if (isDragon && beast.heat > 0 && beast.mood !== "beaten") {
      pen
        .rect(shape.left, shape.top, shape.width, shape.height)
        .stroke({ width: 3 + beast.heat / 2, color: 0xf0602c })
    }
  }

  return {
    draw(before, game, alpha) {
      const scale = Math.min(
        app.screen.width / PAGE_WIDTH,
        app.screen.height / PAGE_HEIGHT,
      )
      page.scale.set(scale)
      page.position.set(
        (app.screen.width - PAGE_WIDTH * scale) / 2,
        (app.screen.height - PAGE_HEIGHT * scale) / 2,
      )
      const time = game.step - 1 + alpha
      const { x } = between(before.player, game.player, alpha)
      const shake = Math.max(0, SHAKE_STEPS - (time - game.changedAt))
      world.x =
        -camera(x, time / STEPS_PER_SECOND) + Math.sin(time * 1.9) * shake * 0.4

      pen.clear()
      drawGround(game)
      for (const goon of game.goons) box(goonBox(goon), 0x8d4fb0)
      drawBeast(before, game, alpha)
      drawPlayer(before, game, alpha)
      // They fly straight on, so where they were is known from their speed.
      const back = 1 - alpha
      for (const shot of game.shots) {
        pen
          .circle(shot.x - shot.vx * back, shot.y - shot.vy * back, 8)
          .fill(shot.kind === "water" ? 0x2aa9e0 : INK)
      }
      for (const fire of game.fires) {
        pen
          .circle(
            fire.x - fire.vx * back,
            fire.y - fire.vy * back,
            FIRE_SIZE[fire.kind] / 2,
          )
          .fill(0xf0602c)
      }
      const at = pencil(game)
      if (at) {
        const wiggle = Math.sin(time * 0.9) * 10
        const tip = { x: at.x + wiggle, y: at.y + Math.cos(time * 0.7) * 8 }
        pen
          .poly([
            tip,
            { x: tip.x + 60, y: tip.y - 95 },
            { x: tip.x + 85, y: tip.y - 78 },
          ])
          .fill(0xf5c518)
      }

      top.clear()
      for (let heart = 0; heart < MAX_HP; heart += 1) {
        top.rect(30 + heart * 38, 28, 28, 28)
        if (heart < game.player.hp) top.fill(0xd83a2e)
        else top.stroke({ width: 2, color: 0xc4b8b0 })
      }
      said.text = words(game)
      app.render()
    },
  }
}
