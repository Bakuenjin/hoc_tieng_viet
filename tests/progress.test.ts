import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAPTERS, chapterWords } from '../src/content/index'
import { chapterGate, dueWords, emptyProgress, finishFinal, finishPattern, isHeld, isSecure, nextStep, patternGate, readProgress, recall, steps, storyGate, wordsGate, type Progress } from '../src/lib/progress'

const [c1, c2] = CHAPTERS
const day = (n: number, h = 12) => new Date(2027, 0, n, h)
const learn = (p: Progress, vi: string, d: Date) => recall(recall(p, vi, true, d), vi, true, d)
const learnAll = (p: Progress, words: string[], d: Date) => words.reduce((q, w) => learn(q, w, d), p)

test('a word is secure after two recalls in a row, a mistake starts over', () => {
  let p = recall(emptyProgress(), 'bố', true, day(1))
  assert.ok(!isSecure(p, 'bố'))
  p = recall(p, 'bố', false, day(1))
  p = recall(p, 'bố', true, day(1))
  assert.ok(!isSecure(p, 'bố'))
  p = recall(p, 'bố', true, day(1))
  assert.ok(isSecure(p, 'bố'))
})

test('a word only holds when recalled on a later day, and is due the next morning', () => {
  let p = learn(emptyProgress(), 'bố', day(1))
  p = recall(p, 'bố', true, day(1, 20))
  assert.ok(!isHeld(p, 'bố'))
  assert.deepEqual(dueWords(p, day(1, 23)), [])
  assert.deepEqual(dueWords(p, day(2, 3)), [], 'before 4 in the morning it is still the same day')
  assert.deepEqual(dueWords(p, day(2, 8)), ['bố'])
  p = recall(p, 'bố', true, day(2, 8))
  assert.ok(isHeld(p, 'bố'))
  assert.deepEqual(dueWords(p, day(2, 9)), [])
  p = recall(p, 'bố', false, day(3))
  assert.ok(!isHeld(p, 'bố'))
  assert.deepEqual(dueWords(p, day(4)), ['bố'])
})

test('extra practice does not delay the next check', () => {
  let p = learn(emptyProgress(), 'bố', day(1))
  for (let i = 0; i < 5; i++) p = recall(p, 'bố', true, day(1, 13))
  assert.deepEqual(dueWords(p, day(2)), ['bố'])
})

test('80 % of the words open the pattern, the pattern opens the next words', () => {
  const [r1] = c1.rounds
  const words = r1.words.map((w) => w.vi)
  let p = learnAll(emptyProgress(), words.slice(0, 8), day(1))
  assert.equal(patternGate(p, r1).open, false)
  assert.equal(patternGate(p, r1).missing?.length, 3)
  p = learn(p, words[8], day(1))
  assert.equal(patternGate(p, r1).open, true)
  assert.equal(wordsGate(p, c1, 1).open, false)
  p = finishPattern(p, r1.id, 7, 10, [])
  assert.equal(wordsGate(p, c1, 1).open, false)
  p = finishPattern(p, r1.id, 8, 10, [])
  assert.equal(wordsGate(p, c1, 1).open, true)
})

test('the text needs all patterns and almost all of its words', () => {
  let p = c1.rounds.reduce((q, r) => finishPattern(q, r.id, 10, 10, []), emptyProgress())
  assert.equal(storyGate(p, c1).open, false)
  p = learnAll(p, chapterWords(c1).map((w) => w.vi), day(1))
  assert.equal(storyGate(p, c1).open, true)
})

test('chapter 2 needs the final check and a second day', () => {
  let p = learnAll(emptyProgress(), chapterWords(c1).map((w) => w.vi), day(1))
  p = c1.rounds.reduce((q, r) => finishPattern(q, r.id, 10, 10, []), p)
  assert.equal(chapterGate(p, 1).open, false)
  p = finishFinal(p, c1, 5, [], day(1))
  assert.equal(p.finals.c1.passed, false)
  p = finishFinal(p, c1, 6, [], day(1))
  assert.equal(chapterGate(p, 1).open, false)
  assert.match(chapterGate(p, 1).reason!, /another day/)
  p = chapterWords(c1).slice(0, 28).reduce((q, w) => recall(q, w.vi, true, day(2)), p)
  assert.equal(chapterGate(p, 1).open, true)
})

test('passing the final check first skips the chapter without a waiting day', () => {
  const p = finishFinal(emptyProgress(), c1, 6, [], day(1))
  assert.equal(chapterGate(p, 1).open, true)
  assert.equal(storyGate(p, c1).open, true)
  assert.equal(steps(p, c1).filter((s) => s.kind === 'words' && !s.done).length, 0)
  assert.ok(dueWords(p, day(20)).length === chapterWords(c1).length, 'skipped words still come up in review')
})

test('failing the final check first changes nothing else', () => {
  const p = finishFinal(emptyProgress(), c1, 3, [], day(1))
  assert.deepEqual(p.words, {})
  assert.equal(nextStep(p, c1)?.kind, 'toneIntro')
})

test('unlocking everything opens chapter 2', () => {
  const p = emptyProgress()
  p.settings.unlockAll = true
  assert.equal(chapterGate(p, 1).open, true)
  assert.ok(steps(p, c2).every((s) => s.gate.open))
})

test('progress survives saving and loading, other files are refused', () => {
  const p = learn(emptyProgress(), 'bố', day(1))
  const q = readProgress(JSON.parse(JSON.stringify(p)))!
  assert.deepEqual(dueWords(q, day(2)), ['bố'])
  assert.ok(isHeld(recall(q, 'bố', true, day(2)), 'bố'))
  for (const bad of [null, 1, {}, { version: 2, words: {} }, []]) assert.equal(readProgress(bad), null)
})
