// What pen and paper sound like while the app is used. The voice waits until they are done.
import { pens } from './pens'
import { current } from './store'

let ctx: AudioContext | null = null
let made: ReturnType<typeof pens> | null = null
let until = 0

/** How long the pen is still busy, in ms. */
export const busy = () => Math.max(0, until - performance.now())

/** Nothing moves for whoever asked their device for less motion. */
export const moves = () => !matchMedia('(prefers-reduced-motion: reduce)').matches

/** Keeps the voice waiting, and hands over the pens unless they were switched off. */
function pen(ms: number): ReturnType<typeof pens> | null {
  if (moves()) until = Math.max(until, performance.now() + ms)
  if (!current().settings.sounds || typeof AudioContext === 'undefined') return null
  if (!ctx) {
    ctx = new AudioContext()
    made = pens(ctx, ctx.destination)
  }
  // Phones put it to sleep whenever the app was in the background.
  if (ctx.state !== 'running') void ctx.resume()
  return made
}

/** Two lines under a right sentence. The same numbers are in styles.css. */
export const LINES = { first: 130, gap: 35, second: 120 }
const DOUBLE = LINES.first + LINES.gap + LINES.second

export const sound = {
  right: (at = 0) => pen(at + DOUBLE + 60)?.double(at, [LINES.first, LINES.second, LINES.gap]),
  wrong: (at = 0, ms = 130) => pen(at + ms + 60)?.stroke(at, ms, { level: 1.15, bend: 0.85 }),
  /** Any other stroke: a hook, a ring, a tick. */
  stroke: (at: number, ms: number, level = 0.8) => pen(at + ms + 40)?.stroke(at, ms, { level, bend: 0.95 }),
  write: (at: number, ms: number, letters: number) => pen(at + ms + 60)?.write(at, ms, letters),
  colour: (at = 0, ms = 255, turns = 6) => pen(at + ms + 40)?.scribble(at, ms, turns),
  marker: (at: number, ms: number) => pen(at + ms)?.marker(at, ms),
  lift: () => pen(0)?.lift(),
  land: (at: number) => pen(0)?.land(at),
  stamp: (at: number) => pen(at + 250)?.stamp(at),
}
