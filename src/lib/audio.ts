import files from '../content/audio.json'
import type { Voice } from '../content/types'
import { audioKey } from './audio-key'
import { heardIn, type Span } from './heard'
import { busy } from './sounds'
import { current } from './store'
import { normalize } from './vi'

const manifest = files as Record<string, string>
const cache = new Map<string, Promise<string>>()
let player: HTMLAudioElement | null = null
let finish: (() => void) | null = null
let turn = 0

export const hasAudio = (text: string, voice: Voice) => audioKey(text, voice) in manifest

// Blobs instead of plain URLs: Safari asks for byte ranges, which cached files cannot answer.
function load(text: string, voice: Voice): Promise<string> | null {
  const file = manifest[audioKey(text, voice)]
  if (!file) return null
  let url = cache.get(file)
  if (!url) {
    url = fetch(`${import.meta.env.BASE_URL}audio/${file}`)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`audio ${r.status}`))))
      .then((b) => URL.createObjectURL(b))
    url.catch(() => cache.delete(file))
    cache.set(file, url)
  }
  return url
}

export const preload = (text: string, voice: Voice) => void load(text, voice)?.catch(() => {})

export function stop() {
  turn++
  player?.pause()
  finish?.()
  finish = null
}

export const SLOW = 0.65

const spans = new Map<string, Promise<Span | null>>()
const listeners = new Map<string, Set<(from: number, ms: number) => void>>()

/** Tells when this word is about to be heard: in how many ms, and for how long. */
export function onVoice(text: string, f: (from: number, ms: number) => void): () => void {
  const key = normalize(text)
  const all = listeners.get(key) ?? new Set()
  listeners.set(key, all.add(f))
  return () => {
    all.delete(f)
    if (!all.size) listeners.delete(key)
  }
}

function spanOf(url: string): Promise<Span | null> {
  let span = spans.get(url)
  if (!span) {
    span = fetch(url)
      .then((r) => r.arrayBuffer())
      .then((b) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b))
      .then((b) => heardIn(b.getChannelData(0), b.sampleRate))
      .catch(() => null)
    spans.set(url, span)
  }
  return span
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Resolves when the recording is over or was stopped. */
export async function play(text: string, voice: Voice, slow = false): Promise<void> {
  stop()
  const mine = turn
  try {
    const url = await load(text, voice)
    if (!url || mine !== turn) return
    const watching = listeners.get(normalize(text))
    const span = watching ? await spanOf(url) : null
    // The pen first, then the voice. One tick, so that a page that was just opened has started to draw.
    await sleep(0)
    while (busy() && mine === turn) await sleep(busy())
    if (mine !== turn) return
    player ??= new Audio()
    player.src = url
    player.preservesPitch = true
    player.playbackRate = slow ? SLOW : current().settings.speed
    const done = new Promise<void>((resolve) => {
      finish = resolve
      player!.onended = () => resolve()
      player!.onerror = () => resolve()
    })
    await player.play()
    if (span && mine === turn) {
      const rate = player.playbackRate
      const wait = Math.max(0, span.from - player.currentTime) / rate
      watching?.forEach((f) => f(wait * 1000, ((span.to - span.from) / rate) * 1000))
    }
    await done
  } catch {
    // Autoplay can be blocked before the first tap. The button still works.
  }
}
