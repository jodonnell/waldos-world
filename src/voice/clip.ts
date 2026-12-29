/** It is listened to in pieces this long. */
const PIECE_SECONDS = 0.01
/** A key that is pressed is shorter than this, and anything that is said longer. */
const LEAST_SECONDS = 0.06
/** So quiet, nobody has said anything. */
const LEAST_LOUD = 0.006
/** How much louder than the room it is, and how much of the loudest. */
const OVER_ROOM = 3
const OF_LOUDEST = 0.05
/** What is left around it, as words begin and end quietly. */
const BEFORE_SECONDS = 0.09
const AFTER_SECONDS = 0.22

export type Clip = Readonly<{ from: number; to: number }>

/** From when to when something is said, in seconds, or nothing if it is only quiet. */
export const clipOf = (samples: Float32Array, rate: number): Clip | null => {
  const size = Math.round(rate * PIECE_SECONDS)
  const loud = Array.from(
    { length: Math.floor(samples.length / size) },
    (_, index) => {
      const piece = samples.subarray(index * size, (index + 1) * size)
      return Math.sqrt(piece.reduce((sum, each) => sum + each * each, 0) / size)
    },
  )
  if (loud.length === 0) return null
  const sorted = loud.toSorted((a, b) => a - b)
  const room = sorted[Math.floor(sorted.length * 0.1)]
  const loudest = sorted[Math.floor(sorted.length * 0.98)]
  const enough = Math.max(
    LEAST_LOUD,
    // Whoever talks all the time leaves no quiet to compare it with.
    Math.min(room * OVER_ROOM, loudest * 0.3),
    loudest * OF_LOUDEST,
  )
  const least = Math.round(LEAST_SECONDS / PIECE_SECONDS)
  let first = -1
  let last = -1
  let run = 0
  for (let i = 0; i <= loud.length; i += 1) {
    if (i < loud.length && loud[i] >= enough) {
      run += 1
      continue
    }
    if (run >= least) {
      if (first < 0) first = i - run
      last = i
    }
    run = 0
  }
  if (first < 0) return null
  return {
    from: Math.max(0, first * PIECE_SECONDS - BEFORE_SECONDS),
    to: Math.min(samples.length / rate, last * PIECE_SECONDS + AFTER_SECONDS),
  }
}

/** As a file, in one channel with 16 bits for each. */
export const wavOf = (samples: Float32Array, rate: number): Blob => {
  const head = new DataView(new ArrayBuffer(44))
  const write = (at: number, text: string) =>
    [...text].forEach((letter, i) =>
      head.setUint8(at + i, letter.charCodeAt(0)),
    )
  const size = samples.length * 2
  write(0, "RIFF")
  head.setUint32(4, 36 + size, true)
  write(8, "WAVEfmt ")
  head.setUint32(16, 16, true)
  head.setUint16(20, 1, true)
  head.setUint16(22, 1, true)
  head.setUint32(24, rate, true)
  head.setUint32(28, rate * 2, true)
  head.setUint16(32, 2, true)
  head.setUint16(34, 16, true)
  write(36, "data")
  head.setUint32(40, size, true)
  const data = Int16Array.from(
    samples,
    (each) => Math.max(-1, Math.min(1, each)) * 32767,
  )
  return new Blob([head, data], { type: "audio/wav" })
}
