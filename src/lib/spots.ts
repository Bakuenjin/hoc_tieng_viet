// Finds out what goes wrong again and again.
import { roundById, ROUNDS } from '../content/index'
import type { Item } from '../content/types'
import { tr, type Text } from './lang'
import { dayKey, type Progress } from './progress'
import { tokens, toneOf, type Tone } from './vi'

/**
 * self:con       called yourself something else where con was right
 * swap:chưa|rồi  took one word for the other
 * order:c2r3     right words, wrong order
 * polite:ạ       left out ạ
 * tone:hoi|nga   heard one tone for the other
 */
export type SpotKey = `${'self' | 'swap' | 'order' | 'polite' | 'tone'}:${string}`

export interface Spot {
  /** The last answers this spot was part of, newest last. */
  last: boolean[]
  /** Good days in a row since the last mistake. */
  goodDays: string[]
  /** What was written, and what was right. */
  bad: string
  good: string
  /** Where it happened, to find sentences for practice. */
  topic?: string
}

export const SPOT_RULES = {
  /** Mistakes among the last answers that make a line on the corrections page. */
  open: 2,
  memory: 9,
  /** Good days until the line is gone. */
  clear: 3,
}

const SELVES = ['con', 'cháu', 'em', 'anh', 'chị']
const pair = (a: string, b: string) => [a, b].sort((x, y) => x.localeCompare(y, 'vi')).join('|')

export interface Mistake {
  key: SpotKey
  bad: string
  good: string
}

/** The most telling thing about a wrong sentence, or nothing if it is too different. */
export function diagnose(item: Item, given: string, topicId: string): Mistake | null {
  const want = tokens(item.vi)
  const have = tokens(given)
  if (want.at(-1) === 'ạ' && have.join(' ') === want.slice(0, -1).join(' ')) return { key: 'polite:ạ', bad: '(no ạ)', good: 'ạ' }
  if (have.length === want.length) {
    const off = want.map((_, i) => i).filter((i) => want[i] !== have[i])
    if (off.length === 1) return confusion(have[off[0]], want[off[0]], off[0])
    if ([...want].sort().join() === [...have].sort().join()) {
      const [from, to] = [Math.min(...off), Math.max(...off)]
      return { key: `order:${topicId}`, bad: have.slice(from, to + 1).join(' '), good: want.slice(from, to + 1).join(' ') }
    }
  }
  return null
}

/** One word instead of another. The first word of a sentence is usually "I". */
export function confusion(bad: string, good: string, at = 0): Mistake {
  if (at <= 1 && SELVES.includes(bad) && SELVES.includes(good) && ['con', 'cháu', 'em'].includes(good)) return { key: `self:${good}`, bad, good }
  return { key: `swap:${pair(bad, good)}`, bad, good }
}

export const toneMistake = (heard: Tone, right: Tone): Mistake => ({ key: `tone:${pair(heard, right)}`, bad: heard, good: right })

/** Whether a sentence practises this spot. */
export function touches(key: string, item: Item, topicId: string, spot?: Spot): boolean {
  const [kind, rest] = key.split(':')
  const words = tokens(item.vi)
  if (kind === 'self') return words[0] === rest
  if (kind === 'swap') return rest.split('|').some((w) => words.includes(w)) && (!spot?.topic || spot.topic === topicId || !!item.gap)
  if (kind === 'order') return rest === topicId
  if (kind === 'polite') return words.at(-1) === 'ạ'
  return false
}

export function addMistake(p: Progress, m: Mistake, topicId?: string): Progress {
  const old = p.spots[m.key]
  return { ...p, spots: { ...p.spots, [m.key]: { last: [...(old?.last ?? []), false].slice(-SPOT_RULES.memory), goodDays: [], bad: m.bad, good: m.good, topic: topicId ?? old?.topic } } }
}

function addGood(p: Progress, key: string, now: Date): Progress {
  const s = p.spots[key]
  const day = dayKey(now)
  const goodDays = s.goodDays.includes(day) ? s.goodDays : [...s.goodDays, day]
  const spots = { ...p.spots }
  if (goodDays.length >= SPOT_RULES.clear) delete spots[key]
  else spots[key] = { ...s, last: [...s.last, true].slice(-SPOT_RULES.memory), goodDays }
  return { ...p, spots }
}

/** A right sentence also counts for every known spot it touches. */
export const sentenceRight = (p: Progress, item: Item, topicId: string, now: Date): Progress =>
  Object.keys(p.spots).reduce((q, key) => (touches(key, item, topicId, p.spots[key]) ? addGood(q, key, now) : q), p)

export const toneRight = (p: Progress, tone: Tone, others: Tone[], now: Date): Progress =>
  Object.keys(p.spots).reduce((q, key) => {
    const [kind, rest] = key.split(':')
    const two = rest.split('|')
    return kind === 'tone' && two.includes(tone) && others.some((o) => o !== tone && two.includes(o)) ? addGood(q, key, now) : q
  }, p)

export const wrongCount = (s: Spot) => s.last.filter((x) => !x).length

/** Lines on the corrections page, worst first. */
export const openSpots = (p: Progress): { key: SpotKey; spot: Spot }[] =>
  Object.entries(p.spots)
    .filter(([, s]) => wrongCount(s) >= SPOT_RULES.open)
    .sort((a, b) => wrongCount(b[1]) - wrongCount(a[1]))
    .map(([key, spot]) => ({ key: key as SpotKey, spot }))

/** Sentences that practise a spot, from its own topic first. */
export function sentencesFor(key: string, spot: Spot): { item: Item; topicId: string }[] {
  const all = ROUNDS.flatMap((r) => r.pattern.items.map((item) => ({ item, topicId: r.id }))).filter((x) => touches(key, x.item, x.topicId, spot))
  return [...all.filter((x) => x.topicId === spot.topic), ...all.filter((x) => x.topicId !== spot.topic)]
}

export const TONE_WORD: Record<Tone, string> = { ngang: 'ngang', huyen: 'huyền', sac: 'sắc', hoi: 'hỏi', nga: 'ngã', nang: 'nặng' }

export const TONE_HOW: Record<Tone, Text> = {
  ngang: 'Level, fairly high',
  huyen: 'Low, gently falling',
  sac: 'Rising',
  hoi: 'Drops low, may rise a little',
  nga: 'Rises, with a catch',
  nang: 'Low, short, cut off',
}

/** What the line says about the mistake. */
export function explainSpot(key: string, s: Spot): string {
  const [wrong, all] = [wrongCount(s), s.last.length]
  const [kind, rest] = key.split(':')
  if (kind === 'self') return tr('What you call yourself, {0} of the last {1}', wrong, all)
  if (kind === 'order') return tr('Word order in “{0}”, {1} of the last {2}', roundById(rest)?.pattern.title ?? '', wrong, all)
  if (kind === 'polite') return tr('The polite ending, {0} of the last {1}', wrong, all)
  if (kind === 'tone') return tr('You hear one for the other, {0} of the last {1}', wrong, all)
  return tr('One word for the other, {0} of the last {1}', wrong, all)
}

export const tonesOf = (key: string): Tone[] => key.split(':')[1].split('|') as Tone[]
export { toneOf }

/** A short name for a weak spot, like "huyền or sắc". */
export function spotTitle(key: string, s: Spot): string {
  if (key.startsWith('tone:')) return tr('{0} or {1}', ...tonesOf(key).map((t) => TONE_WORD[t]))
  if (key.startsWith('order:')) return tr('Word order')
  if (key.startsWith('polite:')) return tr('The polite ạ')
  return tr('{0} or {1}', s.bad, s.good)
}
