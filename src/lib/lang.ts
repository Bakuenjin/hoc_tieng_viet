// The app is written in English. In German, every text is looked up by its English original.
// What is missing in `src/de/ui.ts` does not compile. Lessons are translated by src/de/course.ts.
import type { Chapter } from '../content/types'
import type { UI } from '../de/ui'

export type Lang = 'en' | 'de'
/** An English text of the interface that has a German one. */
export type Text = keyof typeof UI

let book: Record<Text, string> | null = null
let chapters: string[] = []

/** Chosen once, before the first page is drawn. Another language starts the app anew. */
export async function speak(lang: Lang, course: Chapter[]) {
  if (lang === 'de') {
    const [{ UI }, { translate, GERMAN }] = await Promise.all([import('../de/ui'), import('../de/course')])
    translate(course)
    book = UI
    chapters = Object.keys(GERMAN)
  }
  if (typeof document !== 'undefined') document.documentElement.lang = lang
}

/** The text in the chosen language. {0}, {1} … are filled with the values. */
export const tr = (en: Text, ...values: (string | number)[]): string => (book?.[en] ?? en).replace(/\{(\d)\}/g, (_, i) => String(values[Number(i)]))

/** Whether a lesson is there in the chosen language. "c1r2" is the second one of chapter c1. */
export const readable = (round: string) => !book || chapters.includes(round.split('r')[0])

/** For the middle of a sentence. German nouns keep their capital, so there the name stays as it is. */
export const inside = (text: string) => (book ? text : text.toLowerCase())

/** "Low, short" → "low, short", for texts that do not start with a noun. */
export const small = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

/** How dates and times are written. */
export const locale = () => (book ? 'de-DE' : 'en-GB')
