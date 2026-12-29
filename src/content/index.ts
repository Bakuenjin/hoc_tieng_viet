import { audioKey } from '../lib/audio-key'
import { normalize, tokens } from '../lib/vi'
import { chapter1 } from './chapter1'
import { chapter2 } from './chapter2'
import { chapter3 } from './chapter3'
import { chapter4 } from './chapter4'
import { chapter5 } from './chapter5'
import { chapter6 } from './chapter6'
import { chapter7 } from './chapter7'
import { chapter8 } from './chapter8'
import { chapter9 } from './chapter9'
import { chapter10 } from './chapter10'
import { chapter11 } from './chapter11'
import { chapter12 } from './chapter12'
import { chapter13 } from './chapter13'
import { chapter14 } from './chapter14'
import { chapter15 } from './chapter15'
import { chapter16 } from './chapter16'
import { chapter17 } from './chapter17'
import { proper } from './people'
import { SYLLABUS } from './syllabus'
import type { Chapter, Item, Round, Sentence, Voice, Word } from './types'

/** Final check sentences are held back from practice, so they are always new. */
function holdBack(c: Chapter): Chapter {
  const finals = new Set(c.finals.map((f) => normalize(f.vi)))
  return {
    ...c,
    rounds: c.rounds.map((r) => ({
      ...r,
      pattern: { ...r.pattern, items: r.pattern.items.filter((i) => !finals.has(normalize(i.vi))) },
    })),
  }
}

export const CHAPTERS: Chapter[] = [chapter1, chapter2, chapter3, chapter4, chapter5, chapter6, chapter7, chapter8, chapter9, chapter10, chapter11, chapter12, chapter13, chapter14, chapter15, chapter16, chapter17].map(holdBack)

export const ROUNDS: Round[] = CHAPTERS.flatMap((c) => c.rounds)
export const roundById = (id: string) => ROUNDS.find((r) => r.id === id)

export const chapterWords = (c: Chapter): Word[] => c.rounds.flatMap((r) => r.words)
export const ALL_WORDS: Word[] = CHAPTERS.flatMap(chapterWords)
export const WORDS = new Map(ALL_WORDS.map((w) => [w.vi, w]))

/** Every word taught up to and including this round, also while the chapters in between are still being written. */
export function vocabularyUpTo(round: { id: string }): Word[] {
  const all = [...[chapter1, chapter2].flatMap((c) => c.rounds), ...SYLLABUS]
  const at = all.findIndex((r) => r.id === round.id)
  return all.slice(0, at + 1).flatMap((r) => r.words)
}

/** Course words in a chapter's text, names and glossed words left out. */
export function storyWords(c: Chapter): string[] {
  const used = new Set(c.story.scenes.flatMap((s) => s.lines.flatMap((l) => tokens(l.vi))))
  return [...used].filter((w) => WORDS.has(w))
}

export const display = proper

export const wordVoice = (w: Word): Voice => w.voice ?? (w.vi.length % 2 ? 'm' : 'f')

const TONE_EXAMPLES = ['con', 'bà', 'bố', 'khỏe', 'cũng', 'mẹ']
export const toneExamples = TONE_EXAMPLES

/** Everything in this chapter that needs a recording. */
export function audioOf(c: Chapter): { text: string; voice: Voice }[] {
  const seen = new Map<string, { text: string; voice: Voice }>()
  const add = (text: string, voice: Voice) => seen.set(audioKey(text, voice), { text, voice })
  const both = (text: string) => (add(text, 'm'), add(text, 'f'))
  const sentence = (s: Sentence) => add(s.vi, s.voice)
  const item = (i: Item) => {
    sentence(i)
    if (i.from) add(i.from.vi, i.voice)
    if (i.reply) sentence(i.reply.to)
  }
  chapterWords(c).forEach((w) => both(w.vi))
  c.tonePairs.flat().forEach((w) => both(w.vi))
  c.story.gloss.forEach((w) => both(w.vi))
  for (const r of c.rounds) {
    r.pattern.examples.forEach(sentence)
    r.pattern.items.forEach(item)
  }
  c.story.scenes.forEach((s) => s.lines.forEach(sentence))
  c.story.swap.items.forEach(item)
  c.talk?.turns.forEach((x) => (x.they && sentence(x.they), item(x.you)))
  if (c.talk?.end) sentence(c.talk.end)
  c.finals.forEach(item)
  return [...seen.values()]
}

export const allAudio = () => [...new Map(CHAPTERS.flatMap(audioOf).map((a) => [audioKey(a.text, a.voice), a])).values()]
