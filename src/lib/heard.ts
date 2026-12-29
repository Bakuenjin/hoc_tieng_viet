/** Where in a recording the word is really heard, in seconds. */
export interface Span {
  from: number
  to: number
}

/** Silence at both ends does not count. Measured in steps of 10 ms. */
export function heardIn(samples: Float32Array, rate: number): Span | null {
  const step = Math.round(rate / 100)
  const loud: number[] = []
  for (let i = 0; i + step <= samples.length; i += step) {
    let sum = 0
    for (let j = i; j < i + step; j++) sum += samples[j] * samples[j]
    loud.push(Math.sqrt(sum / step))
  }
  const top = Math.max(0, ...loud)
  if (!top) return null
  const first = loud.findIndex((v) => v > top * 0.18)
  let last = loud.length - 1
  while (loud[last] <= top * 0.12) last--
  return { from: first / 100, to: (last + 1) / 100 }
}
