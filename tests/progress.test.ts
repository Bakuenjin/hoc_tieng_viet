import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAPTERS, chapterWords, ROUNDS } from '../src/content/index'
import { dueWords, emptyProgress, finishTest, isHeld, isSecure, markUsed, mood, newWordsPaused, pageClosed, readable, readProgress, recall, recordDrill, RULES, topic, topicForUnused, unusedWords, type Progress } from '../src/lib/progress'
import { recommend } from '../src/lib/recommend'

const day = (n: number, h = 12) => new Date(2027, 0, n, h)
const learn = (p: Progress, vi: string, d: Date) => recall(recall(p, vi, true, d), vi, true, d)
const learnAll = (p: Progress, words: string[], d: Date) => words.reduce((q, w) => learn(q, w, d), p)
const page = (i: number) => ROUNDS[i].words.map((w) => w.vi)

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

test('new words pause at 15 learned words without a sentence, and only then', () => {
  let p = learnAll(emptyProgress(), page(0), day(1))
  assert.equal(newWordsPaused(p), false, 'one page alone never pauses')
  p = learnAll(p, page(1).slice(0, 4), day(1))
  assert.equal(unusedWords(p).length, RULES.unusedLimit)
  assert.equal(newWordsPaused(p), true)
  assert.equal(pageClosed(p, ROUNDS[2]), true)
  assert.equal(pageClosed(p, ROUNDS[1]), false, 'a started page stays open')
  p = markUsed(p, 'Con chào mẹ ạ.')
  assert.equal(newWordsPaused(p), false)
  assert.equal(pageClosed(p, ROUNDS[2]), false)
})

test('the pause points to the topic that uses most of the unused words', () => {
  const p = learnAll(emptyProgress(), [...page(0), ...page(1)], day(1))
  assert.equal(topicForUnused(p).id, 'c1r2')
})

test('a topic works after enough right answers in several kinds of exercise', () => {
  let p = emptyProgress()
  assert.equal(mood(p, 'c1r1'), 'new')
  for (let i = 0; i < 12; i++) p = recordDrill(p, 'c1r1', 'gap', true)
  assert.equal(mood(p, 'c1r1'), 'started', 'one kind of exercise is not enough')
  for (let i = 0; i < 4; i++) p = recordDrill(p, 'c1r1', 'say', true)
  p = recordDrill(p, 'c1r1', 'spot', true)
  assert.equal(mood(p, 'c1r1'), 'works')
  assert.deepEqual(topic(p, 'c1r1').drills.gap, [true, true, true, true, true], 'keeps the last five')
  for (const d of ['gap', 'say', 'spot'] as const) for (let i = 0; i < 4; i++) p = recordDrill(p, 'c1r1', d, false)
  assert.equal(mood(p, 'c1r1'), 'shaky')
})

test('passing the test counts the chapter as known, failing changes nothing', () => {
  const [c1] = CHAPTERS
  const failed = finishTest(emptyProgress(), c1, 3, [], day(1))
  assert.deepEqual(failed.words, {})
  const p = finishTest(emptyProgress(), c1, 6, [], day(1))
  assert.equal(readable(p, c1), 1)
  assert.equal(newWordsPaused(p), false)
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

test('there is always one suggestion, and it follows what the learner did', () => {
  let p = emptyProgress()
  assert.equal(recommend(p, day(1)).go, '#/run/words/c1r1')
  p = learnAll(p, page(0), day(1))
  assert.equal(recommend(p, day(1)).go, '#/run/grammar/c1r1/mix', 'words are there, grammar is next')
  assert.equal(recommend(p, day(2)).go, '#/run/refresh', 'the next day, words come first')
  p = learnAll(p, page(1), day(1))
  assert.match(recommend(p, day(1)).why, /never been in a sentence/)
  for (const r of ROUNDS) {
    p = learnAll(p, r.words.map((w) => w.vi), day(1))
    p = r.pattern.items.reduce((q, i) => markUsed(q, i.vi), p)
    for (const d of ['gap', 'say', 'spot'] as const) for (let i = 0; i < 5; i++) p = recordDrill(p, r.id, d, true)
  }
  assert.equal(recommend(p, day(1)).area, 'reading')
  for (const c of CHAPTERS) p = { ...p, stories: { ...p.stories, [c.id]: { questions: true } } }
  assert.equal(recommend(p, day(1)).go, '#/run/test/c1')
  for (const c of CHAPTERS) p = finishTest(p, c, 7, [], day(1))
  assert.equal(recommend(p, day(1)).area, 'tones')
})
