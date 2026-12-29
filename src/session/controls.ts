import type { Input } from "@/src/sim/input"

type Action = keyof Input

/** As in Cuphead, with WASD too. */
const KEYS: Readonly<Record<string, Action>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  KeyA: "left",
  KeyD: "right",
  KeyW: "up",
  KeyS: "down",
  KeyZ: "jump",
  Space: "jump",
  KeyX: "shoot",
  ShiftLeft: "dash",
  ShiftRight: "dash",
  KeyC: "lock",
}

/** Numbers of the standard gamepad, which has an Xbox pad's buttons. */
const BUTTONS: readonly (readonly [number, Action])[] = [
  [0, "jump"], // A
  [2, "shoot"], // X
  [3, "dash"], // Y
  [5, "lock"], // RB
  [12, "up"],
  [13, "down"],
  [14, "left"],
  [15, "right"],
]
const STICK_REACH = 0.4

type Pad = Readonly<{
  connected: boolean
  axes: readonly number[]
  buttons: readonly Readonly<{ pressed: boolean }>[]
}>

export type Controls = Readonly<{
  /** What is held now, or was tapped since it was last read. */
  read: () => Input
  stop: () => void
}>

export const createControls = (
  pads: () => readonly (Pad | null)[] = () => navigator.getGamepads(),
): Controls => {
  const held = new Set<string>()
  const tapped = new Set<Action>()

  const down = (event: KeyboardEvent) => {
    const action = KEYS[event.code]
    if (!action || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    held.add(event.code)
    if (!event.repeat) tapped.add(action)
  }
  const up = (event: KeyboardEvent) => held.delete(event.code)
  const letGo = () => held.clear()
  window.addEventListener("keydown", down)
  window.addEventListener("keyup", up)
  window.addEventListener("blur", letGo)

  return {
    read() {
      const actions = new Set(tapped)
      tapped.clear()
      for (const code of held) actions.add(KEYS[code])
      for (const pad of pads()) {
        if (!pad?.connected) continue
        for (const [index, action] of BUTTONS) {
          if (pad.buttons[index]?.pressed) actions.add(action)
        }
        const [x = 0, y = 0] = pad.axes
        if (x < -STICK_REACH) actions.add("left")
        if (x > STICK_REACH) actions.add("right")
        if (y < -STICK_REACH) actions.add("up")
        if (y > STICK_REACH) actions.add("down")
      }
      const is = (action: Action) => actions.has(action)
      return {
        left: is("left"),
        right: is("right"),
        up: is("up"),
        down: is("down"),
        jump: is("jump"),
        shoot: is("shoot"),
        dash: is("dash"),
        lock: is("lock"),
      }
    },
    stop() {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
      window.removeEventListener("blur", letGo)
    },
  }
}
