import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAPTERS } from '../src/content/index'
import { decisive, point, type Span } from '../src/lib/scene'

const marked = (text: string, spans: Span[]) => spans.map(([a, b]) => text.slice(a, b))
const who = (text: string) => marked(text, decisive(text))

test('marks who the other person is', () => {
  assert.deepEqual(who('Lan, a little older than you, asks how your son is doing at school.'), ['a little older than you,'])
  assert.deepEqual(who("You ask your father's younger brother."), ["your father's younger brother."])
  assert.deepEqual(who('You talk to someone you call chú.'), ['you call chú.'])
  assert.deepEqual(who('Hoa is your mother’s older sister. You tell your husband about her.'), ['your mother’s older sister.', 'your husband'])
  assert.deepEqual(who('You have not eaten yet.'), [])
})

test('marks who the learner is, when that matters', () => {
  assert.deepEqual(who('You are a woman. A boy a little younger than you is ready to leave, but you are not.'), ['a woman.', 'a little younger than you'])
  assert.deepEqual(who('You are a mother. Your daughter runs straight to the sweets.'), ['a mother.', 'Your daughter'])
})

test('works in German too', () => {
  assert.deepEqual(who('Du begrüßt Minh, einen Mann, der etwas älter ist als du.'), ['etwas älter ist als du.'])
  assert.deepEqual(who('Du fragst die jüngere Schwester deines Vaters.'), ['die jüngere Schwester deines Vaters.'])
  assert.deepEqual(who('Du redest mit jemandem, den du chú nennst.'), ['den du chú nennst.'])
})

test('marks what an instruction is about', () => {
  for (const [text, want] of [
    ['Make it negative.', 'negative.'],
    ['Turn it into a polite question.', 'polite question.'],
    ['You have just noticed it. Turn it into a surprised question.', 'surprised question.'],
    ['Mach daraus eine höfliche Frage.', 'höfliche Frage.'],
  ]) assert.deepEqual(marked(text, point(text)), [want])
})

const items = CHAPTERS.flatMap((c) => [...c.rounds.flatMap((r) => r.pattern.items), ...c.finals, ...c.story.swap.items, ...(c.talk?.turns.map((t) => t.you) ?? [])])

test('no situation that names an age or a form of address stays without a mark', () => {
  const plain = items.filter((i) => /(older|younger) than you|you call (?:anh|chị|em|cô|chú|bác|ông|bà)/.test(i.ask) && !decisive(i.ask).length)
  assert.deepEqual(plain.map((i) => i.ask), [])
})

test('at most two places are marked, one after the other', () => {
  for (const { ask } of items) {
    const spans = decisive(ask)
    assert.ok(spans.length <= 2, ask)
    spans.forEach(([a, b], i) => assert.ok(a < b && b <= ask.length && (!i || a >= spans[i - 1][1]), ask))
  }
  const some = items.filter((i) => decisive(i.ask).length).length / items.length
  assert.ok(some > 0.88, `only ${Math.round(some * 100)} of 100 situations have a mark`)
})
