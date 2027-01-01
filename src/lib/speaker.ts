// The one way out for everything that is heard: pens, voices, and what the learner recorded.
// An audio element would be simpler, but an iPhone shows every one of more than a second as music that is playing.

let ctx: AudioContext | null = null
let hush: HTMLAudioElement | null = null
let playing: { source: AudioBufferSourceNode; volume: GainNode; over: () => void } | null = null

/** Phones let it start only when something was tapped, and put it to sleep whenever the app was in the background. */
export function speaker(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  ctx ??= new AudioContext()
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  return ctx
}

/** Half a second of nothing. */
function silence(): string {
  const rate = 8000
  const n = rate / 2
  const v = new DataView(new ArrayBuffer(44 + n))
  const word = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  word(0, 'RIFF')
  v.setUint32(4, 36 + n, true)
  word(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, rate, true)
  v.setUint32(28, rate, true)
  v.setUint16(32, 1, true)
  v.setUint16(34, 8, true)
  word(36, 'data')
  v.setUint32(40, n, true)
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128)
  return URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' }))
}

/** With the ring switch off, an iPhone mutes this kind of sound, but not an audio element. So a silent one runs along with every voice. It is too short to be shown as music. */
function aloud(): HTMLAudioElement | null {
  if (!('audioSession' in navigator)) return null
  if (!hush) {
    hush = new Audio(silence())
    hush.loop = true
  }
  return hush
}

if (globalThis.document) {
  const wake = () => {
    speaker()
    const first = !hush
    // Touched once by a tap, it may play whenever a voice does.
    const h = aloud()
    if (first) h?.load()
  }
  addEventListener('click', wake, true)
  addEventListener('keydown', wake, true)
  // Left in the middle of a sentence, it goes on when the app comes back.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && ctx) speaker()
  })
}

export function halt() {
  if (!playing) return
  const { source, volume, over } = playing
  playing = null
  // Cut off in the middle of a swing, it would click.
  const now = ctx!.currentTime
  volume.gain.setValueAtTime(1, now)
  volume.gain.linearRampToValueAtTime(0, now + 0.01)
  source.stop(now + 0.012)
  hush?.pause()
  over()
}

export const sounding = () => playing !== null

export const decode = async (data: ArrayBuffer): Promise<AudioBuffer> => speaker()!.decodeAudioData(data)

/** Starts at once. `over` resolves when it was heard to the end or was halted. Null when the browser wants a tap first. */
export async function emit(samples: Float32Array, sampleRate: number, still: () => boolean): Promise<{ over: Promise<void> } | null> {
  const out = speaker()
  if (!out) return null
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  await Promise.race([aloud()?.play().catch(() => {}), sleep(200)])
  // A phone that was asleep needs a moment. Whoever has moved on by then is not waiting any more.
  for (let i = 0; i < 80 && out.state !== 'running' && still(); i++) await sleep(30)
  if (out.state !== 'running' || !still()) {
    if (!playing) hush?.pause()
    return null
  }
  const buffer = out.createBuffer(1, samples.length, sampleRate)
  buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0)
  const source = out.createBufferSource()
  const volume = out.createGain()
  source.buffer = buffer
  source.connect(volume).connect(out.destination)
  const over = new Promise<void>((resolve) => {
    playing = { source, volume, over: resolve }
    source.onended = () => {
      if (playing?.source !== source) return
      playing = null
      hush?.pause()
      resolve()
    }
  })
  source.start()
  return { over }
}
