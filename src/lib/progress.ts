// What the learner knows. Pure functions, no storage, no UI.
import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs'
import { ALL_WORDS, chapterWords, storyWords, WORDS } from '../content/index'
import type { Chapter, Round } from '../content/types'
import type { Lang } from './lang'
import type { Spot } from './spots'
import type { Tone } from './vi'

export interface WordState {
  seen: boolean
  /** Active recalls in a row without a mistake. */
  streak: number
  /** Day the word was first secure. */
  secureOn?: string
  /** Recalled again on a later day. */
  held?: boolean
  card?: Card
}

export type Drill = 'mean' | 'gap' | 'change' | 'spot' | 'reply' | 'digits' | 'who' | 'family' | 'hear' | 'say'

export interface TopicState {
  /** Every part of the lesson was done, or the chapter's test was passed. */
  passed: boolean
  /** Parts of the lesson that are done. */
  parts: Drill[]
  /** Sentences already practised, so new ones come first. */
  seen: string[]
  /** The last answers of each exercise, newest last. */
  drills: Partial<Record<Drill, boolean[]>>
}

export type StoryPart = 'listen' | 'questions' | 'aloud' | 'swap' | 'talk'

export interface ToneCount {
  right: number
  total: number
}

export interface Flag {
  text: string
  note: string
}

export interface Settings {
  speed: number
  typing: boolean
  theme: 'auto' | 'light' | 'dark'
  /** Pen and paper. The voices are always there. */
  sounds: boolean
  /** The language the course explains in. */
  lang: Lang
  /** Plain keys become Vietnamese letters. Not chosen yet: on for computers, off for phones. */
  telex?: boolean
}

export interface Progress {
  version: 2
  words: Record<string, WordState>
  topics: Record<string, TopicState>
  /** The six tones were listened to once. */
  heard: boolean
  spots: Record<string, Spot>
  /** Counted on each device by itself, as "hoi@k3f9", so that two devices can be added up. */
  tones: Record<string, ToneCount>
  stories: Record<string, Partial<Record<StoryPart, true>>>
  tests: Record<string, { passed: boolean; best: number; seen: string[] }>
  tasks: Record<string, boolean>
  flags: Record<string, Flag>
  /** When something was last changed, like "words/bố". Written by lib/merge.ts. A time without the thing means it was removed. */
  times: Record<string, number>
  /** When everything was started over or loaded from a file. Whatever is older no longer counts, on any device. */
  since: number
  /** Stays on this device, like the settings. */
  device: string
  settings: Settings
}

export const emptyProgress = (): Progress => ({
  version: 2,
  words: {},
  topics: {},
  heard: false,
  spots: {},
  tones: {},
  stories: {},
  tests: {},
  tasks: {},
  flags: {},
  times: {},
  since: 0,
  device: '',
  settings: { speed: 0.85, typing: false, theme: 'auto', sounds: true, lang: 'en' },
})

// ---- Rules. Starting values, meant to be tuned after a week of use.

export const RULES = {
  /** Correct active recalls in a row that make a word secure. */
  secureStreak: 2,
  /** Share of right first answers that counts as good. */
  topicPass: 0.8,
  /** Answers kept per exercise. */
  drillMemory: 5,
  testSize: 7,
  testPass: 6,
}

/** A learning day ends at 4 in the morning. */
export function dayKey(now: Date): string {
  const d = new Date(now.getTime() - 4 * 3600_000)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function startOfNextDay(now: Date): Date {
  const d = new Date(now.getTime() - 4 * 3600_000)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 4)
}

const scheduler = fsrs({ enable_short_term: false, request_retention: 0.9 })

// ---- Words

export const isSecure = (p: Progress, vi: string) => !!p.words[vi]?.secureOn
export const isHeld = (p: Progress, vi: string) => !!p.words[vi]?.held

const setWord = (p: Progress, vi: string, w: WordState): Progress => ({ ...p, words: { ...p.words, [vi]: w } })
const word = (p: Progress, vi: string): WordState => p.words[vi] ?? { seen: false, streak: 0 }

export const markSeen = (p: Progress, vi: string) => setWord(p, vi, { ...word(p, vi), seen: true })

/** An active recall: from English to Vietnamese, without choices. */
export function recall(p: Progress, vi: string, right: boolean, now: Date): Progress {
  const w = { ...word(p, vi), seen: true }
  w.streak = right ? w.streak + 1 : 0

  if (!w.secureOn) {
    if (w.streak >= RULES.secureStreak) {
      w.secureOn = dayKey(now)
      // First check on the next day, whatever the scheduler would suggest.
      const { card } = scheduler.next(createEmptyCard(now), now, Rating.Good)
      w.card = { ...card, due: startOfNextDay(now) }
    }
    return setWord(p, vi, w)
  }

  if (right && dayKey(now) > w.secureOn) w.held = true
  if (!right) w.held = false
  const due = w.card && new Date(w.card.due) <= now
  // Extra practice before a word is due does not push it further away. A mistake always counts.
  if (w.card && (due || !right)) {
    const { card } = scheduler.next({ ...w.card, due: new Date(w.card.due), last_review: w.card.last_review && new Date(w.card.last_review) }, now, right ? Rating.Good : Rating.Again)
    w.card = right ? card : { ...card, due: startOfNextDay(now) }
  }
  return setWord(p, vi, w)
}

