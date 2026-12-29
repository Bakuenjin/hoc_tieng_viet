import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAPTERS, chapterWords } from '../src/content/index'
import { dueWords, emptyProgress, finishDrill, finishTest, isHeld, isSecure, mood, readable, readProgress, recall, recordDrill, topic, type Progress } from '../src/lib/progress'

const day = (n: number, h = 12) => new Date(2027, 0, n, h)
const learn = (p: Progress, vi: string, d: Date) => recall(recall(p, vi, true, d), vi, true, d)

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

test('a topic is finished with the last part of its lesson, and can turn shaky later', () => {
  const all = ['gap', 'spot', 'say'] as const
  let p = emptyProgress()
  assert.equal(mood(p, 'c1r1'), 'new')
  for (let i = 0; i < 12; i++) p = recordDrill(p, 'c1r1', 'gap', true)
  assert.deepEqual(topic(p, 'c1r1').drills.gap, [true, true, true, true, true], 'keeps the last five')
  p = finishDrill(finishDrill(p, 'c1r1', 'gap', [...all]), 'c1r1', 'say', [...all])
  assert.equal(mood(p, 'c1r1'), 'started', 'one part is missing')
  p = finishDrill(p, 'c1r1', 'spot', [...all])
  assert.equal(mood(p, 'c1r1'), 'works')
  for (const d of all) for (let i = 0; i < 4; i++) p = recordDrill(p, 'c1r1', d, false)
  assert.equal(mood(p, 'c1r1'), 'shaky')
  assert.ok(topic(p, 'c1r1').passed, 'but it never closes again')
})

test('passing the test counts the chapter as known, failing changes nothing', () => {
  const [c1] = CHAPTERS
  const failed = finishTest(emptyProgress(), c1, 3, [], day(1))
  assert.deepEqual(failed.words, {})
  const p = finishTest(emptyProgress(), c1, 6, [], day(1))
  assert.equal(readable(p, c1), 1)
  assert.ok(c1.rounds.every((r) => mood(p, r.id) === 'works'))
  assert.equal(dueWords(p, day(20)).length, chapterWords(c1).length, 'skipped words still come up later')
})

test('progress survives saving and loading, other files are refused', () => {
  const p = learn(emptyProgress(), 'bố', day(1))
  const q = readProgress(JSON.parse(JSON.stringify(p)))!
  assert.deepEqual(dueWords(q, day(2)), ['bố'])
  assert.ok(isHeld(recall(q, 'bố', true, day(2)), 'bố'))
  for (const bad of [null, 1, {}, { version: 1, words: {} }, []]) assert.equal(readProgress(bad), null)
})
