// The way through the course: tones, then lessons (words first, then their grammar), a text, a test.
// Only what lies ahead is locked. Whatever was finished stays open.
import { CHAPTERS } from '../content/index'
import type { Chapter, Round } from '../content/types'
import { tr } from './lang'
import { isSecure, RULES, topic, type Drill, type Progress } from './progress'
import { drillsOf } from './session'

export type Step = { id: string; chapter: Chapter } & ({ kind: 'tones' } | { kind: 'lesson'; round: Round; n: number } | { kind: 'text' } | { kind: 'talk' } | { kind: 'test' })
export type StepState = 'done' | 'now' | 'later'

export const stepsOf = (c: Chapter): Step[] => [
  ...(c === CHAPTERS[0] ? [{ kind: 'tones' as const, id: 'tones', chapter: c }] : []),
  ...c.rounds.map((round, i) => ({ kind: 'lesson' as const, id: round.id, chapter: c, round, n: i + 1 })),
  { kind: 'text', id: `${c.id}-text`, chapter: c },
  ...(c.talk ? [{ kind: 'talk' as const, id: `${c.id}-talk`, chapter: c }] : []),
  { kind: 'test', id: `${c.id}-test`, chapter: c },
]

export const learned = (p: Progress, r: Round) => r.words.filter((w) => isSecure(p, w.vi)).length
export const wordsDone = (p: Progress, r: Round) => learned(p, r) === r.words.length

/** The parts of a grammar lesson, in order, and the next one. */
export function lesson(p: Progress, r: Round): { parts: Drill[]; done: number; next?: Drill } {
  const parts = drillsOf(r)
  const have = topic(p, r.id).parts
  return { parts, done: parts.filter((d) => have.includes(d)).length, next: parts.find((d) => !have.includes(d)) }
}

/** Finished by doing it. Passing the chapter's test also closes a step, see `stateOf`. */
export function finished(p: Progress, s: Step): boolean {
  if (s.kind === 'tones') return p.heard
  if (s.kind === 'lesson') return wordsDone(p, s.round) && topic(p, s.round.id).passed
  if (s.kind === 'text') return !!p.stories[s.chapter.id]?.questions
  if (s.kind === 'talk') return !!p.stories[s.chapter.id]?.talk
  return !!p.tests[s.chapter.id]?.passed
}

export const chapterDone = (p: Progress, c: Chapter) => !!p.tests[c.id]?.passed

/** The chapter the learner is in. After the last test it is the last one. */
export const currentChapter = (p: Progress): Chapter => CHAPTERS.find((c) => !chapterDone(p, c)) ?? CHAPTERS[CHAPTERS.length - 1]

export const chapterState = (p: Progress, c: Chapter): StepState => (chapterDone(p, c) ? 'done' : currentChapter(p) === c ? 'now' : 'later')

/** How far a chapter is, or what waits in it. */
export function aboutChapter(p: Progress, c: Chapter): string {
  const state = chapterState(p, c)
  if (state === 'done') return tr('Done, {0} of {1} in the test', p.tests[c.id].best, RULES.testSize)
  if (state === 'later') return tr('{0} lessons, {1} words', c.rounds.length, c.rounds.flatMap((r) => r.words).length)
  const step = currentStep(p)!
  const steps = stepsOf(c)
  return tr('Step {0} of {1}: {2}', steps.findIndex((s) => s.id === step.id) + 1, steps.length, nameOf(step))
}

/** What comes next. Nothing once every test is passed. */
export function currentStep(p: Progress): Step | undefined {
  const c = currentChapter(p)
  return chapterDone(p, c) ? undefined : stepsOf(c).find((s) => !finished(p, s))
}

export function stateOf(p: Progress, s: Step): StepState {
  if (chapterDone(p, s.chapter) || finished(p, s)) return 'done'
  return currentStep(p)?.id === s.id ? 'now' : 'later'
}

const stepFor = (id: string) => CHAPTERS.flatMap(stepsOf).find((s) => s.id === id)!

