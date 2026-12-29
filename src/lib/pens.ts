// Sounds of pen and paper, made from noise. None of them has a pitch: the next thing to be heard is a Vietnamese tone.
// `pens(ctx, out)` works with a live and with an offline context, so the sounds can be measured too.

export interface Pen {
  hp: number
  mid: number
  lp: number
  grain: number
  body: number
  level: number
}

/** Three pens. The app writes with the pencil. hp and lp cut the noise, mid is where the nib is loudest, grain is how rough the paper feels. */
export const PENS: Record<'bleistift' | 'fineliner' | 'fueller', Pen> = {
  bleistift: { hp: 700, mid: 2700, lp: 6200, grain: 0.7, body: 0.16, level: 0.13 },
  fineliner: { hp: 1700, mid: 4600, lp: 10500, grain: 0.35, body: 0.08, level: 0.1 },
  fueller: { hp: 500, mid: 1900, lp: 4600, grain: 0.45, body: 0.2, level: 0.145 },
}
const FELT: Pen = { hp: 250, mid: 900, lp: 2300, grain: 0.12, body: 0.1, level: 0.125 }

const vary = (v: number, by = 0.08) => v * (1 + (Math.random() * 2 - 1) * by)

type PenName = keyof typeof PENS

export function pens(ctx: BaseAudioContext, out: AudioNode) {
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  const source = (t: number, dur: number) => {
    const s = ctx.createBufferSource()
    s.buffer = noise
    s.loop = true
    s.start(t, Math.random() * 1.8)
    s.stop(t + dur + 0.05)
    return s
  }
  const filter = (type: BiquadFilterType, frequency: number, Q = 0.7, gain = 0) => {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = Math.min(frequency, ctx.sampleRate / 2 - 100)
    f.Q.value = Q
    f.gain.value = gain
    return f
  }
  const gain = (value: number) => {
    const g = ctx.createGain()
    g.gain.value = value
    return g
  }
  const chain = (...nodes: AudioNode[]) => nodes.reduce((a, b) => (a.connect(b), b))

  /** A short knock: something light touches the desk. */
  function knock(t: number, { low, high, ms, level, Q = 0.7 }: { low: number; high: number; ms: number; level: number; Q?: number }) {
    const dur = ms / 1000
    const g = gain(0)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(level, t + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    chain(source(t, dur), filter('highpass', low, Q), filter('lowpass', high, Q), g, out)
  }

  /** One stroke of a pen. It gets louder and brighter where the hand is fast. */
  function stroke(at: number, ms: number, { pen = 'bleistift', level = 1, bend = 1 }: { pen?: PenName | Pen; level?: number; bend?: number } = {}) {
    const p = typeof pen === 'string' ? PENS[pen] : pen
    const t = ctx.currentTime + at / 1000
    const dur = Math.max(0.03, ms / 1000)
    const n = 32
    const loud = new Float32Array(n)
    const bright = new Float32Array(n)
    const mid = vary(p.mid * bend)
    const peak = vary(p.level * level, 0.12)
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1)
      const speed = Math.pow(Math.sin(Math.PI * Math.pow(x, 0.72)), 0.7)
      loud[i] = i === n - 1 ? 0 : peak * speed
      bright[i] = mid * (0.75 + 0.5 * speed)
    }
    const env = gain(0)
    env.gain.setValueCurveAtTime(loud, t, dur)
    const nib = filter('peaking', mid, 0.9, 9)
    nib.frequency.setValueCurveAtTime(bright, t, dur)
    // The fibres of the paper: slow noise that shakes the loudness.
    const rough = gain(1 - p.grain * 0.5)
    const shake = gain(p.grain * 5)
    chain(source(t, dur), filter('lowpass', 85, 0.5), shake)
    shake.connect(rough.gain)
    chain(source(t, dur), filter('highpass', p.hp), nib, filter('lowpass', p.lp), rough, env, out)
    // The hand and the desk underneath.
    knock(t, { low: 90, high: 420, ms: 28, level: p.body * level })
  }

  return {
    stroke,
    /** Two quick lines under the sentence. */
    double: (at: number, [a, b, gap]: [number, number, number], pen: PenName = 'bleistift') => {
      stroke(at, a, { pen, level: 1 })
      stroke(at + a + gap, b, { pen, level: 0.85, bend: 1.07 })
    },
    /** Writing: one small stroke per letter, never two alike. */
    write: (at: number, ms: number, letters: number, pen: PenName = 'bleistift') => {
      const each = ms / letters
      for (let i = 0; i < letters; i++) stroke(at + i * each + Math.random() * each * 0.2, each * vary(0.8, 0.2), { pen, level: vary(0.62, 0.3), bend: vary(0.92, 0.15) })
    },
    /** Colouring a box: to and fro. */
    scribble: (at: number, ms: number, turns = 6, pen: PenName = 'bleistift') => {
      const each = ms / turns
      for (let i = 0; i < turns; i++) stroke(at + i * each, each * 1.05, { pen, level: 0.7 + (i % 2) * 0.12, bend: i % 2 ? 1.12 : 0.92 })
    },
    marker: (at: number, ms: number, level = 1) => stroke(at, ms, { pen: FELT, level }),
    /** A slip of paper leaves the table. */
    lift: () => knock(ctx.currentTime, { low: 2200, high: 7000, ms: vary(80, 0.2), level: 0.1 }),
    /** A slip of paper lands on the line. */
    land: (at = 0) => {
      const t = ctx.currentTime + at / 1000
      knock(t, { low: 130, high: vary(620, 0.15), ms: 105, level: 0.85 })
      knock(t, { low: 1300, high: vary(3600, 0.15), ms: 32, level: 0.12 })
      knock(t + 0.018, { low: 2500, high: 6500, ms: 34, level: 0.03 })
    },
    /** A rubber stamp: the desk, the wood, the ink, and the moment it lets go of the paper. */
    stamp: (at = 0) => {
      const t = ctx.currentTime + at / 1000
      const drop = ctx.createOscillator()
      const g = gain(0)
      drop.frequency.setValueAtTime(92, t)
      drop.frequency.exponentialRampToValueAtTime(46, t + 0.1)
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.15, t + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17)
      chain(drop, g, out)
      drop.start(t)
      drop.stop(t + 0.2)
      knock(t, { low: 70, high: 420, ms: 190, level: 0.95 })
      knock(t, { low: 330, high: 950, ms: 105, level: 0.95, Q: 1.1 })
      knock(t + 0.004, { low: 1200, high: 3400, ms: 90, level: 0.16 })
      knock(t + 0.21, { low: 1800, high: 5200, ms: 45, level: 0.035 })
    },
  }
}
