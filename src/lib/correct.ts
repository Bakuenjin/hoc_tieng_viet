// Finds out how to mark a wrong sentence, like a teacher would.
import { ROUNDS } from '../content/index'
import { SELVES } from '../content/people'
import type { Item } from '../content/types'
import { small, tr } from './lang'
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
  if (have.length !== want.length || [...have].sort().join() !== [...want].sort().join()) return undefined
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

/** What to do with each word, from left to right: leave it, cross it out, or write one in. `at` counts the learner's words, `to` the right ones. */
export type Edit = { kind: 'keep'; at: number; to: number } | { kind: 'extra'; at: number } | { kind: 'missing'; to: number }

/** Typed words count as the same when only their accents differ. Slips have the right accents, so there another accent is another word. */
export function edits(given: string, right: string, typed = false): Edit[] {
  const [have, want] = [tokens(given), tokens(right)]
  const [a, b] = typed ? [have.map(plain), want.map(plain)] : [have, want]
  const same = (i: number, j: number) => a[i] === b[j]
  const [n, m] = [have.length, want.length]
  const len = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0))
  // The very same word counts a little more than one with other accents: "con" is "con", not "còn".
  const worth = (i: number, j: number) => (have[i] === want[j] ? 10 : 9)
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i][j] = Math.max(len[i + 1][j], len[i][j + 1], same(i, j) ? len[i + 1][j + 1] + worth(i, j) : 0)
  const out: Edit[] = []
  let [i, j] = [0, 0]
  while (i < n || j < m) {
    if (i < n && j < m && same(i, j) && len[i][j] === len[i + 1][j + 1] + worth(i, j)) out.push({ kind: 'keep', at: i++, to: j++ })
    // A wrong word is crossed out first, the right one follows.
    else if (i < n && (j >= m || len[i + 1][j] >= len[i][j + 1])) out.push({ kind: 'extra', at: i++ })
    else out.push({ kind: 'missing', to: j++ })
  }
  return out
}

/** With more changes than this, the red pen would cover the sentence. The right one stands below anyway. */
export function worthMarking(list: Edit[]): boolean {
  const changes = list.filter((e) => e.kind !== 'keep').length
  return changes <= 6 && changes <= list.length - changes
}

export function correct(given: string, right: string): Correction {
  const have = tokens(given)
  const want = tokens(right)
  const move = findMove(have, want)
  return move ? { struck: [move.from], move } : { struck: edits(given, right).flatMap((e) => (e.kind === 'extra' ? [e.at] : [])) }
}

/**
 * How much the red pen would have to do. Only another accent is half a mistake. Writing one word in weighs least,
 * then putting one word in place of another, then crossing out or moving: what the learner wrote may well be right.
 */
export function distance(given: string, right: string): number {
  const [have, want] = [tokens(given), tokens(right)]
  if (findMove(have, want)) return 1.02
  const all = edits(given, right, true)
  return all.reduce((sum, e, i) => {
    if (e.kind === 'keep') return sum + (have[e.at] === want[e.to] ? 0 : 0.5)
    if (e.kind === 'missing') return sum + (all[i - 1]?.kind === 'extra' ? 0 : 1)
    return sum + (all[i + 1]?.kind === 'missing' ? 1.005 : 1.01)
  }, 0)
}

/** Does it end in "phải không?" or "đúng không?" */
const hasTag = (s: string) => /(phai|dung) khong( a)?$/.test(syllables(s).map(plain).join(' '))

/** The accepted sentence that is closest to what was written. "…, phải không?" is right, but only offered to someone who tried it: the course teaches "có phải là … không". */
export function closest(given: string, all: string[]): string {
  const accepted = hasTag(given) ? all : all.filter((a, i) => i === 0 || !hasTag(a))
  let [best, least] = [accepted[0], Infinity]
  for (const a of accepted) {
    const d = distance(given, a)
    if (d < least) [best, least] = [a, d]
  }
  return best
}

const list = (words: string[]) => words.map((w) => `**${w}**`).join(', ').replace(/, ([^,]*)$/, `${tr(' and ')}$1`)

/** What the course says about a word at this place, taken from its gap exercises. */
function ruleFor(words: string[], at: number): string | undefined {
  if (SELVES.includes(words[at])) return undefined
  return ROUNDS.flatMap((r) => r.pattern.items).find((i) => {
    if (!i.gap) return false
    const t = tokens(i.vi)
    return t[i.gap.at] === words[at] && t[i.gap.at - 1] === words[at - 1]
  })?.gap?.why
}

