import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAPTERS, ROUNDS } from '../src/content/index'
import { about, aboutChapter, chapterState, currentChapter, currentStep, finishedRounds, grammarOpen, lesson, stateOf, stepsOf, textOpen, todo, wordsOpen } from '../src/lib/path'
import { emptyProgress, finishDrill, finishPart, finishTest, recall, type Progress } from '../src/lib/progress'

const now = new Date(2027, 0, 1, 12)
const [c1, c2] = CHAPTERS
const learn = (p: Progress, i: number) => ROUNDS[i].words.reduce((q, w) => recall(recall(q, w.vi, true, now), w.vi, true, now), p)
const study = (p: Progress, i: number) => lesson(p, ROUNDS[i]).parts.reduce((q, d, _, all) => finishDrill(q, ROUNDS[i].id, d, all), p)
const states = (p: Progress, c = c1) => stepsOf(c).map((s) => stateOf(p, s))

test('at the start only the tones are open', () => {
  const p = emptyProgress()
  assert.deepEqual(states(p), ['now', 'later', 'later', 'later', 'later', 'later', 'later'])
  assert.ok(!wordsOpen(p, ROUNDS[0]))
  assert.equal(todo(p, currentStep(p)!).go, '#/tones')
})

test('words come first, and all of them open the grammar', () => {
  let p: Progress = { ...emptyProgress(), heard: true }
  assert.ok(wordsOpen(p, ROUNDS[0]) && !grammarOpen(p, ROUNDS[0]))
  assert.equal(todo(p, currentStep(p)!).go, '#/run/words/c1r1')
  p = recall(recall(p, ROUNDS[0].words[0].vi, true, now), ROUNDS[0].words[0].vi, true, now)
  assert.ok(!grammarOpen(p, ROUNDS[0]), 'one word is not enough')
  p = learn(p, 0)
  assert.ok(grammarOpen(p, ROUNDS[0]) && !wordsOpen(p, ROUNDS[1]))
  assert.equal(todo(p, currentStep(p)!).go, '#/grammar/c1r1', 'the explanation comes before the first exercise')
})

test('the parts of a lesson follow each other, the last one opens the next lesson', () => {
  let p = learn({ ...emptyProgress(), heard: true }, 0)
  const { parts } = lesson(p, ROUNDS[0])
  for (const [i, d] of parts.entries()) {
    assert.equal(lesson(p, ROUNDS[0]).next, d)
    assert.ok(!wordsOpen(p, ROUNDS[1]))
    p = finishDrill(p, 'c1r1', d, parts)
    assert.equal(lesson(p, ROUNDS[0]).done, i + 1)
  }
  assert.ok(wordsOpen(p, ROUNDS[1]))
  assert.deepEqual(finishedRounds(p).map((r) => r.id), ['c1r1'])
  assert.deepEqual(states(p).slice(0, 3), ['done', 'done', 'now'])
})

test('the whole course can be walked from the first to the last step', () => {
  let p: Progress = { ...emptyProgress(), heard: true }
  const seen: string[] = []
  for (let s = currentStep(p); s; s = currentStep(p)) {
    assert.ok(!seen.includes(s.id), s.id)
    seen.push(s.id)
    assert.equal(CHAPTERS.flatMap(stepsOf).filter((x) => stateOf(p, x) === 'now').length, 1, 'exactly one step is open')
    const i = s.kind === 'lesson' ? ROUNDS.indexOf(s.round) : -1
    if (s.kind === 'lesson') p = study(learn(p, i), i)
    if (s.kind === 'text') p = finishPart(p, s.chapter.id, 'questions')
    if (s.kind === 'talk') p = finishPart(p, s.chapter.id, 'talk')
    if (s.kind === 'test') p = finishTest(p, s.chapter, 6, [], now)
  }
  assert.equal(seen.length, CHAPTERS.flatMap(stepsOf).length - 1)
  assert.ok(CHAPTERS.flatMap(stepsOf).every((s) => stateOf(p, s) === 'done'))
})

test('the test skips a chapter, a failed one does not', () => {
  assert.equal(currentChapter(finishTest(emptyProgress(), c1, 5, [], now)), c1)
  const p = finishTest(emptyProgress(), c1, 6, [], now)
  assert.equal(currentChapter(p), c2)
  assert.ok(states(p).every((s) => s === 'done'))
  assert.equal(about(p, stepsOf(c1)[4]), 'Covered by the test')
  assert.ok(textOpen(p, c1) && wordsOpen(p, ROUNDS[3]) && !wordsOpen(p, ROUNDS[4]))
})

test('the overview says how far each chapter is', () => {
  let p = emptyProgress()
  assert.deepEqual(CHAPTERS.map((c) => chapterState(p, c)), ['now', ...CHAPTERS.slice(1).map(() => 'later')])
  assert.equal(aboutChapter(p, c1), 'Step 1 of 7: Six tones')
  assert.match(aboutChapter(p, c2), /^3 lessons, \d+ words$/)
  p = finishTest(p, c1, 7, [], now)
  assert.deepEqual([c1, c2].map((c) => aboutChapter(p, c)), ['Done, 7 of 7 in the test', 'Step 1 of 6: Inviting'])
  p = finishTest(p, c2, 6, [], now)
  assert.deepEqual([c1, c2].map((c) => chapterState(p, c)), ['done', 'done'])
})
