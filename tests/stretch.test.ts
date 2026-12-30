import assert from 'node:assert/strict'
import { test } from 'node:test'
import { stretch } from '../src/lib/stretch'

const RATE = 48000

/** A voice-like sound whose pitch moves from one height to another, like a tone does. */
function glide(from: number, to: number, seconds: number): Float32Array {
  const out = new Float32Array(RATE * seconds)
  let phase = 0
  for (let i = 0; i < out.length; i++) {
    phase += (2 * Math.PI * (from + ((to - from) * i) / out.length)) / RATE
    out[i] = 0.4 * Math.sin(phase) + 0.2 * Math.sin(2 * phase) + 0.1 * Math.sin(3 * phase)
  }
  return out
}

/** Swings per second around a place, from 0 at the start to 1 at the end. */
function pitch(x: Float32Array, place: number): number {
  const n = 2400
  const at = Math.min(x.length - 2 * n, Math.max(0, Math.round(place * x.length) - n))
  const alike: number[] = []
  for (let lag = RATE / 400; lag < RATE / 70; lag++) {
    let sum = 0
    for (let i = 0; i < n; i++) sum += x[at + i] * x[at + i + lag]
    alike.push(sum)
  }
  // Two swings look as alike as one. The first that fits is meant.
  const most = Math.max(...alike)
  let best = alike.findIndex((v) => v > most * 0.95)
  while (alike[best + 1] > alike[best]) best++
  best += RATE / 400
  return RATE / best
}

for (const [name, from, to] of [['a level voice', 210, 210], ['a rising tone', 180, 290], ['a falling, deep voice', 130, 90]] as const)
  test(`${name} keeps its pitch at every speed`, () => {
    const x = glide(from, to, 1.2)
    for (const rate of [0.65, 0.75, 0.85]) {
      const y = stretch(x, rate, RATE)
      assert.ok(Math.abs(y.length / x.length - 1 / rate) < 0.001, 'as long as asked for')
      for (const place of [0.2, 0.5, 0.8]) {
        const [a, b] = [pitch(x, place), pitch(y, place)]
        assert.ok(Math.abs(a - b) / a < 0.04, `${rate} at ${place}: ${a.toFixed()} became ${b.toFixed()}`)
      }
      const loud = (s: Float32Array) => Math.sqrt(s.subarray(2000, -4000).reduce((n, v) => n + v * v, 0) / (s.length - 6000))
      assert.ok(Math.abs(loud(y) / loud(x) - 1) < 0.05, `${rate}: as loud as before, ${loud(x).toFixed(3)} and ${loud(y).toFixed(3)}`)
    }
  })

test('at full speed nothing is touched, and what is very short stays whole', () => {
  const x = glide(200, 200, 0.5)
  assert.equal(stretch(x, 1, RATE), x)
  const tiny = new Float32Array(500).fill(0.1)
  assert.equal(stretch(tiny, 0.65, RATE), tiny)
})
