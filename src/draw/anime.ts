import { Container, Graphics, Sprite, Text } from "pixi.js"
import { BEAM_STEPS, beamBox, YELL_STEPS, type Beast } from "@/src/sim/beast"
import { LEVEL } from "@/src/sim/level"
import { ATTACK } from "@/src/sim/lines"
import { GROUND_Y, PAGE_HEIGHT } from "@/src/sim/terrain"

const CYAN = "#37d5ff"
const PINK = "#ff5fc4"
/** Where it holds the light that it gathers, from its middle. */
const MOUTH = { x: 92, y: -58 }
/** It leaves one of itself behind every so many steps, for so long. */
const GHOST_EVERY = 2
const GHOST_STEPS = 16
const { left: LEFT, right: RIGHT } = LEVEL.arena

/** The same for the same number, between 0 and 1. */
const some = (index: number) => {
  const wild = Math.sin(index * 127.1 + 11.7) * 43758.5453
  return wild - Math.floor(wild)
}

/** What Dash puts around the anime tiger: speed, light, and a lot of yelling. */
export const createAnime = (tiger: Container) => {
  const behind = new Graphics()
  const ghosts = new Container()
  const light = new Graphics()
  const front = new Container()
  front.addChild(light)
  const words = ATTACK.map((text, index) => {
    const isLast = index === ATTACK.length - 1
    const word = new Text({
      text,
      style: {
        fontFamily: "Impact, Haettenschweiler, sans-serif",
        fontSize: isLast ? 104 : 62,
        fontStyle: "italic",
        fill: isLast ? "#ffe14a" : "#ffffff",
        stroke: { color: isLast ? "#d0202e" : "#1b1a3a", width: 12 },
      },
    })
    word.anchor.set(0.5)
    front.addChild(word)
    return word
  })
  const parent = new Container()
  parent.addChild(behind, ghosts)

  /**
   * It leaves the same again and again, and new ones are only made when there are too
   * few. They are put together out of its parts: to draw it into a picture holds up the game.
   */
  const spare: Container[] = []
  let left: { ghost: Container; at: number }[] = []
  let lastGhost = 0
  const putAway = (ghost: Container) => {
    ghost.visible = false
    spare.push(ghost)
  }
  const clear = () => {
    for (const { ghost } of left) putAway(ghost)
    left = []
  }

  const leaveGhost = (tint: string): Container => {
    const ghost = spare.pop() ?? ghosts.addChild(new Container())
    const from = tiger.worldTransform.clone().invert()
    let used = 0
    const copy = (each: Container) => {
      if (!each.visible) return
      if (each instanceof Sprite) {
        const known = ghost.children[used] as Sprite | undefined
        const part = known ?? ghost.addChild(new Sprite())
        used += 1
        part.texture = each.texture
        part.anchor.copyFrom(each.anchor)
        part.setFromMatrix(from.clone().append(each.worldTransform))
        part.tint = tint
        part.visible = true
      }
      for (const child of each.children) copy(child)
    }
    for (const child of tiger.children) copy(child)
    for (const part of ghost.children.slice(used)) part.visible = false
    ghost.visible = true
    return ghost
  }

  /** Lines that rush past, all over the page. */
  const rush = (time: number, way: number, alpha: number) => {
    for (let index = 0; index < 26; index += 1) {
      const long = 180 + some(index) * 380
      const wide = RIGHT - LEFT + long * 2
      const passed = (some(index + 50) * wide + time * 60) % wide
      const x = way > 0 ? LEFT - long + passed : RIGHT + long - passed
      const y = 30 + some(index + 90) * (GROUND_Y - 60)
      behind
        .rect(x, y, long, 2 + some(index + 7) * 5)
        .fill({ color: index % 3 ? "#ffffff" : CYAN, alpha })
    }
  }

  const gather = (x: number, y: number, part: number, time: number) => {
    const size = 8 + part * part * 46
    for (let index = 0; index < 16; index += 1) {
      const near = 1 - ((time / 26 + some(index)) % 1)
      const angle = some(index + 30) * Math.PI * 2
      const far = size + near * 190
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
      light
        .moveTo(x + dx * far, y + dy * far)
        .lineTo(x + dx * (far + 26), y + dy * (far + 26))
        .stroke({ color: index % 2 ? CYAN : PINK, width: 4, alpha: 1 - near })
    }
    const beat = 1 + Math.sin(time * 0.9) * 0.1
    light
      .circle(x, y, size * 1.7 * beat)
      .fill({ color: CYAN, alpha: 0.3 })
      .circle(x, y, size * 1.25)
      .fill({ color: CYAN, alpha: 0.75 })
      .circle(x, y, size * 0.8 * beat)
      .fill("#ffffff")
  }

  const shine = (beast: Beast, time: number) => {
    const box = beamBox(beast)
    if (!box) return
    const { since, facing } = beast
    const x = beast.x + MOUTH.x * facing
    const end = facing < 0 ? LEFT - 60 : RIGHT + 60
    const middle = box.top + box.height / 2
    const opens = Math.min(1, since / 5)
    const closes = Math.min(1, (BEAM_STEPS - since) / 8)
    const half = (box.height / 2) * opens * Math.max(0.1, closes)
    const band = (much: number, color: string, alpha: number, wild: number) => {
      const top: number[] = []
      const bottom: number[] = []
      for (let part = 0; part <= 1; part += 0.05) {
        const at = x + (end - x) * part
        const wave = Math.sin(part * 34 - time * 1.4) * wild
        // It comes out of its mouth, and is all there soon after that.
        const open = Math.min(1, 0.45 + part * 7)
        top.push(at, middle - half * much * open - wave)
        bottom.unshift(at, middle + half * much * open + wave)
      }
      light.poly([...top, ...bottom]).fill({ color, alpha })
    }
    band(1.25, PINK, 0.35, 6)
    band(1, CYAN, 0.9, 4)
    band(0.62, "#c9f6ff", 1, 3)
    band(0.36, "#ffffff", 1, 2)
    gather(x, middle, 0.9 * opens * closes, time)
  }

  return {
    behind: parent,
    front,
    show(beast: Beast | null, view: Container, time: number) {
      behind.clear()
      light.clear()
      for (const word of words) word.visible = false
      if (beast?.artist !== "anime" || beast.kind !== "tiger") {
        if (left.length > 0) clear()
        return
      }
      const { mood, since, facing, x, y } = beast

      if (mood === "zip") {
        rush(time, facing, 0.55)
        if (time - lastGhost >= GHOST_EVERY) {
          lastGhost = time
          const ghost = leaveGhost(left.length % 2 ? CYAN : PINK)
          ghost.position.set(view.x, view.y)
          ghost.scale.x = facing
          left.push({ ghost, at: time })
        }
      }
      if (time < lastGhost) lastGhost = 0
      left = left.filter(({ ghost, at }) => {
        const part = (time - at) / GHOST_STEPS
        if (part >= 0 && part < 1) {
          ghost.alpha = 0.6 * (1 - part)
          return true
        }
        putAway(ghost)
        return false
      })

      if (mood === "gleam") {
        // A glint in its eye, on the way that it will go.
        const part = since / 34
        const size = 60 * Math.sin(Math.min(1, part) * Math.PI)
        const [at, high] = [x + facing * 78, view.y - 62]
        light
          .star(at, high, 4, size, size * 0.12, time * 0.08)
          .fill("#ffffff")
          .star(at, high, 4, size * 0.7, size * 0.1, -time * 0.05)
          .fill({ color: CYAN, alpha: 0.8 })
        const end = facing < 0 ? LEFT : RIGHT
        behind.rect(Math.min(x, end), y - 34, Math.abs(end - x), 68).fill({
          color: PINK,
          alpha: 0.1 + 0.12 * Math.abs(Math.sin(time / 3)),
        })
      }

      if (mood === "yell" || mood === "beam") {
        const part = mood === "yell" ? since / YELL_STEPS : 1
        behind
          .rect(LEFT - 200, -200, RIGHT - LEFT + 400, PAGE_HEIGHT + 400)
          .fill({ color: "#141235", alpha: 0.6 * Math.min(1, part * 2) })
        rush(time * 0.35, -facing, 0.12 + part * 0.2)
        const middle = Math.max(
          LEFT + 330,
          Math.min(RIGHT - 330, x + facing * 190),
        )
        words.forEach((word, index) => {
          const isLast = index === words.length - 1
          // The last is for when it comes.
          const from = isLast ? YELL_STEPS - 12 : 12 + index * 42
          const age = (mood === "yell" ? since : YELL_STEPS + since) - from
          if (age < 0 || (mood === "beam" && !isLast)) return
          word.visible = true
          const pop = 1 + Math.max(0, 1 - age / 7) * 0.9
          word.scale.set(pop)
          word.rotation = -0.06 + Math.sin(time * 1.7 + index) * 0.012
          const shake = Math.sin(time * 2.9 + index * 2) * (isLast ? 5 : 2)
          word.position.set(
            middle + (isLast ? 0 : (index - 1) * 215) + shake,
            isLast ? GROUND_Y - 300 : GROUND_Y - 270 + (index % 2) * 34,
          )
          if (isLast) return
          // They make room for it.
          word.alpha = since > YELL_STEPS - 12 ? 0.25 : 1
        })
      }
      if (mood === "yell") {
        const high = view.y + MOUTH.y
        gather(x + facing * MOUTH.x, high, since / YELL_STEPS, time)
      }
      shine(beast, time)
    },
  }
}
