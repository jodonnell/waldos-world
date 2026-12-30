import { nameOf } from "@/src/sim/lines"
import { clipOf, wavOf } from "./clip"
import { createMicrophone, type Microphone } from "./microphone"
import type { Asked } from "./scene"
import { LINES, type Line } from "./script"

/*
 * Here Jacob reads all that Waldo says, in one take: http://localhost:5173/record.html
 * Each line is cut out and kept as soon as the next one is there.
 */

const main = document.querySelector("main")!
const recorded = new Set<string>()
const changes = new Map<string, string>()
/** Those that are on their way to be kept. */
const waiting = new Set<Promise<void>>()
let problem = ""
let microphone: Microphone | null = null
/** What a key does now. */
let press: (key: string) => boolean = () => false
let playing: HTMLAudioElement | null = null

const add = <Tag extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  tag: Tag,
  text = "",
  className = "",
) => {
  const element = document.createElement(tag)
  element.textContent = text
  element.className = className
  parent.append(element)
  return element
}
const button = (
  parent: HTMLElement,
  text: string,
  act: () => void,
  className = "",
) => {
  const element = add(parent, "button", text, className)
  element.addEventListener("click", () => {
    // Otherwise the space bar would press it again.
    element.blur()
    act()
  })
}
const wordsOf = ({ text }: Line) => changes.get(nameOf(text)) ?? text

const post = async (query: string, body: Blob | string) => {
  const response = await fetch(`/voice?${query}`, { method: "POST", body })
  if (!response.ok) throw new Error(await response.text())
}

// ---- Where in the game it is said

/** It stays on the page, as it takes a moment to begin. */
const scene = document.createElement("iframe")
scene.src = "/scene.html"
scene.title = "Where he says it"
scene.hidden = true
main.before(scene)
let asked: Asked | null = null
const ask = () => {
  if (asked) scene.contentWindow?.postMessage(asked, location.origin)
}
window.addEventListener("message", ({ source, data }) => {
  if (source === scene.contentWindow && data === "ready") ask()
})
const showScene = (line: Line | null) => {
  scene.hidden = line === null
  asked = line && { text: line.text, words: wordsOf(line) }
  ask()
}

// ---- All of them

const listen = (line: Line) => {
  playing?.pause()
  playing = new Audio(`/assets/voice/${nameOf(line.text)}.mp3?${Date.now()}`)
  playing.play().catch((error) => {
    problem = String(error)
    showAll()
  })
  return playing
}
const listenAll = (lines: readonly Line[]) => {
  const [line, ...more] = lines
  if (line) listen(line).addEventListener("ended", () => listenAll(more))
}

const showAll = () => {
  showScene(null)
  press = () => false
  const left = LINES.filter(({ text }) => !recorded.has(nameOf(text)))
  const has = LINES.filter(({ text }) => recorded.has(nameOf(text)))
  main.className = ""
  main.replaceChildren()
  add(main, "h1", "Be Waldo")
  add(
    main,
    "p",
    left.length === 0
      ? `All ${LINES.length} lines are recorded.`
      : `${left.length} of ${LINES.length} lines to read. Say one, press space, say the next. You can stop whenever you want.`,
  )
  if (problem) add(main, "p", problem, "problem")
  if (left.length > 0) {
    const text = has.length === 0 ? "Start" : "Read the rest"
    button(main, text, () => void readAll(left), "main")
  }
  if (has.length > 0) {
    button(main, "Listen to all", () => listenAll(has))
    button(main, "Read all of it again", () => void readAll(LINES))
  }
  let scene = ""
  for (const line of LINES) {
    if (line.scene !== scene) {
      scene = line.scene
      add(main, "h2", scene)
    }
    const isThere = recorded.has(nameOf(line.text))
    const row = add(main, "div", "", isThere ? "row" : "row missing")
    add(row, "span", wordsOf(line))
    if (isThere) button(row, "Listen", () => void listen(line))
    button(row, isThere ? "Again" : "Read", () => void readAll([line]))
  }
}

// ---- One after the other

const readAll = async (lines: readonly Line[]) => {
  playing?.pause()
  problem = ""
  try {
    microphone ??= await createMicrophone()
  } catch {
    problem =
      "There's no microphone. Allow it for this page in the browser, and try again."
    return showAll()
  }
  scrollTo(0, 0)
  read(microphone, lines, 0)
}

