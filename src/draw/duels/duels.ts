import { Container } from "pixi.js"
import { arenaOf, type Fight } from "@/src/sim/duels"
import { createBuilderArt } from "./builder"
import { createEaterArt } from "./eater"
import { createFoldArt } from "./fold"
import { createHouseArt } from "./house"
import { createPageArt } from "./page"
import { createShifterArt } from "./shifter"
import { createTopplerArt } from "./toppler"
import { createWarArt } from "./war"

/** Whichever tiger as large as the page is being fought. */
export const createDuelArt = async () => {
  const [builder, shifter, eater, toppler, war, page, fold, house] =
    await Promise.all([
      createBuilderArt(),
      createShifterArt(),
      createEaterArt(),
      createTopplerArt(),
      createWarArt(),
      createPageArt(),
      createFoldArt(),
      createHouseArt(),
    ])
  const behind = new Container()
  behind.addChild(
    builder.view,
    shifter.view,
    eater.behind,
    toppler.view,
    war.view,
    page.view,
    fold.view,
    ...house.behind,
  )
  const front = new Container()
  front.addChild(eater.front, house.front)

  return {
    behind,
    front,
    textures: [
      ...builder.textures,
      ...shifter.textures,
      ...eater.textures,
      ...toppler.textures,
      ...war.textures,
      ...page.textures,
      ...fold.textures,
      ...house.textures,
    ],
    show(
      before: Fight | null,
      now: Fight | null,
      alpha: number,
      time: number,
      /** Whoever plays, on the page. */
      player: Readonly<{ x: number; y: number }>,
    ) {
      const { left } = arenaOf(now ?? { name: "war" })
      behind.x = front.x = left
      const stacked = before?.name === "builder" ? before.state : null
      const stacks = now?.name === "builder" ? now.state : null
      builder.show(stacked, stacks, alpha, time)
      const shifted = before?.name === "shifter" ? before.state : null
      const shifts = now?.name === "shifter" ? now.state : null
      shifter.show(shifted, shifts, alpha, time)
      const eaten = before?.name === "eater" ? before.state : null
      eater.show(eaten, now?.name === "eater" ? now.state : null, alpha, time)
      const stood = before?.name === "toppler" ? before.state : null
      const stands = now?.name === "toppler" ? now.state : null
      toppler.show(stood, stands, alpha, time)
      const fought = before?.name === "war" ? before.state : null
      war.show(fought, now?.name === "war" ? now.state : null, alpha)
      const cutUp = before?.name === "page" ? before.state : null
      page.show(cutUp, now?.name === "page" ? now.state : null, alpha)
      const folded = before?.name === "fold" ? before.state : null
      fold.show(folded, now?.name === "fold" ? now.state : null, alpha)
      const housed = before?.name === "house" ? before.state : null
      const houses = now?.name === "house" ? now.state : null
      const near = { x: player.x - left, y: player.y }
      house.show(housed, houses, alpha, time, near)
    },
  }
}
