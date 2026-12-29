import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAPTERS, vocabularyUpTo } from '../src/content/index'
import { NAMES } from '../src/content/people'
import { seeded } from '../src/lib/random'
import { accepts, afterAnswer, finalSession, patternSession, spellingOptions, tilesFor, wordQueue, type Card } from '../src/lib/session'
import { normalize, plain, tokens } from '../src/lib/vi'

const rounds = CHAPTERS.flatMap((c) => c.rounds)

test('a practice session has ten exercises and never repeats a sentence', () => {
  for (const r of rounds)
    for (let s = 0; s < 40; s++) {
      const e = patternSession(r, [], seeded(s))
      assert.equal(e.length, 10, r.id)
      const v = e.flatMap((x) => (x.type === 'family' ? [] : [x.item.vi]))
      assert.equal(new Set(v).size, v.length)
      assert.ok(e.filter((x) => x.type === 'build').length >= 4, `${r.id} builds enough`)
    }
})

test('unseen sentences come first', () => {
  for (const r of rounds) {
    const first = patternSession(r, [], seeded(1)).flatMap((x) => (x.type === 'family' ? [] : [x.item.vi]))
    const second = patternSession(r, first, seeded(2)).flatMap((x) => (x.type === 'family' ? [] : [x.item.vi]))
    const again = second.filter((v) => first.includes(v)).length
    const left = r.pattern.items.length - first.length
    assert.ok(again <= Math.max(3, second.length - left + 2), `${r.id}: ${again} repeated`)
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

test('the final check shows seven different sentences and new ones on the second try', () => {
  for (const c of CHAPTERS) {
    const a = finalSession(c, [], 7, seeded(1)).flatMap((e) => (e.type === 'build' ? [e.item.vi] : []))
    const b = finalSession(c, a, 7, seeded(2)).flatMap((e) => (e.type === 'build' ? [e.item.vi] : []))
    assert.equal(new Set(a).size, 7)
    assert.equal(b.filter((v) => !a.includes(v)).length, c.finals.length - 7)
  }
})

test('spelling choices contain the word once and share its letters', () => {
  for (const c of CHAPTERS)
    for (const r of c.rounds) {
      const known = vocabularyUpTo(r).map((w) => w.vi)
      for (const w of r.words) {
        const o = spellingOptions(w.vi, known, seeded(3))
        assert.equal(o.filter((x) => normalize(x) === normalize(w.vi)).length, 1, w.vi)
        assert.ok(o.length >= 3 && o.length <= 4, `${w.vi}: ${o}`)
        assert.equal(new Set(o).size, o.length)
        assert.ok(o.every((x) => plain(x) === plain(w.vi)))
      }
    }
})

test('learning a round always ends with every word secure, even with mistakes', () => {
  for (const r of rounds)
    for (let s = 0; s < 20; s++) {
      const rng = seeded(s)
      const streak = new Map<string, number>()
      const secure = new Set<string>()
      let q: Card[] = wordQueue(r.words, () => ({ seen: false, secure: false }), rng)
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