export const dueWords = (p: Progress, now: Date): string[] =>
  Object.entries(p.words)
    .filter(([vi, w]) => WORDS.has(vi) && w.card && new Date(w.card.due) <= now)
    .sort((a, b) => +new Date(a[1].card!.due) - +new Date(b[1].card!.due))
    .map(([vi]) => vi)

/** Learned words that are most likely to fade first. */
export const weakestWords = (p: Progress, n: number): string[] =>
  Object.entries(p.words)
    .filter(([vi, w]) => WORDS.has(vi) && w.secureOn)
    .sort((a, b) => a[1].streak - b[1].streak || (a[1].card?.stability ?? 0) - (b[1].card?.stability ?? 0))
    .slice(0, n)
    .map(([vi]) => vi)

export const secureWords = (p: Progress) => ALL_WORDS.filter((w) => isSecure(p, w.vi))
export const secureIn = (p: Progress, r: Round) => r.words.filter((w) => isSecure(p, w.vi)).length

// ---- Grammar topics

const NEW_TOPIC: TopicState = { passed: false, parts: [], seen: [], drills: {} }
export const topic = (p: Progress, id: string): TopicState => ({ ...NEW_TOPIC, ...p.topics[id] })

export function recordDrill(p: Progress, id: string, drill: Drill, right: boolean, sentence?: string): Progress {
  const t = topic(p, id)
  const drills = { ...t.drills, [drill]: [...(t.drills[drill] ?? []), right].slice(-RULES.drillMemory) }
  const next = { ...t, drills, seen: sentence && !t.seen.includes(sentence) ? [...t.seen, sentence] : t.seen }
  return { ...p, topics: { ...p.topics, [id]: next } }
}

export const passTopic = (p: Progress, id: string): Progress => ({ ...p, topics: { ...p.topics, [id]: { ...topic(p, id), passed: true } } })

/** One part of a lesson is done. With the last one, the topic is. */
export function finishDrill(p: Progress, id: string, drill: Drill, all: Drill[]): Progress {
  const t = topic(p, id)
  const parts = t.parts.includes(drill) ? t.parts : [...t.parts, drill]
  return { ...p, topics: { ...p.topics, [id]: { ...t, parts, passed: t.passed || all.every((d) => parts.includes(d)) } } }
}

export type TopicMood = 'new' | 'started' | 'works' | 'shaky'

/** A topic that worked once can turn shaky again. */
export function mood(p: Progress, id: string): TopicMood {
  const t = p.topics[id]
  const all = Object.values(t?.drills ?? {}).flat()
  if (!t || (!all.length && !t.passed)) return 'new'
  const share = all.length ? all.filter(Boolean).length / all.length : 1
  if (t.passed) return all.length >= 5 && share < 0.6 ? 'shaky' : 'works'
  return all.length >= 5 && share < 0.6 ? 'shaky' : 'started'
}

// ---- Texts and tests

export function readable(p: Progress, c: Chapter): number {
  const words = storyWords(c)
  return words.filter((w) => isSecure(p, w)).length / words.length
}

export const finishPart = (p: Progress, id: string, part: StoryPart): Progress => ({ ...p, stories: { ...p.stories, [id]: { ...p.stories[id], [part]: true } } })

export function finishTest(p: Progress, c: Chapter, right: number, practised: string[], now: Date): Progress {
  const old = p.tests[c.id]
  const passed = right >= RULES.testPass
  let next: Progress = {
    ...p,
    tests: { ...p.tests, [c.id]: { passed: !!old?.passed || passed, best: Math.max(old?.best ?? 0, right), seen: [...new Set([...(old?.seen ?? []), ...practised])] } },
  }
  if (!passed) return next
  // Whoever passes knows the words and the grammar. Review finds the gaps.
  for (const w of chapterWords(c)) {
    if (!isSecure(next, w.vi)) {
      const { card } = scheduler.next(createEmptyCard(now), now, Rating.Good)
      next = setWord(next, w.vi, { seen: true, streak: RULES.secureStreak, secureOn: dayKey(now), held: true, card })
    }
  }
  for (const r of c.rounds) next = passTopic(next, r.id)
  return next
}

export function hearTone(p: Progress, tone: Tone, right: boolean): Progress {
  const key = `${tone}@${p.device}`
  const t = p.tones[key] ?? { right: 0, total: 0 }
  return { ...p, tones: { ...p.tones, [key]: { right: t.right + (right ? 1 : 0), total: t.total + 1 } } }
}

/** How often a tone was heard right, on all devices together. */
export const toneCount = (p: Progress, tone: Tone): ToneCount =>
  Object.entries(p.tones)
    .filter(([key]) => key.split('@')[0] === tone)
    .reduce((sum, [, t]) => ({ right: sum.right + t.right, total: sum.total + t.total }), { right: 0, total: 0 })

// ---- Saved files

/** Accepts a saved file only if it looks like one of ours. */
export function readProgress(data: unknown): Progress | null {
  if (!data || typeof data !== 'object' || typeof (data as Progress).words !== 'object') return null
  const d = data as Progress
  if (d.version !== 2) return null
  const base = emptyProgress()
  return { ...base, ...d, settings: { ...base.settings, ...d.settings } }
}

