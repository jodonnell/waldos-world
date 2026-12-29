import { nameOf } from "@/src/sim/lines"
import type { Talk } from "@/src/sim/talk"

const FILES = import.meta.glob<string>("@/assets/voice/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
})
const LOUD = 1.1
const FADE_SECONDS = 0.05

/** Says Waldo's lines out loud, as far as they are recorded: see record.html. */
export const createVoice = (context: AudioContext, out: AudioNode) => {
  /** They are read as they are, and only made into sound when they are said. */
  const recordings = new Map<string, Promise<ArrayBuffer>>()
  for (const [path, url] of Object.entries(FILES)) {
    const name = path.split("/").at(-1)!.replace(".mp3", "")
    const read = fetch(url).then((response) => response.arrayBuffer())
    // Without it there is no sound, which is no reason to stop.
    read.catch(() => {})
    recordings.set(name, read)
  }
  let last: Talk["said"] = null
  let hush = () => {}

  const start = async (recording: Promise<ArrayBuffer>) => {
    let isOver = false
    const gain = context.createGain()
    gain.gain.value = LOUD
    gain.connect(out)
    const source = context.createBufferSource()
    source.connect(gain)
    hush = () => {
      isOver = true
      gain.gain.setTargetAtTime(0, context.currentTime, FADE_SECONDS / 3)
      if (source.buffer) source.stop(context.currentTime + FADE_SECONDS)
    }
    const bytes = await recording
    const sound = await context.decodeAudioData(bytes.slice(0))
    if (isOver) return
    source.buffer = sound
    source.start()
  }

  return {
    /** Is told in each step what he says, and gives whether it is recorded. */
    say(said: Talk["said"]): boolean {
      const recording = said ? recordings.get(nameOf(said.text)) : undefined
      if (said?.text !== last?.text || said?.since !== last?.since) {
        hush()
        hush = () => {}
        if (recording) start(recording).catch(() => {})
      }
      last = said
      return recording !== undefined
    },
  }
}