/** The most useful single reason. `target` is the accepted sentence the learner came closest to. */
export const reason = (item: Item, given: string, target = item.vi, typed = false): string => because(item, given, target, typed)[0]

/** The same, followed by the rule where that helps: it is about the word that went wrong, or the reason alone says next to nothing. */
export function explain(item: Item, given: string, target: string, typed: boolean, rule?: string): string {
  const [text, open] = because(item, given, target, typed)
  return !open || !rule || text.includes(rule) ? text : `${text} ${rule}`
}

/** `open`: the rule of this sentence should follow. */
function because(item: Item, given: string, target: string, typed: boolean): [text: string, open: boolean] {
  /** The word that the rule is about. */
  const about = item.gap && tokens(item.vi)[item.gap.at]
  const want = tokens(target)
  const have = tokens(given)
  const changes = edits(given, target, typed)
  const missing = changes.flatMap((e) => (e.kind === 'missing' ? [e.to] : []))
  const extra = changes.flatMap((e) => (e.kind === 'extra' ? [e.at] : []))
  const swapped = missing.length === 1 && extra.length === 1 && target === item.vi && [item.gap, ...(item.gaps ?? [])].find((g) => g?.at === missing[0])
  const known = target === item.vi && [item.wrong, ...(item.wrongs ?? [])].find((w) => w && tokens(w.vi).join(' ') === have.join(' '))

  // Exactly a mistake the course knows, or another word where it asks for one.
  if (known) return [known.why, false]
  if (swapped) return [swapped.why, false]
  if (missing.length === 1 && !extra.length && missing[0] === want.length - 1 && want.at(-1) === 'ạ') return [tr('**ạ** at the end makes it polite.'), false]
  const { move } = correct(given, target)
  if (move) return [tr('**{0}** belongs somewhere else.', have[move.from]), have[move.from] === about]
  if ([...want].sort().join() === [...have].sort().join()) return [tr('Right words, different order.'), true]

  // Before other words "có" is often dropped, so it needs saying that it stays here.
  if (missing.length === 1 && !extra.length && want[missing[0]] === 'có' && want[missing[0] + 1] === 'phải') return [`${tr('**có** stays here.')} ${ruleFor(want, missing[0] + 1) ?? ''}`.trim(), false]
  if (missing.length && !extra.length) {
    if (missing.length > 3) return [tr('Several words are missing.'), true]
    const rule = missing.length === 1 ? ruleFor(want, missing[0]) : undefined
    return [`${tr(missing.length > 1 ? '{0} are missing.' : '{0} is missing.', list(missing.map((i) => want[i])))}${rule ? ` ${rule}` : ''}`, !rule && missing.some((i) => want[i] === about)]
  }
  if (extra.length && !missing.length) return [extra.length > 3 ? tr('Some words do not belong here.') : tr(extra.length > 1 ? '{0} do not belong here.' : '{0} does not belong here.', list(extra.map((i) => have[i]))), extra.length > 3]
  // Each wrong word has its right one directly behind it.
  const pairs = changes.flatMap((e, i) => {
    const after = changes[i + 1]
    return e.kind === 'extra' && after?.kind === 'missing' ? [tr('**{0}**, not **{1}**', want[after.to], have[e.at])] : []
  })
  if (pairs.length <= 2 && pairs.length === extra.length && pairs.length === missing.length) return [tr('It is {0}.', pairs.join(tr(', and '))), missing.some((i) => want[i] === about)]
  return [tr('Compare it with the right one.'), true]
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
  if (all.length === 1) return tr('**{0}** has the tone **{1}**: {2}.', word, TONE_WORD[all[0].t], small(tr(TONE_HOW[all[0].t])))
  return `${all.map(({ s, t }) => tr('**{0}** is {1}', s, TONE_WORD[t])).join(', ')}.`
}

export function accentReason(list: AccentMistake[]): string {
  const [first] = list
  if (list.length > 1) {
    const words = [...new Set(list.map((m) => `**${m.right}**`))]
    return tr('Look at the accents of {0}.', `${words.slice(0, -1).join(', ')}${words.length > 1 ? tr(' and ') : ''}${words.at(-1)}`)
  }
  return withoutTone(first.given) === withoutTone(first.right) ? toneLine(first.right) : tr('It is {0}.', tr('**{0}**, not **{1}**', first.right, first.given))
}
