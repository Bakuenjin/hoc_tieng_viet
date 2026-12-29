import { audioKey } from '../lib/audio-key'
import { normalize, tokens } from '../lib/vi'
import { chapter1 } from './chapter1'
import { chapter2 } from './chapter2'
import { cap, NAMES } from './people'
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

export const CHAPTERS: Chapter[] = [chapter1, chapter2].map(holdBack)

export const ROUNDS: Round[] = CHAPTERS.flatMap((c) => c.rounds)
export const roundById = (id: string) => ROUNDS.find((r) => r.id === id)

export const chapterWords = (c: Chapter): Word[] => c.rounds.flatMap((r) => r.words)
export const ALL_WORDS: Word[] = CHAPTERS.flatMap(chapterWords)
export const WORDS = new Map(ALL_WORDS.map((w) => [w.vi, w]))

/** Every word taught up to and including this round. */
export function vocabularyUpTo(round: Round): Word[] {
  const out: Word[] = []
  for (const c of CHAPTERS)
    for (const r of c.rounds) {
      out.push(...r.words)
      if (r.id === round.id) return out
    }
  return out
}

/** Course words in a chapter's text, names and glossed words left out. */
export function storyWords(c: Chapter): string[] {
  const used = new Set(c.story.scenes.flatMap((s) => s.lines.flatMap((l) => tokens(l.vi))))
  return [...used].filter((w) => WORDS.has(w))
}

export const display = (token: string) => (NAMES.includes(token) ? cap(token) : token)

export const wordVoice = (w: Word): Voice => w.voice ?? (w.vi.length % 2 ? 'm' : 'f')

const TONE_EXAMPLES = ['con', 'bà', 'bố', 'khỏe', 'cũng', 'mẹ']
export const toneExamples = TONE_EXAMPLES

/** Everything that needs a recording. */
export function allAudio(): { text: string; voice: Voice }[] {
  const seen = new Map<string, { text: string; voice: Voice }>()
  const add = (text: string, voice: Voice) => seen.set(audioKey(text, voice), { text, voice })
  const both = (text: string) => (add(text, 'm'), add(text, 'f'))
  const sentence = (s: Sentence) => add(s.vi, s.voice)
  const item = (i: Item) => {
    sentence(i)
    if (i.from) add(i.from.vi, i.voice)
  }
  for (const c of CHAPTERS) {
    chapterWords(c).forEach((w) => both(w.vi))
    c.tonePairs.flat().forEach((w) => both(w.vi))
    c.story.gloss.forEach((w) => both(w.vi))
    for (const r of c.rounds) {
      r.pattern.examples.forEach(sentence)
      r.pattern.items.forEach(item)
    }
    c.story.scenes.forEach((s) => s.lines.forEach(sentence))
    c.story.swap.items.forEach(item)
    c.finals.forEach(item)
  }
  return [...seen.values()]
}
