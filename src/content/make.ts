// Writes a sentence of the course in a way that is hard to get wrong: gaps and mistakes name the word, not its place.
import { tokens } from '../lib/vi'
import type { Gap, Item, Mistake, Reply, Voice } from './types'

export interface GapDraft {
  /** The word that is missing. If it stands in the sentence twice, "word#2" is the second one. */
  word: string
  /** Two other words that do not fit here. */
  or: [string, string]
  why: string
  /** Set to 'ask' when only the situation tells the answer, as with words for people. */
  by?: 'ask'
}

export interface MistakeDraft {
  /** The whole sentence with one mistake in it. */
  vi: string
  /** The word that is wrong, or stands in the wrong place, as it is in this wrong sentence. */
  word: string
  /** Other words one could tap just as well, for example the second of two swapped words. */
  also?: string[]
  why: string
  by?: 'ask'
}

export interface Draft {
  vi: string
  en: string
  voice: Voice
  /** The situation. Decides who talks to whom. */
  ask: string
  /** Every other right way to say it. */
  alt?: string[]
  gaps?: GapDraft[]
  wrongs?: MistakeDraft[]
  from?: { vi: string; task: string }
  who?: string
  reply?: Reply
  digits?: string
}

/** Finds "word" or "word#2". Returns -1 if it is not there. */
export function placeOf(vi: string, word: string): number {
  const [w, nth] = word.toLowerCase().split('#')
  const all = tokens(vi).flatMap((t, i) => (t === w ? [i] : []))
  return all[(nth ? Number(nth) : 1) - 1] ?? -1
}

const gap = (vi: string, { word, or, why, by }: GapDraft): Gap => ({ at: placeOf(vi, word), options: [word.toLowerCase().split('#')[0], ...or], why, ...(by && { by }) })
const mistake = ({ vi, word, also, why, by }: MistakeDraft): Mistake => ({ vi, at: placeOf(vi, word), ...(also && { also: also.map((w) => placeOf(vi, w)) }), why, ...(by && { by }) })

export function item({ gaps = [], wrongs = [], ...rest }: Draft): Item {
  const [firstGap, ...moreGaps] = gaps.map((g) => gap(rest.vi, g))
  const [firstMistake, ...moreMistakes] = wrongs.map(mistake)
  return { ...rest, gap: firstGap, gaps: moreGaps, wrong: firstMistake, wrongs: moreMistakes }
}

export const items = (list: Draft[]): Item[] => list.map(item)
