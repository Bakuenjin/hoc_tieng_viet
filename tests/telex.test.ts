import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ALL_WORDS, CHAPTERS, ROUNDS } from '../src/content/index'
import { TONE_SETS } from '../src/lib/session'
import { fromVietnameseKeyboard, telex, telexAfter } from '../src/lib/telex'
import { normalize, plain, syllables, toneOf, withoutTone, type Tone } from '../src/lib/vi'

const type = (keys: string, text = '') => [...keys].reduce((t, k) => telex(t, t.length, k)?.text ?? t + k, text)

const TONE: Record<Tone, string> = { ngang: '', sac: 's', huyen: 'f', hoi: 'r', nga: 'x', nang: 'j' }
const SPELL: Record<string, string> = { â: 'aa', ê: 'ee', ô: 'oo', ă: 'aw', ơ: 'ow', ư: 'uw', đ: 'dd' }
/** The ways people really type a syllable: letter by letter, all marks at the end, or the tone right after the vowel. */
function ways(s: string): string[] {
  const tone = TONE[toneOf(s)]
  const list = [...withoutTone(s)]
  const spelled = list.map((c) => SPELL[c] ?? c)
  const vowel = list.findLastIndex((c) => /[aăâeêioôơuưy]/.test(c))
  const marks = list.map((c) => SPELL[c]?.[1] ?? '').join('').replace('ww', 'w')
  return [...new Set([spelled.join('') + tone, plain(s) + marks + tone, spelled.map((c, i) => c + (i === vowel ? tone : '')).join('')])]
}

const course = [
  ...ALL_WORDS.map((w) => w.vi),
  ...TONE_SETS.flat().map((w) => w.vi),
  ...ROUNDS.flatMap((r) => r.pattern.items.map((i) => i.vi)),
  ...CHAPTERS.flatMap((c) => [...c.finals.map((f) => f.vi), ...c.story.scenes.flatMap((s) => s.lines.map((l) => l.vi))]),
]
const more = 'người nước đường được Việt Nam tiếng nghiêng khuya rượu chuyện muốn giường giúp quyển thuở hoàng thoải mái những ngoằn phở bún chả trường buổi tối rưỡi hươu yêu uống ngủ quý thủy hòa gì già ưa ăn ở'

test('every syllable of the course can be typed, in every usual way', () => {
  for (const s of new Set([...course, more].flatMap(syllables))) for (const keys of ways(s)) assert.equal(type(keys), normalize(s), keys)
})

test('typing plain letters never changes anything', () => {
  for (const s of course) assert.equal(type(plain(s)), plain(s))
})

test('whole sentences, capitals and names', () => {
  assert.equal(type('Ddaay laf mej chaus aj.'), 'Đây là mẹ cháu ạ.')
  assert.equal(type('Em teen laf Tom aj.'), 'Em tên là Tom ạ.')
  assert.equal(type('DDAAY'), 'ĐÂY')
  assert.equal(type('hello Hoa'), 'hello Hoa')
  assert.equal(type('Em owr Berlin.'), 'Em ở Berlin.')
})

test('the same key twice takes the mark back', () => {
  const cases = { ass: 'as', aaa: 'aa', aww: 'aw', ddd: 'dd', xooong: 'xoong', mejz: 'me' }
  for (const [keys, want] of Object.entries(cases)) assert.equal(type(keys), want, keys)
})

test('works in the middle of a text and leaves the inside of a word alone', () => {
  assert.deepEqual(telex('con chao me', 8, 'f'), { text: 'con chào me', caret: 8 })
  assert.equal(telex('chao', 2, 's'), null)
  assert.equal(telex('me', 2, ' '), null)
  assert.equal(telex('me', 2, '1'), null)
})

test('a phone that hands over whole words gets the same letters', () => {
  assert.deepEqual(telexAfter('con chao', 'con chaof', 9), { text: 'con chào', caret: 8 })
  assert.deepEqual(telexAfter('con chao me', 'con chaof me', 9), { text: 'con chào me', caret: 8 })
  // Nothing to change, something removed, a whole word at once.
  assert.equal(telexAfter('con cha', 'con chao', 8), null)
  assert.equal(telexAfter('chaos', 'chao', 4), null)
  assert.equal(telexAfter('con', 'con chaof', 9), null)
})

test('a real Vietnamese keyboard is recognised, a German or French one is not', () => {
  for (const c of 'ạảắđơưếỹ') assert.ok(fromVietnameseKeyboard(c), c)
  for (const c of 'äöüßéèàâêô') assert.ok(!fromVietnameseKeyboard(c), c)
})
