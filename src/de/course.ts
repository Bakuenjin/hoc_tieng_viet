// Turns the course into German, in place. It happens once, before anything of it is shown.
// A chapter without a German file stays in English, apart from what can be seen of it from outside.
import type { Chapter } from '../content/types'
import { chapter1 } from './chapter1'
import { chapter2 } from './chapter2'
import { TITLES, TONE_WORDS } from './later'
import { SHARED } from './shared'

export interface German {
  /** What a Vietnamese sentence means. By the sentence itself, because "How are you?" is "Wie geht es dir?" or "Wie geht es euch?". */
  said: Record<string, string>
  /** Everything else, by its English original: words, situations, reasons, titles. */
  texts: Record<string, string>
}

export const GERMAN: Record<string, German> = { c1: chapter1, c2: chapter2 }

/** Fields the learner reads. The others are Vietnamese, or not shown. */
const READ = new Set(['title', 'goals', 'ask', 'why', 'task', 'question', 'options', 'scene', 'lead', 'label', 'remember', 'notes', 'body', 'intro', 'note', 'who', 'alsoMeans'])

/** Between two sentences. */
const SENTENCES = /(?<=[^.][.?!](?:\*\*)?) (?=\S)/

/** Returns the texts that have no German yet, and the German ones that nothing asked for. */
export function translate(chapters: Chapter[]): { missing: string[]; unused: string[] } {
  const missing = new Set<string>()
  const unused: string[] = []
  const done = new WeakSet<object>()
  const later = new Set<string>()
  for (const c of chapters) {
    const book = GERMAN[c.id]
    if (!book) {
      const word = (key: string, en: string, from: Record<string, string>) => {
        if (!from[key]) missing.add(`${c.id}: ${key} = ${en}`)
        later.add(key)
        return from[key] ?? en
      }
      c.title = word(c.title, c.title, TITLES)
      for (const w of c.tonePairs.flat()) w.en = word(w.vi, w.en, TONE_WORDS)
      continue
    }
    const used = new Set<string>()
    const look = (en: string) => {
      used.add(en)
      return book.texts[en] ?? SHARED[en]
    }
    const find = (en: string, vi?: string) => {
      if (vi !== undefined && vi in book.said) {
        used.add(vi)
        return book.said[vi]
      }
      const whole = look(en)
      if (whole !== undefined) return whole
      // Many reasons are put together from the same few sentences.
      const parts = en.split(SENTENCES).map(look)
      if (parts.length > 1 && !parts.includes(undefined as never)) return parts.join(' ')
      missing.add(vi ? `${vi} = ${en}` : en)
      return en
    }
    const walk = (x: object) => {
      if (done.has(x)) return
      done.add(x)
      for (const key of Object.keys(x)) {
        // Hundreds of other wordings, all Vietnamese. They are only written out when one of them is needed.
        if (key === 'alt') continue
        const value = (x as Record<string, unknown>)[key]
        if (typeof value === 'string') {
          if (key === 'en') (x as { en: string }).en = find(value, (x as { vi?: string }).vi)
          // Who says a line of a text is a name.
          else if (READ.has(key) && value && (key !== 'who' || 'ask' in x)) (x as Record<string, string>)[key] = find(value)
        } else if (Array.isArray(value) && typeof value[0] === 'string') {
          // The words to choose from in a gap are Vietnamese, the answers to a question are not.
          if (!READ.has(key) || (key === 'options' && !('question' in x)) || done.has(value)) continue
          done.add(value)
          value.forEach((text, i) => (value[i] = find(text)))
        } else if (value && typeof value === 'object') walk(value)
      }
    }
    walk(c)
    unused.push(...[...Object.keys(book.said), ...Object.keys(book.texts)].filter((key) => !used.has(key)))
  }
  unused.push(...[...Object.keys(TITLES), ...Object.keys(TONE_WORDS)].filter((key) => !later.has(key)))
  return { missing: [...missing], unused }
}
