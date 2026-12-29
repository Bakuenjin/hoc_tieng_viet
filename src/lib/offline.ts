// Fetches the recordings of a chapter before they are needed, so that it also works on a train. The service worker keeps them.
import { audioOf } from '../content/index'
import type { Chapter } from '../content/types'
import { recordingOf } from './recordings'

const done = new Set<string>()

/** Quietly and one after the other. Whoever saves data is left alone. */
export async function keepChapter(c: Chapter) {
  const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  if (done.has(c.id) || saving || !navigator.onLine || !('serviceWorker' in navigator)) return
  done.add(c.id)
  try {
    const names = [...new Set(await Promise.all(audioOf(c).map((a) => recordingOf(a.text, a.voice))))].filter((n) => n !== undefined)
    const kept = await caches.open('recordings')
    // With the end of the address, or a recording that was made again would never arrive.
    const have = new Set((await kept.keys()).map((r) => r.url.split('/').at(-1)))
    for (const name of names) if (!have.has(name)) await kept.add(`${import.meta.env.BASE_URL}audio/${name}`)
  } catch {
    // Offline in between, or no room. It goes on next time.
    done.delete(c.id)
  }
}
