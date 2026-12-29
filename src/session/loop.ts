import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { createFixedStepClock } from "./fixedStep"

type LoopOptions = Readonly<{
  /** Called as it starts, and each time it goes on after a pause. */
  onRun?: () => void
  /** Called in every frame, before the steps that are due. */
  onFrame?: () => void
  step: () => void
  /** How many times as fast as usual it goes now. If it is missing, once. */
  speed?: () => number
  /** The time in milliseconds. If it is passed, frames are due at it too. */
  now?: () => number
  /** Calls back before the next drawing. Returns a function that cancels it. */
  scheduleFrame?: (callback: () => void) => () => void
}>

/** Runs the game's fixed steps while the page is seen. */
export type Loop = Readonly<{
  start: () => void
  stop: () => void
  /** Runs the steps that are due. A view may draw before the loop's own frame. */
  advance: () => void
  /** How much of a step has gone by since the last one, from 0 to 1. */
  alpha: () => number
}>

const nextAnimationFrame = (callback: () => void) => {
  const id = requestAnimationFrame(callback)
  return () => cancelAnimationFrame(id)
}

/** A frame that was due longer ago than this isn't the one being drawn. */
const LONG_AGO_MS = 100

/**
 * When the frame that is being drawn was due, which is as even as the screen is.
 * The time at which it is drawn is a little later, and never by as much: gone by
 * that, whatever moves would tremble. It is the time itself if no frame is being
 * drawn.
 */
const frameTime = (): number => {
  const time = performance.now()
  const due = document.timeline?.currentTime
  if (typeof due !== "number") return time
  return due <= time && time - due < LONG_AGO_MS ? due : time
}

const STEP_MS = 1000 / STEPS_PER_SECOND

export const createLoop = ({
  onRun,
  onFrame,
  step,
  speed,
  now: ownNow,
  scheduleFrame = nextAnimationFrame,
}: LoopOptions): Loop => {
  const now = ownNow ?? (() => performance.now())
  const frameNow = ownNow ?? frameTime
  /** Up to when it has run: it may have started after the frame was due. */
  let reached = 0
  /** It cancels the next frame. While the loop isn't running, it is missing. */
  let cancelNext: (() => void) | null = null
  /** How far drawing had got when the loop last stopped running. */
  let stoppedAlpha = 0

  const runStep = () => {
    // A step may have stopped it while it was catching up.
    if (cancelNext) step()
  }
  const clock = createFixedStepClock(STEP_MS, runStep, speed)

  const advance = () => {
    if (!cancelNext) return
    onFrame?.()
    reached = Math.max(reached, frameNow())
    clock.advance(reached)
  }
  const runFrame = () => {
    const thisOne = cancelNext
    try {
      advance()
    } finally {
      // Not if it was stopped, even if it was started again: that has its own.
      if (cancelNext && cancelNext === thisOne) {
        cancelNext = scheduleFrame(runFrame)
      }
    }
  }
  const run = () => {
    if (cancelNext) return
    onRun?.()
    reached = now()
    clock.reset(reached, stoppedAlpha)
    cancelNext = scheduleFrame(runFrame)
  }
  const pause = () => {
    if (!cancelNext) return
    stoppedAlpha = clock.alpha(now())
    cancelNext()
    cancelNext = null
  }
  const runIfSeen = () =>
    document.visibilityState === "hidden" ? pause() : run()

  return {
    start() {
      document.addEventListener("visibilitychange", runIfSeen)
      runIfSeen()
    },
    stop() {
      document.removeEventListener("visibilitychange", runIfSeen)
      pause()
    },
    advance,
    alpha: () => (cancelNext ? clock.alpha(frameNow()) : stoppedAlpha),
  }
}
