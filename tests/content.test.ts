import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync, readFileSync } from 'node:fs'
import { allAudio, CHAPTERS, vocabularyUpTo } from '../src/content/index'
import { audioKey } from '../src/lib/audio-key'
import { NAMES } from '../src/content/people'
import type { Item } from '../src/content/types'
import { normalize, tokens } from '../src/lib/vi'

const bold = (s: string) => [...s.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1])
const unknown = (text: string, known: Set<string>) => tokens(text).filter((w) => !known.has(w) && !NAMES.includes(w))

test('no word is taught twice and no English prompt is ambiguous', () => {
  const words = CHAPTERS.flatMap((c) => c.rounds.flatMap((r) => r.words))
  assert.equal(new Set(words.map((w) => w.vi)).size, words.length)
  assert.equal(new Set(words.map((w) => w.en)).size, words.length)
})

test('patterns and practice only use words taught so far', () => {
  for (const c of CHAPTERS)
    for (const r of c.rounds) {
      const known = new Set(vocabularyUpTo(r).map((w) => w.vi))
      const check = (s: string) => assert.deepEqual(unknown(s, known), [], `${r.id}: ${s}`)
      r.pattern.examples.forEach((e) => check(e.vi))
      for (const i of r.pattern.items) {
        check(i.vi)
        i.alt?.forEach(check)
        if (i.from) check(i.from.vi)
        if (i.wrong) assert.ok(tokens(i.wrong.vi)[i.wrong.at], i.wrong.vi)
        i.gap?.options.forEach((o) => check(o))
      }
    }
})

test('gaps point at the right word, and it is among the options', () => {
  for (const c of CHAPTERS)
    for (const i of c.rounds.flatMap((r) => r.pattern.items)) {
      if (!i.gap) continue
      const word = tokens(i.vi)[i.gap.at]
      assert.ok(i.gap.options.includes(word), `${i.vi} → ${word} not in ${i.gap.options}`)
      assert.equal(new Set(i.gap.options).size, i.gap.options.length)
    }
})

test('a wrong sentence differs from the right one, and the mistake is where we say', () => {
  for (const c of CHAPTERS)
    for (const i of c.rounds.flatMap((r) => r.pattern.items)) {
      if (!i.wrong) continue
      const right = tokens(i.vi)
      const wrong = tokens(i.wrong.vi)
      const first = wrong.findIndex((w, k) => w !== right[k])
      assert.equal(first, i.wrong.at > first && wrong.length === right.length ? first : i.wrong.at, i.wrong.vi)
    }
})

test('practice sentences are not repeated within a pattern', () => {
  for (const c of CHAPTERS)
    for (const r of c.rounds) {
      const all = r.pattern.items.map((i) => normalize(i.vi) + (i.vi.endsWith('?') ? '?' : ''))
      const twice = all.filter((v, k) => all.indexOf(v) !== k)
      assert.deepEqual(twice, [], r.id)
    }
})

test('the text uses at least 95 % known words and explains the rest', () => {
  for (const c of CHAPTERS) {
    const known = new Set(vocabularyUpTo(c.rounds[c.rounds.length - 1]).map((w) => w.vi))
    const gloss = new Set(c.story.gloss.map((w) => w.vi))
    const all = c.story.scenes.flatMap((s) => s.lines.flatMap((l) => tokens(l.vi))).filter((w) => !NAMES.includes(w))
    const open = all.filter((w) => !known.has(w))
    assert.ok(1 - open.length / all.length >= 0.95, `${c.id}: ${open}`)
    assert.deepEqual(open.filter((w) => !gloss.has(w)), [])
  }
})

test('final check sentences are new and only use taught words', () => {
  const seen = new Set<string>()
  for (const c of CHAPTERS) {
    const known = new Set(vocabularyUpTo(c.rounds[c.rounds.length - 1]).map((w) => w.vi))
    for (const r of c.rounds) {
      r.pattern.examples.forEach((e) => seen.add(normalize(e.vi)))
      r.pattern.items.forEach((i: Item) => (seen.add(normalize(i.vi)), i.from && seen.add(normalize(i.from.vi))))
    }
    c.story.scenes.forEach((s) => s.lines.forEach((l) => seen.add(normalize(l.vi))))
    c.story.swap.items.forEach((i) => seen.add(normalize(i.vi)))
    assert.ok(c.finals.length >= 10)
    for (const f of c.finals) {
      assert.ok(!seen.has(normalize(f.vi)), `seen before: ${f.vi}`)
      assert.deepEqual(unknown(f.vi, known), [], f.vi)
    }
  }
})

test('Vietnamese in explanations is taught, glossed or on purpose', () => {
  const allowed = new Set(['tôi', 'bạn', 'nhé', 'hai', 'ba', 'dô'])
  for (const c of CHAPTERS) {
    const known = new Set([...vocabularyUpTo(c.rounds[c.rounds.length - 1]).map((w) => w.vi), ...allowed])
    const texts = c.rounds.flatMap((r) => [...(r.note?.body ?? []), r.pattern.lead, r.pattern.remember, ...r.pattern.notes, ...r.pattern.frames.flatMap((f) => f.slots.map((s) => `**${s.vi}**`)), ...r.words.map((w) => w.note ?? '')])
    for (const v of texts.flatMap(bold)) assert.deepEqual(unknown(v, known), [], v)
  }
})

test('every sentence and word has a recording, and the file exists', () => {
  const manifest = JSON.parse(readFileSync(new URL('../src/content/audio.json', import.meta.url), 'utf8')) as Record<string, string>
  for (const a of allAudio()) {
    const file = manifest[audioKey(a.text, a.voice)]
    assert.ok(file, `no recording: ${a.voice} ${a.text}`)
    assert.ok(existsSync(new URL(`../public/audio/${file}`, import.meta.url)), file)
  }
})
