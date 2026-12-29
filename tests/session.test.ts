import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAPTERS, ROUNDS, vocabularyUpTo } from '../src/content/index'
import { NAMES } from '../src/content/people'
import { seeded } from '../src/lib/random'
import { accepts, afterAnswer, drillSession, drillsOf, gapCue, mixSession, spellingOptions, spotCue, testSession, tilesFor, wordQueue, type Exercise, type WordCard } from '../src/lib/session'
import { normalize, plain, tokens } from '../src/lib/vi'

const sentences = (e: Exercise[]) => e.flatMap((x) => (x.type === 'family' ? [] : [x.item.vi]))

test('a mix has ten exercises and never repeats a sentence', () => {
  for (const r of ROUNDS)
    for (let s = 0; s < 40; s++) {
      const e = mixSession(r, [], seeded(s))
      assert.equal(e.length, 10, r.id)
      assert.equal(new Set(sentences(e)).size, sentences(e).length)
      assert.ok(new Set(e.map((x) => x.type)).size >= 4, `${r.id} is mixed`)
    }
})

test('every topic offers at least four kinds of exercise with five questions each', () => {
  for (const r of ROUNDS) {
    assert.ok(drillsOf(r).length >= 4, r.id)
    for (const d of drillsOf(r)) {
      const e = drillSession(r, d, [], seeded(1))
      assert.equal(e.length, 5, `${r.id} ${d}`)
      assert.ok(e.every((x) => x.type === d && x.topicId === r.id))
      assert.equal(new Set(sentences(e)).size, sentences(e).length)
    }
  }
})

test('unseen sentences come first', () => {
  for (const r of ROUNDS) {
    const first = sentences(drillSession(r, 'say', [], seeded(1)))
    const second = sentences(drillSession(r, 'say', first, seeded(2)))
    assert.deepEqual(second.filter((v) => first.includes(v)), [], r.id)
  }
})

test('choices contain the right answer exactly once', () => {
  for (const r of ROUNDS)
    for (let s = 0; s < 30; s++)
      for (const e of [...mixSession(r, [], seeded(s)), ...drillsOf(r).flatMap((d) => drillSession(r, d, [], seeded(s)))]) {
        const right = e.type === 'gap' ? tokens(e.item.vi)[e.item.gap!.at] : e.type === 'who' ? e.item.who! : e.type === 'family' ? (e.ask === 'them' ? e.node.vi : e.node.self) : null
        if (right === null || !('options' in e)) continue
        assert.equal(e.options.filter((o) => o === right).length, 1)
        assert.equal(new Set(e.options).size, e.options.length)
      }
})

test('the tiles can always build every accepted answer, and only use known words', () => {
  for (const c of CHAPTERS)
    for (const r of c.rounds) {
      const known = vocabularyUpTo(r).map((w) => w.vi)
      for (const i of r.pattern.items)
        for (const answer of [i.vi, ...(i.alt ?? [])]) {
          const tiles = tilesFor(i, known, seeded(7))
          for (const w of tokens(answer)) {
            const k = tiles.indexOf(w)
            assert.ok(k >= 0, `${answer}: ${w} missing`)
            tiles.splice(k, 1)
          }
          assert.ok(tiles.length >= 1, 'has distractors')
          assert.ok(tiles.every((t) => known.includes(t) || NAMES.includes(t)))
          assert.ok(accepts(i, tokens(answer).join(' ')))
        }
    }
})

test('the test shows seven different sentences and new ones on the second try', () => {
  for (const c of CHAPTERS) {
    const a = testSession(c, [], 7, seeded(1)).flatMap((e) => (e.type === 'say' ? [e.item.vi] : []))
    const b = testSession(c, a, 7, seeded(2)).flatMap((e) => (e.type === 'say' ? [e.item.vi] : []))
    assert.equal(new Set(a).size, 7)
    assert.equal(b.filter((v) => !a.includes(v)).length, c.finals.length - 7)
  }
})

test('spelling choices contain the word once and share its letters', () => {
  for (const c of CHAPTERS)
    for (const r of c.rounds) {
      for (const w of r.words) {
        const o = spellingOptions(w.vi, seeded(3))
        assert.equal(o.filter((x) => normalize(x) === normalize(w.vi)).length, 1, w.vi)
        assert.ok(o.length >= 3 && o.length <= 4, `${w.vi}: ${o}`)
        assert.equal(new Set(o).size, o.length)
        assert.ok(o.every((x) => plain(x) === plain(w.vi)))
      }
    }
})

test('learning a round always ends with every word secure, even with mistakes', () => {
  for (const r of ROUNDS)
    for (let s = 0; s < 20; s++) {
      const rng = seeded(s)
      const streak = new Map<string, number>()
      const secure = new Set<string>()
      let q: WordCard[] = wordQueue(r.words, () => ({ seen: false, secure: false }), rng)
      let turns = 0
      while (q.length) {
        assert.ok(++turns < 400, 'ends')
        const c = q[0]
        const right = rng() > 0.3
        if (c.stage === 'write') streak.set(c.vi, right ? (streak.get(c.vi) ?? 0) + 1 : 0)
        if ((streak.get(c.vi) ?? 0) >= 2) secure.add(c.vi)
        q = afterAnswer(q, right, secure.has(c.vi))
      }
      assert.equal(secure.size, r.words.length, r.id)
    }
})

test('a gap says either the situation or the meaning, whatever decides the answer', () => {
  for (const i of ROUNDS.flatMap((r) => r.pattern.items)) {
    if (!i.gap) continue
    const self = i.gap.options.every((o) => ['con', 'cháu', 'em'].includes(o))
    assert.equal(gapCue(i), self || tokens(i.vi)[i.gap.at] === 'các' ? i.ask : i.en, i.vi)
  }
})

test('a mistake names the situation only when "I" is wrong', () => {
  for (const i of ROUNDS.flatMap((r) => r.pattern.items)) if (i.wrong) assert.equal(spotCue(i), /you call yourself/.test(i.wrong.why) ? i.ask : undefined, i.vi)
})

test('a transformation is clear without English: the same task and sentence never ask for two things', () => {
  const seen = new Map<string, string>()
  for (const i of ROUNDS.flatMap((r) => r.pattern.items)) {
    if (!i.from) continue
    const key = `${i.from.task} ${i.from.vi}`
    assert.ok(!seen.has(key) || seen.get(key) === i.vi, key)
    seen.set(key, i.vi)
  }
})
