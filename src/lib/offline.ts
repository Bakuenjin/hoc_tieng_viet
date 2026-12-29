// Fetches the recordings of a chapter before they are needed, so that it also works on a train. The service worker keeps them.
import files from '../content/audio.json'
import { audioOf } from '../content/index'
import type { Chapter } from '../content/types'
import { audioKey } from './audio-key'

const manifest = files as Record<string, string>
const done = new Set<string>()

/** Quietly and one after the other. Whoever saves data is left alone. */
export async function keepChapter(c: Chapter) {
  const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  if (done.has(c.id) || saving || !navigator.onLine || !('serviceWorker' in navigator)) return
  done.add(c.id)
  const names = [...new Set(audioOf(c).map((a) => manifest[audioKey(a.text, a.voice)]).filter(Boolean))]
  try {
    const kept = await caches.open('recordings')
    const have = new Set((await kept.keys()).map((r) => new URL(r.url).pathname.split('/').at(-1)))
    for (const name of names) if (!have.has(name.split('?')[0])) await kept.add(`${import.meta.env.BASE_URL}audio/${name}`)
  } catch {
    // Offline in between, or no room. It goes on next time.
    done.delete(c.id)
  }
}
