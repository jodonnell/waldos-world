import { execFile } from "node:child_process"
import { promisify } from "node:util"

const run = promisify(execFile)

/** Without the rumble of the room, and with less of the hiss of the microphone. */
const CLEAN = "highpass=f=70,afftdn=nr=12:nf=-58:tn=1:gs=8"
/** How loud each line is, and the most that one is turned up for it. */
const LOUDNESS = -16
const MOST_GAIN = 20

/**
 * Makes a line for the game out of a take. All of it is turned up by the same, as the room is heard
 * between the words if they are evened out.
 */
export const polish = async (
  take: string,
  [from, to]: readonly [number, number],
  line: string,
): Promise<void> => {
  // It is cut last, as what comes before it tells what hiss there is.
  const cut = `${CLEAN},atrim=${from}:${to},asetpts=PTS-STARTPTS`
  const listen = ["-hide_banner", "-i", take, "-af", `${cut},ebur128`]
  const { stderr } = await run("ffmpeg", [...listen, "-f", "null", "-"])
  const heard = Number(/.*I:\s+(-?[\d.]+) LUFS/s.exec(stderr)?.[1])
  if (!Number.isFinite(heard)) throw new Error(`Can't tell how loud ${take} is`)
  const gain = Math.min(MOST_GAIN, LOUDNESS - heard)
  const sound = `${cut},volume=${gain}dB,alimiter=limit=0.84:level=false`
  const format = ["-ar", "44100", "-ac", "1", "-b:a", "128k"]
  const all = ["-v", "error", "-y", "-i", take, "-af", sound, ...format]
  await run("ffmpeg", [...all, line])
}
