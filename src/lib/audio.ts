import type { Voice } from '../content/types'
import { heardIn } from './heard'
import { loadRecordings, recordingOf } from './recordings'
import { busy } from './sounds'
import { decode, emit, halt, sounding } from './speaker'
import { current } from './store'
import { stretch } from './stretch'
import { normalize } from './vi'

const files = new Map<string, Promise<ArrayBuffer>>()
/** Decoded, a recording is a hundred times as large. Only the last few stay that way. */
const decoded = new Map<string, Promise<AudioBuffer>>()
const KEPT = 12
let turn = 0

loadRecordings()

function load(file: string): Promise<ArrayBuffer> {
  let data = files.get(file)
  if (!data) {
    data = fetch(`${import.meta.env.BASE_URL}audio/${file}`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`audio ${r.status}`))))
    data.catch(() => files.delete(file))
    files.set(file, data)
  }
  return data
}

function open(file: string): Promise<AudioBuffer> {
  // Decoding takes the data away, so it gets a copy.
  const sound = decoded.get(file) ?? load(file).then((d) => decode(d.slice(0)))
  decoded.delete(file)
  decoded.set(file, sound)
  sound.catch(() => decoded.delete(file))
  if (decoded.size > KEPT) decoded.delete(decoded.keys().next().value!)
  return sound
}

export const preload = (text: string, voice: Voice) =>
  void recordingOf(text, voice)
    .then((file) => (file ? load(file) : undefined))
    .catch(() => {})

export function stop() {
  turn++
  halt()
}

export const speaking = sounding

export const SLOW = 0.65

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

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Resolves when the recording is over or was stopped. */
export async function play(text: string, voice: Voice, slow = false): Promise<void> {
  stop()
  const mine = turn
  try {
    const file = await recordingOf(text, voice)
    if (!file || mine !== turn) return
    const sound = await open(file)
    const samples = sound.getChannelData(0)
    const rate = slow ? SLOW : current().settings.speed
    const spoken = stretch(samples, rate, sound.sampleRate)
    const watching = listeners.get(normalize(text))
    const span = watching && heardIn(samples, sound.sampleRate)
    // The pen first, then the voice. One tick, so that a page that was just opened has started to draw.
    await sleep(0)
    while (busy() && mine === turn) await sleep(busy())
    if (mine !== turn) return
    const heard = await emit(spoken, sound.sampleRate, () => mine === turn)
    if (!heard) return
    if (span) watching?.forEach((f) => f((span.from / rate) * 1000, ((span.to - span.from) / rate) * 1000))
    await heard.over
  } catch {
    // Without a connection, a recording that was never heard is missing.
  }
}

/** What the learner said, as it was said. */
export async function playTake(take: Blob): Promise<void> {
  stop()
  const mine = turn
  const sound = await decode(await take.arrayBuffer())
  const heard = await emit(sound.getChannelData(0), sound.sampleRate, () => mine === turn)
  await heard?.over
}
