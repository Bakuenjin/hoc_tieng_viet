// What one answer changes: the exercise, the words in it, and the weak spots.
import { hearTone, recordDrill, type Progress } from './progress'
import { closest } from './correct'
import { acceptedBy, type Exercise, type ToneQuestion } from './session'
import { addMistake, confusion, diagnose, sentenceRight, toneMistake, toneRight, type Mistake } from './spots'
import { tokens, toneOf } from './vi'

/** Everything the learner did in one exercise. */
export interface Answer {
  right: boolean
  /** The sentence that was built or typed, or the option that was chosen. */
  given: string
}

function mistake(e: Exercise, given: string): Mistake | null {
  if (e.type === 'gap') return confusion(given, tokens(e.item.vi)[e.item.gap!.at], e.item.gap!.at)
  if (e.type === 'spot') return diagnose(e.item, e.item.wrong!.vi, e.topicId)
  if (e.type === 'family') return confusion(given, e.ask === 'self' ? e.node.self : e.node.vi, e.ask === 'self' ? 0 : 9)
  if (e.type === 'who' || e.type === 'mean' || e.type === 'reply' || e.type === 'digits') return null
  // Compared with the way the learner tried to say it.
  return diagnose({ ...e.item, vi: closest(given, acceptedBy(e.item)) }, given, e.topicId)
}

export function study(p: Progress, e: Exercise, a: Answer, now: Date): Progress {
  const sentence = e.type === 'family' ? undefined : e.item.vi
  let next = recordDrill(p, e.topicId, e.type, a.right, sentence)
  if (a.right && e.type !== 'family') next = sentenceRight(next, e.item, e.topicId, now)
  if (!a.right) {
    const m = mistake(e, a.given)
    if (m) next = addMistake(next, m, e.topicId)
  }
  return next
}

export function studyTone(p: Progress, q: ToneQuestion, given: string, now: Date): Progress {
  const right = toneOf(q.answer.vi)
  const heard = toneOf(given)
  const next = hearTone(p, right, given === q.answer.vi)
  return given === q.answer.vi ? toneRight(next, right, q.set.map((w) => toneOf(w.vi)), now) : addMistake(next, toneMistake(heard, right))
}
