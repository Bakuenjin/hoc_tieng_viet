import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { problemsIn } from '../src/content/check'
import { CHAPTERS } from '../src/content/index'
import type { Chapter } from '../src/content/types'
import { GERMAN, translate } from '../src/de/course'
import { SHARED } from '../src/de/shared'
import { UI } from '../src/de/ui'
import { seeded } from '../src/lib/random'
import { drillsOf, otherMeanings } from '../src/lib/session'

const bold = (s: string) => [...s.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1])
const slots = (s: string) => [...new Set(s.match(/\{\d\}/g))].sort().join()
const translated = CHAPTERS.filter((c) => GERMAN[c.id])
/** A new object, because what was worked out for a lesson is remembered with it. */
const look = (c: Chapter) => ({
  drills: c.rounds.map((r) => drillsOf({ ...r })),
  choices: c.rounds.map((r) => r.pattern.items.filter((i) => otherMeanings(i, r, 2, seeded(1)).length < 2).map((i) => i.vi)),
  /** Without the English or German inside them, so that both can be compared. */
  problems: problemsIn(c).filter((p) => /lead to two sentences|same transformation|is accepted for|characters and runs off|longer than|hot slot/.test(p)).map((p) => `${p.split(':')[0]}: ${p.match(/two sentences|same transformation|is accepted for|characters and runs off|longer than|hot slot/)![0]}`),
})

// The course is translated in place, so English has to be looked at first.
const english = translated.map(look)
const { missing, unused } = translate(CHAPTERS)
const german = translated.map(look)

test('a chapter is either all German or all English', () => {
  assert.ok(translated.length >= 2)
  assert.deepEqual(missing, [], 'these have no German')
  assert.deepEqual(unused, [], 'these German texts belong to nothing')
})

test('the lessons have the same parts in both languages, so progress means the same', () => {
  assert.deepEqual(german.map((g) => g.drills), english.map((e) => e.drills))
})

test('German prompts are as clear as English ones', () => {
  for (const [i, c] of translated.entries()) {
    const worse = german[i].problems.filter((p) => !english[i].problems.includes(p))
    assert.deepEqual(worse, [], c.id)
    const fewer = german[i].choices.map((list, k) => list.filter((vi) => !english[i].choices[k].includes(vi)))
    assert.ok(fewer.every((list) => list.length <= 2), `${c.id}: too few clearly different meanings for ${fewer.flat().join(' ')}`)
  }
})

test('no two words of a lesson have the same German', () => {
  for (const c of translated) {
    const words = c.rounds.flatMap((r) => r.words.map((w) => w.en))
    assert.equal(new Set(words).size, words.length, c.id)
  }
})

test('explanations name the same Vietnamese words', () => {
  for (const [en, de] of [...Object.entries(SHARED), ...translated.flatMap((c) => Object.entries(GERMAN[c.id].texts))]) {
    for (const word of bold(en)) assert.ok(bold(de).includes(word), `**${word}** is missing in "${de}"`)
    assert.equal(de.split('**').length % 2, 1, `an open ** in "${de}"`)
  }
})

test('no English is left in the German', () => {
  const all = [...Object.values(UI), ...Object.values(SHARED), ...translated.flatMap((c) => [...Object.values(GERMAN[c.id].texts), ...Object.values(GERMAN[c.id].said)])]
  for (const de of all) assert.ok(!/\b(the|you|your|is|are|and|with|this|that|not|for)\b/i.test(de.replace(/\*\*.+?\*\*/g, '')), de)
  // German quotation marks, not English or typewriter ones.
  for (const de of all) assert.ok(!/"|“[^“„]*”/.test(de), de)
})

test('texts of the interface keep their places for numbers and names, and all of them are used', () => {
  const code = ['src/ui', 'src/ui/run', 'src/lib', 'src/content'].flatMap((d) => readdirSync(d).filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(`${d}/${f}`, 'utf8'))).join('\n').replaceAll('\\u00a0', '\u00a0')
  for (const [en, de] of Object.entries(UI)) {
    assert.equal(slots(de), slots(en), en)
    assert.ok(code.includes(`'${en}'`) || code.includes(`"${en}"`), `nothing says "${en}" any more`)
  }
})

test('nothing in the interface is written past the translation', () => {
  for (const d of ['src/ui', 'src/ui/run'])
    for (const f of readdirSync(d).filter((f) => f.endsWith('.tsx'))) {
      const code = readFileSync(`${d}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
      // Words between tags, or in an attribute that is shown or read out.
      const bare = [...code.matchAll(/>\s*([A-Z][a-z]+(?: [^<>{}]*)?)\s*<\//g), ...code.matchAll(/\b(?:label|caption|title|sub|name|state|text|aria-label|keep|drop|kicker)="([^"]+)"/g)].map((m) => m[1].trim())
      assert.deepEqual(bare.filter((b) => b !== 'Tiếng Việt' && !/^[a-z]+$/.test(b)), [], `${d}/${f}`)
    }
})
