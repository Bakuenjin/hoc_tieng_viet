// The plan of the course: which words are taught in which lesson. Chapters 1 and 2 bring their own words.
// This file has no imports that run, so that the word splitter in lib/vi.ts can use it.
import type { Word } from './types'

export interface PlannedRound {
  id: string
  title: string
  words: Word[]
}

export const SYLLABUS: PlannedRound[] = []

/** Places, countries and whatever else has capital letters, exactly as it is written. Never counts as an unknown word. */
export const PLACES: string[] = []

/** People in the course. */
export const PEOPLE: string[] = ['tom', 'lan', 'nam', 'minh', 'hoa', 'hùng']

/** Written as several syllables, learned as one word. */
export const COMPOUNDS: string[] = ['cảm ơn', 'mọi người', ...SYLLABUS.flatMap((r) => r.words.map((w) => w.vi)), ...PLACES.map((p) => p.toLowerCase())].filter((w) => w.includes(' '))

export const plannedWords = (id: string): Word[] => SYLLABUS.find((r) => r.id === id)!.words
