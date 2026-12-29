import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync, readFileSync } from 'node:fs'
import { allAudio, CHAPTERS as ALL, vocabularyUpTo } from '../src/content/index'
import { problemsIn } from '../src/content/check'
import { REPLIED } from '../src/content/replies'
import { SYLLABUS } from '../src/content/syllabus'
import { audioKey } from '../src/lib/audio-key'
import { NAMES } from '../src/content/people'
import { judge } from '../src/lib/answer'
import { acceptedBy, gapsOf, mistakesOf } from '../src/lib/session'
import type { Item } from '../src/content/types'
import { normalize, tokens } from '../src/lib/vi'

/** The first two were written before there was a checker. All the others have to pass it, see src/content/check.ts. */
const CHAPTERS = ALL.slice(0, 2)

for (const c of ALL.slice(2)) test(`${c.title}: nothing for the checker to complain about`, () => assert.deepEqual(problemsIn(c), []))

test('the course follows its plan', () => {
  const rounds = ALL.slice(2).flatMap((c) => c.rounds)
  assert.deepEqual(rounds.map((r) => [r.id, r.title]), SYLLABUS.slice(0, rounds.length).map((r) => [r.id, r.title]))
})

const bold = (s: string) => [...s.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1])
const unknown = (text: string, known: Set<string>) => tokens(text).filter((w) => !known.has(w) && !NAMES.includes(w))

test('no word is taught twice and no English prompt is ambiguous', () => {
  const words = ALL.flatMap((c) => c.rounds.flatMap((r) => r.words))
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
        mistakesOf(i).forEach((m) => check(m.vi))
        gapsOf(i).forEach((g) => g.options.forEach((o) => check(o)))
      }
    }
})

const practice = CHAPTERS.flatMap((c) => c.rounds.flatMap((r) => r.pattern.items))

test('gaps point at the right word, and it is among the options', () => {
  for (const i of practice) {
    assert.equal(new Set(gapsOf(i).map((g) => g.at)).size, gapsOf(i).length, `${i.vi}: one gap per word`)
    for (const g of gapsOf(i)) {
      const word = tokens(i.vi)[g.at]
      assert.ok(g.options.includes(word), `${i.vi} → ${word} not in ${g.options}`)
      assert.equal(new Set(g.options).size, 3)
      assert.ok(g.why.length > 5 && !g.why.includes('undefined'), g.why)
    }
  }
})

test('no option fills a gap with another right sentence, unless the cue rules it out', () => {
  for (const i of practice)
    for (const g of gapsOf(i))
      for (const o of g.options) {
        const words = tokens(i.vi)
        if (o === words[g.at]) continue
        assert.equal(judge(words.with(g.at, o).join(' '), acceptedBy(i)), 'wrong', `${i.vi} with ${o}`)
      }
})

test('the reason for a mistake is about the words in it', () => {
  for (const i of practice)
    for (const m of mistakesOf(i)) {
      // **món này** counts as two words, and "có phải là ... không" as four.
      const named = [...m.why.matchAll(/\*\*(.+?)\*\*/g)].flatMap((x) => tokens(x[1]))
      const words = [...tokens(i.vi), ...tokens(m.vi)]
      assert.ok(named.includes(tokens(m.vi)[m.at]) || named.includes(tokens(i.vi)[m.at]), `${m.vi}: ${m.why}`)
      assert.ok(named.some((w) => words.includes(w)), m.why)
    }
})

test('a wrong sentence is really wrong, and the mistake is where we say', () => {
  for (const i of practice) {
    assert.equal(new Set(mistakesOf(i).map((m) => m.vi)).size, mistakesOf(i).length, i.vi)
    for (const m of mistakesOf(i)) {
      const [right, wrong] = [tokens(i.vi), tokens(m.vi)]
      assert.equal(judge(m.vi, acceptedBy(i)), 'wrong', m.vi)
      assert.ok(wrong[m.at], m.vi)
      assert.match(m.vi, /^\p{Lu}.*[.?!]$/u, m.vi)
      assert.ok(!m.why.includes('undefined'), m.why)
      // Taking the word away or putting it somewhere else has to repair the sentence, or another word belongs there.
      const without = wrong.toSpliced(m.at, 1)
      const repaired = without.join(' ') === right.join(' ') || right.some((_, k) => without.toSpliced(k, 0, wrong[m.at]).join(' ') === right.join(' ')) || (wrong.length === right.length && wrong.with(m.at, right[m.at]).join(' ') === right.join(' '))
      const changed = (m.also ?? []).some((a) => wrong.with(m.at, wrong[a]).with(a, wrong[m.at]).join(' ') === right.join(' '))
      assert.ok(repaired || changed, `${m.vi} → ${i.vi}`)
      for (const a of m.also ?? []) assert.ok(wrong[a] && a !== m.at, m.vi)
    }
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
    assert.ok(existsSync(new URL(`../public/audio/${file.split('?')[0]}`, import.meta.url)), file)
  }
})

test('answers in the first two chapters: every one is used, and the others do not fit', () => {
  const used = practice.filter((i) => i.reply)
  assert.deepEqual(REPLIED.filter((vi) => !used.some((i) => i.vi === vi)), [])
  for (const c of CHAPTERS)
    for (const r of c.rounds) {
      const known = new Set(vocabularyUpTo(r).map((w) => w.vi))
      for (const i of r.pattern.items) {
        if (!i.reply) continue
        for (const s of [i.reply.to.vi, ...i.reply.not]) assert.deepEqual(unknown(s, known), [], s)
        for (const n of i.reply.not) assert.equal(judge(n, acceptedBy(i)), 'wrong', n)
      }
    }
})
