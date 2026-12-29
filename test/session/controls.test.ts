// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from "vitest"
import { createControls, type Controls } from "@/src/session/controls"

let buttons: Set<number>
let axes: number[]
let controls: Controls
beforeEach(() => {
  buttons = new Set()
  axes = [0, 0]
  const pad = () => ({
    connected: true,
    axes,
    buttons: Array.from({ length: 17 }, (_, index) => ({
      pressed: buttons.has(index),
    })),
  })
  controls = createControls(() => [null, pad()])
})
afterEach(() => controls.stop())

const key = (type: "keydown" | "keyup", code: string) =>
  window.dispatchEvent(new KeyboardEvent(type, { code }))

it("reads the keys of Cuphead", () => {
  for (const code of ["ArrowRight", "KeyZ", "KeyX"]) key("keydown", code)
  expect(controls.read()).toMatchObject({
    right: true,
    left: false,
    jump: true,
    shoot: true,
    dash: false,
  })
  key("keyup", "KeyX")
  controls.read()
  expect(controls.read().shoot).toBe(false)
})

it("shoots with F and the left mouse button, and aims with the right", () => {
  const mouse = (type: "mousedown" | "mouseup", button: number) =>
    window.dispatchEvent(new MouseEvent(type, { button }))
  key("keydown", "KeyF")
  expect(controls.read().shoot).toBe(true)
  key("keyup", "KeyF")
  expect(controls.read().shoot).toBe(false)

  mouse("mousedown", 0)
  mouse("mousedown", 2)
  controls.read()
  expect(controls.read()).toMatchObject({ shoot: true, lock: true })
  mouse("mouseup", 0)
  expect(controls.read()).toMatchObject({ shoot: false, lock: true })
})

it("reads the gamepad: its buttons, its stick and its D-pad", () => {
  buttons = new Set([0, 3, 5, 14])
  axes = [0.1, -0.9]
  expect(controls.read()).toMatchObject({
    jump: true,
    dash: true,
    lock: true,
    left: true,
    right: false,
    up: true,
    shoot: false,
  })
})

it("swaps the look once for each press, of Tab or of View", () => {
  expect(controls.swapped()).toBe(false)
  key("keydown", "Tab")
  expect(controls.swapped()).toBe(true)
  expect(controls.swapped()).toBe(false)
  buttons = new Set([8])
  expect(controls.swapped()).toBe(true)
  expect(controls.swapped()).toBe(false)
})

it("doesn't miss a tap that is over before the next step", () => {
  key("keydown", "KeyZ")
  key("keyup", "KeyZ")
  expect(controls.read().jump).toBe(true)
  expect(controls.read().jump).toBe(false)
})

it("lets go of everything when the window loses the keyboard", () => {
  key("keydown", "ArrowRight")
  controls.read()
  window.dispatchEvent(new Event("blur"))
  expect(controls.read().right).toBe(false)
})