const read = (heard: Microphone, lines: readonly Line[], at: number): void => {
  const line = lines[at]
  if (!line) return void stop()
  const { text, scene, about } = line
  const name = nameOf(text)
  main.className = "reading"
  showScene(line)
  main.replaceChildren()
  const top = add(main, "div", "", "top")
  add(top, "span", scene)
  add(top, "span", `${at + 1} of ${lines.length}`)
  add(main, "p", about)
  const note = add(main, "p", problem, "problem")
  problem = ""
  const words = add(main, "div", wordsOf(line), "line")
  const after = lines[at + 1]
  add(main, "div", after ? `then: ${wordsOf(after)}` : "the last one", "next")
  const level = add(add(main, "div", "", "meter"), "div")
  heard.onLoud = (loud) => {
    level.style.transform = `scaleX(${Math.min(1, loud * 5)})`
  }
  heard.begin()

  /** Keeps what was said, if there was anything. */
  const keep = (samples: Float32Array) => {
    const clip = clipOf(samples, heard.rate)
    if (!clip) {
      note.textContent = "I didn't hear anything. Say it again, or skip it."
      heard.begin()
      return false
    }
    const query = new URLSearchParams({
      name,
      from: clip.from.toFixed(3),
      to: clip.to.toFixed(3),
    })
    const kept = post(`${query}`, wavOf(samples, heard.rate))
      .then(() => void recorded.add(name))
      .catch((error) => {
        problem = `"${text}" wasn't kept: ${error}`
      })
      .finally(() => waiting.delete(kept))
    waiting.add(kept)
    return true
  }
  const next = () => {
    if (keep(heard.take())) read(heard, lines, at + 1)
  }
  const again = () => {
    note.textContent = "Okay, from the start of the line."
    heard.begin()
  }
  /** Lets him write other words, and then goes on to a line. */
  const write = (how: string, to: number) => {
    press = () => false
    keys.hidden = true
    const field = document.createElement("textarea")
    field.value = wordsOf(line)
    words.replaceChildren(field)
    note.textContent = how
    field.focus()
    field.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return
      event.preventDefault()
      event.stopPropagation()
      const changed = field.value.trim()
      if (changed && changed !== wordsOf(line)) {
        changes.set(name, changed)
        post(`name=${name}&words`, changed).catch((error) => {
          problem = `The new words weren't kept: ${error}`
        })
      }
      read(heard, lines, to)
    })
  }
  const change = () =>
    write("Write it the way you'd say it, press Enter, and then say it.", at)
  const improvised = () => {
    if (!keep(heard.take())) return
    write("Got it. Now write what you said, and press Enter.", at + 1)
  }
  const acts: readonly [string, string, () => void][] = [
    [" ", "Space: next", next],
    ["r", "R: start this line again", again],
    ["ArrowLeft", "←: back one", () => read(heard, lines, Math.max(0, at - 1))],
    ["s", "S: skip it", () => read(heard, lines, at + 1)],
    ["i", "I: I said something else", improvised],
    ["c", "C: change the words first", change],
    ["Escape", "Esc: stop", () => void stop()],
  ]
  const keys = add(main, "div", "", "keys")
  for (const [, label, act] of acts) button(keys, label, act)
  press = (key) => {
    const act = acts.find(([each]) => each === key)
    act?.[2]()
    return act !== undefined
  }
}

const stop = async () => {
  press = () => false
  microphone?.close()
  microphone = null
  main.className = ""
  main.replaceChildren()
  add(main, "h1", "One moment…")
  await Promise.all(waiting)
  showAll()
}

window.addEventListener("keydown", (event) => {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
  if (press(key === "ArrowRight" || key === "Enter" ? " " : key)) {
    event.preventDefault()
  }
})
window.addEventListener("beforeunload", (event) => {
  if (microphone || waiting.size > 0) event.preventDefault()
})

const kept = await (await fetch("/voice")).json()
for (const name of kept.recorded) recorded.add(name)
for (const [name, text] of Object.entries<string>(kept.changes)) {
  changes.set(name, text)
}
showAll()
