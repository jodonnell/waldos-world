import { Container } from "pixi.js"
import { DUEL_LEFT, type Fight } from "@/src/sim/duels"
import { createEaterArt } from "./eater"
import { createTopplerArt } from "./toppler"

/** Whichever tiger as large as the page is being fought. */
export const createDuelArt = async () => {
  const [eater, toppler] = await Promise.all([
    createEaterArt(),
    createTopplerArt(),
  ])
  const behind = new Container({ x: DUEL_LEFT })
  behind.addChild(eater.behind, toppler.view)
  const front = new Container({ x: DUEL_LEFT })
  front.addChild(eater.front)

  return {
    behind,
    front,
    textures: [...eater.textures, ...toppler.textures],
    show(before: Fight | null, now: Fight | null, alpha: number, time: number) {
      const eaten = before?.name === "eater" ? before.state : null
      eater.show(eaten, now?.name === "eater" ? now.state : null, alpha, time)
      const stood = before?.name === "toppler" ? before.state : null
      const stands = now?.name === "toppler" ? now.state : null
      toppler.show(stood, stands, alpha, time)
    },
  }
}
