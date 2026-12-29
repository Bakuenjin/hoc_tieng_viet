// Writes a sentence of the course in a way that is hard to get wrong: gaps and mistakes name the word, not its place.
import { normalize, tokens } from '../lib/vi'
import { cap } from './people'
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
  /**
   * Every other right way to say it. [x] may be there or not, {a|b} is one of them:
   * "[Bây giờ] em [đang] sống ở {Hà Nội|Huế}." stands for eight sentences.
   */
  alt?: string[]
  /** The "ạ" at the end may be there or not, as with someone only a little older. */
  casual?: true
  gaps?: GapDraft[]
  wrongs?: MistakeDraft[]
  from?: { vi: string; task: string }
  who?: string
  reply?: Reply
  digits?: string
  alsoMeans?: string[]
}

/** Finds "word" or "word#2". Returns -1 if it is not there. */
export function placeOf(vi: string, word: string): number {
  const [w, nth] = word.toLowerCase().split('#')
  const all = tokens(vi).flatMap((t, i) => (t === w ? [i] : []))
  return all[(nth ? Number(nth) : 1) - 1] ?? -1
}

const gap = (vi: string, { word, or, why, by }: GapDraft): Gap => ({ at: placeOf(vi, word), options: [word.toLowerCase().split('#')[0], ...or], why, ...(by && { by }) })
const mistake = ({ vi, word, also, why, by }: MistakeDraft): Mistake => ({ vi, at: placeOf(vi, word), ...(also && { also: also.map((w) => placeOf(vi, w)) }), why, ...(by && { by }) })

/** Writes out every sentence that a short form stands for. */
export function expand(short: string): string[] {
  const m = short.match(/\[([^\[\]]*)\]|\{([^{}]*)\}/)
  if (!m) return [cap(short.replace(/\s+/g, ' ').replace(/ (?=[.,?!])/g, '').replace(/^[ ,]+/, '').trim())]
  const ways = m[2] === undefined ? [m[1], ''] : m[2].split('|')
  return [...new Set(ways.flatMap((w) => expand(short.slice(0, m.index) + w + short.slice(m.index! + m[0].length))))]
}

/** The same without its "ạ", or with one if there was none. */
const otherA = (s: string) => (/ ạ[.,?!]/.test(s) ? s.replace(/ ạ(?=[.,?!])/g, '') : s.replace(/(?=[.?!]+$)/, ' ạ'))

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín']

/** 25 → "hai mươi lăm", 105 → "một trăm linh năm", 250000 → "hai trăm năm mươi nghìn" */
export function inWords(n: number): string {
  if (n >= 1_000_000) return [inWords(Math.floor(n / 1_000_000)), 'triệu', n % 1_000_000 ? inWords(n % 1_000_000) : ''].filter(Boolean).join(' ')
  if (n >= 1000) return [inWords(Math.floor(n / 1000)), 'nghìn', n % 1000 ? inWords(n % 1000) : ''].filter(Boolean).join(' ')
  if (n >= 100) return [DIGITS[Math.floor(n / 100)], 'trăm', n % 100 ? (n % 100 < 10 ? `linh ${DIGITS[n % 10]}` : inWords(n % 100)) : ''].filter(Boolean).join(' ')
  if (n < 10) return DIGITS[n]
  const [tens, ones] = [Math.floor(n / 10), n % 10]
  const last = ones === 5 ? 'lăm' : ones === 1 && tens > 1 ? 'mốt' : ones ? DIGITS[ones] : ''
  return [tens === 1 ? 'mười' : `${DIGITS[tens]} mươi`, last].filter(Boolean).join(' ')
}

export function item({ gaps = [], wrongs = [], alt = [], casual, ...rest }: Draft): Item {
  let others: string[] | undefined
  const written = (): string[] => {
    const said = alt.flatMap(expand)
    const all = casual ? [...said, ...[rest.vi, ...said].map(otherA)] : said
    return [...new Set(all)].filter((a) => normalize(a) !== normalize(rest.vi))
  }
  const made: Item = { ...rest }
  // Finding the places takes a moment for so many sentences, so it also waits until somebody asks.
  let [holes, slips]: [Gap[] | undefined, Mistake[] | undefined] = [undefined, undefined]
  const allGaps = () => (holes ??= gaps.map((g) => gap(rest.vi, g)))
  const allWrongs = () => (slips ??= wrongs.map(mistake))
  const lazy = (name: keyof Item, get: () => unknown) => Object.defineProperty(made, name, { enumerable: true, configurable: true, get })
  lazy('gap', () => allGaps()[0])
  lazy('gaps', () => allGaps().slice(1))
  lazy('wrong', () => allWrongs()[0])
  lazy('wrongs', () => allWrongs().slice(1))
  // There can be hundreds of other wordings. They are only written out for the sentence that is asked, so the app starts at once.
  if (alt.length || casual) lazy('alt', () => (others ??= written()))
  return made
}

export const items = (list: Draft[]): Item[] => list.map(item)
