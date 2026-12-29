import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ROUNDS } from '../src/content/index'
import { emptyProgress, unusedWords, type Progress } from '../src/lib/progress'
import { seeded } from '../src/lib/random'
import { setsForTones, spotSession, toneQuestions, TONE_SETS, type Exercise } from '../src/lib/session'
import { diagnose, openSpots, sentencesFor } from '../src/lib/spots'
import { study, studyTone } from '../src/lib/study'
import { toneOf } from '../src/lib/vi'

const day = (n: number) => new Date(2027, 0, n, 12)
const items = ROUNDS.flatMap((r) => r.pattern.items.map((item) => ({ item, topicId: r.id })))
const find = (vi: string) => items.find((x) => x.item.vi === vi)!
const say = (vi: string): Exercise => ({ type: 'say', ...find(vi), tiles: [] })
const wrong = (p: Progress, vi: string, given: string, d = day(1)) => study(p, say(vi), { right: false, given }, d)
const right = (p: Progress, vi: string, d = day(1)) => study(p, say(vi), { right: true, given: vi }, d)

test('tells the kinds of mistakes apart', () => {
  const key = (vi: string, given: string) => diagnose(find(vi).item, given, find(vi).topicId)?.key
  assert.equal(key('Con chào mẹ ạ.', 'Cháu chào mẹ ạ'), 'self:con')
  assert.equal(key('Con chưa ăn cơm ạ.', 'Con ăn chưa cơm ạ'), 'order:c2r3')
  assert.equal(key('Con chào mẹ ạ.', 'Con chào mẹ'), 'polite:ạ')
  assert.equal(key('Con ăn cơm rồi ạ.', 'Con ăn cơm chưa ạ'), 'swap:chưa|rồi')
  assert.equal(key('Con ăn cơm rồi ạ.', 'mẹ nấu'), undefined, 'too different to say')
})

test('one slip is no weak spot, two are', () => {
  let p = wrong(emptyProgress(), 'Con chưa ăn cơm ạ.', 'Con ăn chưa cơm ạ')
  assert.equal(openSpots(p).length, 0)
  p = wrong(p, 'Con chưa ăn cơm ạ.', 'Con ăn chưa cơm ạ')
  assert.deepEqual(openSpots(p).map((s) => [s.key, s.spot.bad, s.spot.good]), [['order:c2r3', 'ăn chưa', 'chưa ăn']])
})

test('three good days clear a line, three good answers on one day do not', () => {
  let p = wrong(wrong(emptyProgress(), 'Con chào mẹ ạ.', 'Cháu chào mẹ ạ'), 'Con chào bố ạ.', 'Cháu chào bố ạ')
  for (let i = 0; i < 3; i++) p = right(p, 'Con chào mẹ ạ.', day(1))
  assert.equal(openSpots(p).length, 1)
  p = right(p, 'Con chào bố ạ.', day(2))
  assert.equal(openSpots(p).length, 1)
  p = right(p, 'Con chào mẹ ạ.', day(3))
  assert.equal(openSpots(p).length, 0)
})

test('a new mistake starts the good days over', () => {
  let p = wrong(wrong(emptyProgress(), 'Con chào mẹ ạ.', 'Cháu chào mẹ ạ'), 'Con chào bố ạ.', 'Cháu chào bố ạ')
  p = right(right(p, 'Con chào mẹ ạ.', day(1)), 'Con chào mẹ ạ.', day(2))
  p = wrong(p, 'Con chào mẹ ạ.', 'Cháu chào mẹ ạ', day(3))
  p = right(p, 'Con chào mẹ ạ.', day(3))
  assert.equal(openSpots(p).length, 1)
})

test('right sentences use up words, wrong ones do not', () => {
  const words = Object.fromEntries(['con', 'chào', 'mẹ', 'ạ'].map((w) => [w, { seen: true, streak: 2, secureOn: '2027-01-01' }]))
  const p = { ...emptyProgress(), words }
  assert.equal(unusedWords(wrong(p, 'Con chào mẹ ạ.', 'Cháu chào mẹ ạ')).length, 4)
  assert.equal(unusedWords(right(p, 'Con chào mẹ ạ.')).length, 0)
})

test('every kind of weak spot has sentences to practise', () => {
  let p = emptyProgress()
  p = wrong(p, 'Con chào mẹ ạ.', 'Cháu chào mẹ ạ')
  p = wrong(p, 'Con chưa ăn cơm ạ.', 'Con ăn chưa cơm ạ')
  p = wrong(p, 'Con chào mẹ ạ.', 'Con chào mẹ')
  p = wrong(p, 'Con ăn cơm rồi ạ.', 'Con ăn cơm chưa ạ')
  for (const [key, spot] of Object.entries(p.spots)) {
    assert.ok(sentencesFor(key, spot).length >= 5, key)
    for (let s = 0; s < 10; s++) {
      const e = spotSession(key, spot, seeded(s))
      assert.equal(e.length, 5, key)
      assert.equal(new Set(e.map((x) => x.type !== 'family' && x.item.vi)).size, 5)
    }
  }
})

test('tone mix-ups are found and practised with the right pairs', () => {
  const set = TONE_SETS.find((s) => s.some((w) => w.vi === 'cỗ'))!
  const q = { set, answer: set.find((w) => w.vi === 'cỗ')!, voice: 'm' as const }
  let p = studyTone(emptyProgress(), q, 'cổ', day(1))
  p = studyTone(p, q, 'cổ', day(1))
  assert.deepEqual(openSpots(p).map((s) => s.key), ['tone:hoi|nga'])
  for (const s of setsForTones('tone:hoi|nga')) assert.deepEqual(new Set(s.map((w) => toneOf(w.vi))), new Set(['hoi', 'nga']))
  for (let d = 1; d <= 3; d++) p = studyTone(p, q, 'cỗ', day(d))
  assert.equal(openSpots(p).length, 0)
})

test('tone training asks as many questions as promised and never the same twice in a row', () => {
  for (let s = 0; s < 20; s++) {
    for (const n of [6, 12]) {
      const q = toneQuestions(TONE_SETS.slice(0, n === 6 ? 1 : 9), n, seeded(s))
      assert.equal(q.length, n)
      assert.ok(q.every((x, i) => !i || x.answer !== q[i - 1].answer))
      assert.ok(q.every((x) => x.set.includes(x.answer)))
    }
  }
})
