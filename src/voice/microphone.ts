/** Hands on all that it hears. It runs apart from the page, so that nothing is lost. */
const LISTENER = `registerProcessor("listener", class extends AudioWorkletProcessor {
  process([[heard]]) {
    if (heard) this.port.postMessage(heard.slice())
    return true
  }
})`

export type Microphone = Awaited<ReturnType<typeof createMicrophone>>

/** Is on all the time, and gives what was heard since a line began. */
export const createMicrophone = async () => {
  const stream = await navigator.mediaDevices.getUserMedia({
    // Those are for calls, and cut off how words begin and end.
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  })
  const context = new AudioContext()
  const url = URL.createObjectURL(
    new Blob([LISTENER], { type: "text/javascript" }),
  )
  await context.audioWorklet.addModule(url)
  URL.revokeObjectURL(url)
  await context.resume()
  const listener = new AudioWorkletNode(context, "listener", {
    numberOfOutputs: 0,
    channelCount: 1,
    channelCountMode: "explicit",
  })
  context.createMediaStreamSource(stream).connect(listener)

  let parts: Float32Array[] = []
  let shown = 0
  const self = {
    rate: context.sampleRate,
    onLoud: (_loud: number) => {},
    begin() {
      parts = []
    },
    take() {
      const long = parts.reduce((sum, { length }) => sum + length, 0)
      const all = new Float32Array(long)
      let at = 0
      for (const part of parts) {
        all.set(part, at)
        at += part.length
      }
      return all
    },
    close() {
      for (const track of stream.getTracks()) track.stop()
      void context.close()
    },
  }
  listener.port.addEventListener("message", ({ data }) => {
    parts.push(data)
    const loud = Math.max(...data.map(Math.abs))
    shown = Math.max(loud, shown * 0.97)
    self.onLoud(shown)
  })
  listener.port.start()
  return self
}
