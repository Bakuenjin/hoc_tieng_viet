// Speaks slower without speaking lower. Played at another speed, a voice would change its pitch, and here the pitch carries the meaning.

/** Cuts the sound into short pieces and lays them further apart, or closer together, always where the waves fit best. */
export function stretch(from: Float32Array, rate: number, sampleRate: number): Float32Array {
  if (Math.abs(rate - 1) < 0.01) return from
  const half = Math.round(sampleRate * 0.015)
  // A deep voice swings about 80 times a second. The search has to find a whole swing.
  const reach = Math.round(sampleRate * 0.008)
  const to = new Float32Array(Math.ceil(from.length / rate))
  const last = from.length - 2 * half
  if (last <= 0) return from

  /** How well the sound at `a` goes on like the sound at `b`. */
  const fit = (a: number, b: number, step: number) => {
    let both = 0
    let own = 1e-9
    for (let i = 0; i < half; i += step) {
      both += from[a + i] * from[b + i]
      own += from[a + i] * from[a + i]
    }
    return both / Math.sqrt(own)
  }
  const search = (low: number, high: number, b: number, step: number) => {
    let best = low
    let most = -Infinity
    for (let a = Math.max(0, low); a <= Math.min(last, high); a += step) {
      const n = fit(a, b, step)
      if (n > most) [best, most] = [a, n]
    }
    return best
  }

  let piece = 0
  for (let at = 0; at < to.length; at += half) {
    if (at) {
      const ideal = Math.min(last, Math.round(at * rate))
      const next = Math.min(last, piece + half)
      const near = search(ideal - reach, ideal + reach, next, 4)
      piece = search(near - 3, near + 3, next, 1)
    }
    // Every piece fades in while the one before fades out.
    for (let i = 0; i < 2 * half && at + i < to.length; i++) {
      const loud = !at && i < half ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * i) / half)
      to[at + i] += from[piece + i] * loud
    }
  }
  return to
}
