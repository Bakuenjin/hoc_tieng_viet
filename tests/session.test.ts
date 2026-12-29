import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAPTERS, ROUNDS, vocabularyUpTo } from '../src/content/index'
import { SELVES } from '../src/content/people'
import type { Item } from '../src/content/types'
import { seeded } from '../src/lib/random'
import { accepts, afterAnswer, askingFor, drillSession, drillsOf, gapCue, gapsOf, mistakesOf, mixSession, otherMeanings, reviewSession, spellingOptions, spoiledBy, spotCue, testSession, tilesFor, wordQueue, type Exercise, type WordCard } from '../src/lib/session'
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
        if (e.type === 'mean' || e.type === 'reply') assert.equal(new Set(e.options).size, 3, `${r.id} ${e.type}: ${e.item.vi}`)
        const right = e.type === 'gap' ? tokens(e.item.vi)[e.item.gap!.at] : e.type === 'who' ? e.item.who! : e.type === 'family' ? (e.ask === 'them' ? e.node.vi : e.node.self) : null
        if (right === null || !('options' in e)) continue
        assert.equal(e.options.filter((o) => o === right).length, 1)
        assert.equal(new Set(e.options).size, e.options.length)
      }
})

test('the tiles can always build the sentence, and the others are known words that make one think', () => {
  for (const c of CHAPTERS)
    for (const r of c.rounds) {
      const known = vocabularyUpTo(r).map((w) => w.vi)
      for (const i of r.pattern.items) {
        const tiles = tilesFor(i, known, seeded(7))
        for (const w of tokens(i.vi)) {
          const k = tiles.indexOf(w)
          assert.ok(k >= 0, `${i.vi}: ${w} missing`)
          tiles.splice(k, 1)
        }
        assert.ok(tiles.length >= 3 && tiles.length <= 4, `${i.vi}: ${tiles}`)
        assert.equal(new Set(tiles).size, tiles.length)
        assert.ok(tiles.every((t) => known.includes(t)), `${tiles}`)
        for (const answer of [i.vi, ...(i.alt ?? [])]) assert.ok(accepts(i, tokens(answer).join(' ')))
      }
    }
})

test('the test shows seven different sentences and new ones on the second try', () => {
  for (const c of CHAPTERS) {
    const a = testSession(c, [], 7, seeded(1)).flatMap((e) => (e.type === 'say' ? [e.item.vi] : []))
    const b = testSession(c, a, 7, seeded(2)).flatMap((e) => (e.type === 'say' ? [e.item.vi] : []))
    assert.equal(new Set(a).size, 7)
    assert.equal(b.filter((v) => !a.includes(v)).length, Math.min(7, c.finals.length - 7))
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

const everyItem = ROUNDS.flatMap((r) => r.pattern.items)

test('a gap says either the situation or the meaning, whatever decides the answer', () => {
  for (const i of everyItem)
    for (const gap of gapsOf(i)) {
      const word = tokens(i.vi)[gap.at]
      const cue = gapCue(askingFor(i, gap))
      assert.equal(cue, gap.by || gap.options.every((o) => SELVES.includes(o)) || word === 'các' ? i.ask : i.en, i.vi)
      assert.ok(!new RegExp(`call ${word}\\b`).test(cue), `${cue} gives away ${word}`)
    }
})

test('the situation is shown for every mistake in a sentence about people, so it gives nothing away', () => {
  for (const i of everyItem) {
    const cues = new Set(mistakesOf(i).map((wrong) => spotCue(spoiledBy(i, wrong))))
    assert.ok(cues.size <= 1, i.vi)
    for (const m of mistakesOf(i)) if (m.by === 'ask') assert.equal(spotCue(spoiledBy(i, m)), i.ask)
  }
})

/** How many of these answers someone gets right who always does the same. */
const lazy = (answers: string[]) => Math.max(...[...new Set(answers)].map((a) => answers.filter((x) => x === a).length))

test('nobody gets through a drill by always doing the same', () => {
  for (const r of ROUNDS)
    for (const drill of ['gap', 'spot'] as const) {
      if (!drillsOf(r).includes(drill)) continue
      const worst = { word: 0, at: 0, why: 0 }
      for (let s = 0; s < 60; s++) {
        const list = drillSession(r, drill, [], seeded(s)) as { item: Item }[]
        assert.equal(list.length, 5)
        const x = list.map(({ item }) => (drill === 'gap' ? { word: tokens(item.vi)[item.gap!.at], ...item.gap! } : { word: tokens(item.wrong!.vi)[item.wrong!.at], ...item.wrong! }))
        worst.word = Math.max(worst.word, lazy(x.map((y) => y.word)))
        worst.at = Math.max(worst.at, lazy(x.map((y) => String(y.at))))
        worst.why = Math.max(worst.why, lazy(x.map((y) => y.why)))
      }
      assert.ok(worst.word <= 2 && worst.at <= 3 && worst.why <= 2, `${r.id} ${drill}: ${JSON.stringify(worst)}`)
    }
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

test('mixed practice reaches back: many topics, the shaky ones for sure, several kinds of exercise', () => {
  const shaky = ROUNDS[0].id
  for (let s = 0; s < 20; s++) {
    const e = reviewSession(ROUNDS, () => [], (id) => id === shaky, seeded(s))
    assert.equal(e.length, 10)
    const topics = new Set(e.map((x) => x.topicId))
    assert.ok(topics.size >= Math.min(9, ROUNDS.length), `${topics.size} topics`)
    assert.ok(topics.has(shaky))
    assert.ok(new Set(e.map((x) => x.type)).size >= 5)
  }
  assert.equal(reviewSession(ROUNDS.slice(0, 1), () => [], undefined, seeded(1)).length, 10)
  assert.deepEqual(reviewSession([], () => []), [])
})

test('what a sentence could mean as well is never a wrong choice', () => {
  const r = ROUNDS.find((x) => x.id === 'c9r3')!
  const i = r.pattern.items.find((x) => x.vi === 'Bao giờ anh về?')!
  assert.ok(r.pattern.items.some((x) => i.alsoMeans!.includes(x.en)))
  for (let s = 0; s < 60; s++) assert.ok(!otherMeanings(i, r, 2, seeded(s)).some((en) => i.alsoMeans!.includes(en)))
})
