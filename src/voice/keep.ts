import { execFile } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs"
import type { IncomingMessage } from "node:http"
import { resolve } from "node:path"
import { promisify } from "node:util"
import type { Plugin } from "vite"
import { STEPS_PER_SECOND } from "../sim/pace"

const run = promisify(execFile)
/** What the game plays, and how long each is. */
const VOICE = "assets/voice"
const SPOKEN = "src/sim/spoken.json"
/** All that was heard, which is only on this computer, in case it has to be cut anew. */
const RAW = "recordings"
const CHANGES = `${RAW}/changes.json`

const read = async (request: IncomingMessage) => {
  const parts: Buffer[] = []
  for await (const part of request) parts.push(part as Buffer)
  return Buffer.concat(parts)
}
const jsonOf = (path: string): Record<string, unknown> =>
  existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {}
const add = (path: string, name: string, value: unknown) => {
  const all = Object.entries({ ...jsonOf(path), [name]: value })
  const sorted = Object.fromEntries(
    all.toSorted(([a], [b]) => (a < b ? -1 : 1)),
  )
  writeFileSync(path, `${JSON.stringify(sorted, null, 2)}\n`)
}

const keep = async (name: string, from: number, to: number, wav: Buffer) => {
  mkdirSync(RAW, { recursive: true })
  mkdirSync(VOICE, { recursive: true })
  const raw = `${RAW}/${name}.wav`
  writeFileSync(raw, wav)
  // Without the rumble of the room, and each as loud as the others.
  const sound = "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11"
  const cut = ["-ss", `${from}`, "-to", `${to}`, "-i", raw]
  const small = ["-ar", "44100", "-ac", "1", "-b:a", "80k"]
  const all = ["-v", "error", "-y", ...cut, "-af", sound, ...small]
  await run("ffmpeg", [...all, `${VOICE}/${name}.mp3`])
  add(SPOKEN, name, Math.ceil((to - from) * STEPS_PER_SECOND))
}

/** Keeps what is read on record.html, on the computer that the game is made on. */
export const keepVoice: Plugin = {
  name: "keep-voice",
  apply: "serve",
  // Otherwise each line that is kept would load the page anew, while the next one is read.
  hotUpdate({ file }) {
    const isKept = [VOICE, SPOKEN, RAW].some((path) =>
      file.startsWith(resolve(path)),
    )
    return isKept ? [] : undefined
  },
  configureServer(server) {
    server.middlewares.use("/voice", async (request, response) => {
      try {
        const query = new URL(request.url ?? "", "http://voice").searchParams
        const name = query.get("name") ?? ""
        if (request.method === "GET") {
          const files = existsSync(VOICE) ? readdirSync(VOICE) : []
          const recorded = files
            .filter((file) => file.endsWith(".mp3"))
            .map((file) => file.replace(".mp3", ""))
          response.setHeader("Content-Type", "application/json")
          response.end(JSON.stringify({ recorded, changes: jsonOf(CHANGES) }))
          return
        }
        if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`No line is "${name}"`)
        const body = await read(request)
        if (query.has("words")) {
          mkdirSync(RAW, { recursive: true })
          add(CHANGES, name, body.toString())
        } else {
          const [from, to] = [
            Number(query.get("from")),
            Number(query.get("to")),
          ]
          if (!(to > from)) throw new Error("There is nothing in it")
          await keep(name, from, to, body)
        }
        response.end()
      } catch (error) {
        response.statusCode = 500
        response.end(String(error))
      }
    })
  },
}
