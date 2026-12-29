import files from '../content/audio.json'
import type { Voice } from '../content/types'
import { audioKey } from './audio-key'
import { current } from './store'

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

/** Resolves when the recording is over or was stopped. */
export async function play(text: string, voice: Voice, slow = false): Promise<void> {
  stop()
  const mine = turn
  try {
    const url = await load(text, voice)
    if (!url || mine !== turn) return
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
    await done
  } catch {
    // Autoplay can be blocked before the first tap. The button still works.
  }
}
