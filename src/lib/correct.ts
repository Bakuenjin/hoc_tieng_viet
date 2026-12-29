// Finds out how to mark a wrong sentence, like a teacher would.
import type { Item } from '../content/types'
import { TONE_HOW, TONE_WORD } from './spots'
import { plain, syllables, tokens, toneOf, withoutTone } from './vi'

export interface Correction {
  /** Words to cross out. */
  struck: number[]
  /** One word that only stands in the wrong place, and where it belongs. */
  move?: { from: number; to: number }
}

/** A single word whose move fixes the whole sentence. The later word is taken when both would do. */
function findMove(have: string[], want: string[]): Correction['move'] {
  if (have.length !== want.length) return undefined
  for (let from = have.length - 1; from >= 0; from--) {
    const rest = have.filter((_, i) => i !== from)
    for (let to = 0; to <= rest.length; to++) {
      if (to === from) continue
      const tried = [...rest.slice(0, to), have[from], ...rest.slice(to)]
      if (tried.every((w, i) => w === want[i])) return { from, to: to > from ? to + 1 : to }
    }
  }
  return undefined
}

/** Words that are not part of the longest common order. */
function extras(have: string[], want: string[]): number[] {
  const n = have.length
  const m = want.length
  const len = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i][j] = have[i] === want[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1])
  const out: number[] = []
  let i = 0
  let j = 0
  while (i < n) {
    if (j < m && have[i] === want[j]) {
      i++
      j++
    } else if (j < m && len[i][j + 1] >= len[i + 1][j]) j++
    else out.push(i++)
  }
  return out
}

export function correct(given: string, right: string): Correction {
  const have = tokens(given)
  const want = tokens(right)
  const move = findMove(have, want)
  return move ? { struck: [move.from], move } : { struck: extras(have, want) }
}

/** The accepted sentence that is closest to what was written. */
export function closest(given: string, accepted: string[]): string {
  const off = (a: string) => correct(given, a).struck.length + Math.abs(tokens(a).length - tokens(given).length)
  return accepted.reduce((best, a) => (off(a) < off(best) ? a : best), accepted[0])
}

/** The most useful single reason. */
export function reason(item: Item, given: string): string {
  const want = tokens(item.vi)
  const have = tokens(given)
  if (item.gap && have.length === want.length && have[item.gap.at] !== want[item.gap.at]) return item.gap.why
  if (want.at(-1) === 'ạ' && have.join(' ') === want.slice(0, -1).join(' ')) return '**ạ** at the end makes it polite.'
  if (item.wrong && [...want].sort().join() === [...have].sort().join() && have[item.wrong.at] !== want[item.wrong.at]) return item.wrong.why
  const { move } = correct(given, item.vi)
  if (move) return `**${have[move.from]}** belongs somewhere else.`
  if ([...want].sort().join() === [...have].sort().join()) return 'Right words, different order.'
  if (have.length < want.length) return 'Something is missing.'
  return 'Compare it with the right one.'
}

export interface AccentMistake {
  /** Which syllable. */
  at: number
  given: string
  right: string
}

/** Same letters, other accents: the syllables where they differ. */
export function accentMistakes(given: string, right: string): AccentMistake[] {
  const [g, r] = [syllables(given), syllables(right)]
  return g.flatMap((s, at) => (r[at] && s !== r[at] && plain(s) === plain(r[at]) ? [{ at, given: s, right: r[at] }] : []))
}

/** In a sentence with other mistakes too: words that are right except for their accents. `at` counts words, not syllables. */
export function accentsAmong(given: string, right: string): AccentMistake[] {
  const [have, want] = [tokens(given), tokens(right)]
  const lost = new Set(extras(have.map(plain), want.map(plain)))
  let from = 0
  return have.flatMap((w, at) => {
    if (lost.has(at)) return []
    const to = want.findIndex((x, i) => i >= from && plain(x) === plain(w))
    if (to < 0) return []
    from = to + 1
    return w === want[to] ? [] : [{ at, given: w, right: want[to] }]
  })
}

/** What two spellings of a letter have in common: "ố" and "ổ" share the "ô". Keeps the case of the first one. */
export function sharedLetter(a: string, b: string): string {
  if (a.toLowerCase() === b.toLowerCase()) return a
  const parts = (c: string) => [...c.toLowerCase().replace('đ', 'd').normalize('NFD')]
  const [[base, ...mine], [, ...theirs]] = [parts(a), parts(b)]
  const letter = (base + mine.filter((m) => theirs.includes(m)).join('')).normalize('NFC')
  return a === a.toLowerCase() ? letter : letter.toUpperCase()
}

const ABOVE = /[\u0300\u0301\u0302\u0303\u0306\u0309]/g
/** Both spellings carry a different mark above a small letter, so the two would lie on each other. */
export function marksCollide(a: string, b: string): boolean {
  if (a !== a.toLowerCase()) return false
  const above = (c: string) => [...(c.toLowerCase().normalize('NFD').match(ABOVE) ?? [])]
  const [mine, theirs] = [above(a), above(b)]
  return mine.some((m) => !theirs.includes(m)) && theirs.some((m) => !mine.includes(m))
}

/** Which tone the word has, and how it goes. Longer words only get the names. */
export function toneLine(word: string): string {
  const all = syllables(word).map((s) => ({ s, t: toneOf(s) }))
  if (all.length === 1) return `**${word}** has the tone **${TONE_WORD[all[0].t]}**: ${TONE_HOW[all[0].t].toLowerCase()}.`
  return `${all.map(({ s, t }) => `**${s}** is ${TONE_WORD[t]}`).join(', ')}.`
}

export function accentReason(list: AccentMistake[]): string {
  const [first] = list
  if (list.length > 1) {
    const words = [...new Set(list.map((m) => `**${m.right}**`))]
    return `Look at the accents of ${words.slice(0, -1).join(', ')}${words.length > 1 ? ' and ' : ''}${words.at(-1)}.`
  }
  return withoutTone(first.given) === withoutTone(first.right) ? toneLine(first.right) : `It is **${first.right}**, not **${first.given}**.`
}