export const wordsOpen = (p: Progress, r: Round) => stateOf(p, stepFor(r.id)) !== 'later'
export const grammarOpen = (p: Progress, r: Round) => wordsOpen(p, r) && wordsDone(p, r)
export const textOpen = (p: Progress, c: Chapter) => stateOf(p, stepFor(`${c.id}-text`)) !== 'later'

export const openRounds = (p: Progress) => CHAPTERS.flatMap((c) => c.rounds).filter((r) => wordsOpen(p, r))
export const finishedRounds = (p: Progress) => openRounds(p).filter((r) => topic(p, r.id).passed)

export interface Todo {
  /** What the learner reads in the step. */
  state: string
  action: string
  go: string
  icon: 'listen' | 'words' | 'grammar' | 'reading' | 'talk' | 'right'
  color: 'yellow' | 'pink' | 'blue' | 'green'
}

/** The one thing to do in the current step. */
export function todo(p: Progress, s: Step): Todo {
  if (s.kind === 'tones') return { state: tr('Just listen, 3 minutes'), action: tr('Start'), go: '#/tones', icon: 'listen', color: 'blue' }
  if (s.kind === 'text') {
    const started = p.stories[s.chapter.id]?.listen
    return { state: tr(started ? 'Now four questions about it' : 'You know its words. First just listen.'), action: tr(started ? 'Read on' : 'Open the text'), go: `#/reading/${s.chapter.id}`, icon: 'reading', color: 'green' }
  }
  if (s.kind === 'talk') return { state: tr('They talk, you answer'), action: tr('Start talking'), go: `#/run/talk/${s.chapter.id}`, icon: 'talk', color: 'blue' }
  if (s.kind === 'test') {
    const best = p.tests[s.chapter.id]?.best
    return { state: best === undefined ? tr('{0} new sentences. {1} are a pass.', RULES.testSize, RULES.testPass) : tr('Best so far: {0} of {1}. {2} are a pass.', best, RULES.testSize, RULES.testPass), action: tr(best === undefined ? 'Start the test' : 'Try again'), go: `#/run/test/${s.chapter.id}`, icon: 'right', color: 'pink' }
  }
  const have = learned(p, s.round)
  const all = s.round.words.length
  if (have < all) {
    const started = s.round.words.some((w) => p.words[w.vi]?.seen)
    return { state: started ? tr('{0} of {1} words are in', have, all) : tr('First the words'), action: tr(started ? 'Continue' : 'Learn the words'), go: `#/run/words/${s.round.id}`, icon: 'words', color: 'yellow' }
  }
  const { parts, done, next } = lesson(p, s.round)
  return done
    ? { state: tr('{0} of {1} parts done', done, parts.length), action: tr('Continue'), go: `#/run/grammar/${s.round.id}/${next}`, icon: 'grammar', color: 'pink' }
    : { state: tr('The words are in. Now the grammar.'), action: tr('Start the grammar'), go: `#/grammar/${s.round.id}`, icon: 'grammar', color: 'pink' }
}

/** A line about a step that is finished or still ahead. */
export function about(p: Progress, s: Step): string {
  if (stateOf(p, s) === 'done' && !finished(p, s)) return tr('Covered by the test')
  if (s.kind === 'tones') return tr(finished(p, s) ? 'Heard' : 'Just listen, 3 minutes')
  if (s.kind === 'text') return tr(finished(p, s) ? 'Read and understood' : 'A short text')
  if (s.kind === 'talk') return tr(finished(p, s) ? 'Said and heard' : 'A conversation')
  if (s.kind === 'test') return finished(p, s) ? tr('{0} of {1} right', p.tests[s.chapter.id].best, RULES.testSize) : tr('{0} sentences you have never seen', RULES.testSize)
  return tr(finished(p, s) ? '{0} words, “{1}”' : '{0} words, then “{1}”', s.round.words.length, s.round.pattern.title)
}

export const nameOf = (s: Step): string => (s.kind === 'tones' ? tr('Six tones') : s.kind === 'lesson' ? s.round.title : s.kind === 'text' ? s.chapter.story.title : s.kind === 'talk' ? s.chapter.talk!.title : tr('Test'))
