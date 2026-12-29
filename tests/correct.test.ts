import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ROUNDS } from '../src/content/index'
import { accentMistakes, accentReason, accentsAmong, closest, correct, reason, sharedLetter } from '../src/lib/correct'
import { tokens } from '../src/lib/vi'

test('one word in the wrong place gets an arrow', () => {
  assert.deepEqual(correct('con ăn chưa cơm ạ', 'Con chưa ăn cơm ạ.'), { struck: [2], move: { from: 2, to: 1 } })
})

test('a wrong word is crossed out, the others stay', () => {
  assert.deepEqual(correct('cháu chào mẹ ạ', 'Con chào mẹ ạ.').struck, [0])
})

test('a missing word crosses out nothing', () => {
  assert.deepEqual(correct('con chào mẹ', 'Con chào mẹ ạ.'), { struck: [] })
})

test('the closest accepted sentence is shown', () => {
  assert.equal(closest('mẹ có khỏe không', ['Con chào mẹ ạ.', 'Mẹ có khỏe không ạ?']), 'Mẹ có khỏe không ạ?')
})

test('moving the word along the arrow gives the right sentence', () => {
  for (const item of ROUNDS.flatMap((r) => r.pattern.items)) {
    const right = tokens(item.vi)
    for (let i = 0; i + 1 < right.length; i++) {
      const wrong = [...right]
      ;[wrong[i], wrong[i + 1]] = [wrong[i + 1], wrong[i]]
      if (wrong.join() === right.join()) continue
      const { move } = correct(wrong.join(' '), item.vi)
      assert.ok(move, `${wrong.join(' ')}: no arrow`)
      const word = wrong[move.from]
      const out = wrong.flatMap((w, k) => [...(k === move.to ? [word] : []), ...(k === move.from ? [] : [w])])
      if (move.to === wrong.length) out.push(word)
      assert.deepEqual(out, right, item.vi)
    }
  }
})

test('a wrong answer always gets a reason', () => {
  for (const item of ROUNDS.flatMap((r) => r.pattern.items)) if (item.wrong) assert.ok(reason(item, item.wrong.vi).length > 5, item.vi)
})

test('wrong accents are found where they are', () => {
  assert.deepEqual(accentMistakes('Đây có phải la chú Hùng không ạ?', 'Đây có phải là chú Hùng không ạ?'), [{ at: 3, given: 'la', right: 'là' }])
  assert.deepEqual(accentMistakes('Con chào mẹ ạ', 'Con chào mẹ ạ.'), [])
  assert.deepEqual(accentMistakes('me co khoe', 'mẹ có khỏe').map((m) => m.at), [0, 1, 2])
})

test('two spellings of a letter keep what they share', () => {
  const cases: [string, string, string][] = [['a', 'à', 'a'], ['ố', 'ổ', 'ô'], ['â', 'ă', 'a'], ['é', 'ẹ', 'e'], ['đ', 'd', 'd'], ['D', 'đ', 'D'], ['ữ', 'ư', 'ư'], ['Ơ', 'ờ', 'Ơ'], ['m', 'm', 'm']]
  for (const [a, b, want] of cases) assert.equal(sharedLetter(a, b), want, a + b)
})

test('the reason names the word', () => {
  const why = (a: string, b: string) => accentReason(accentMistakes(a, b))
  assert.equal(why('la', 'là'), '**là** has the tone **huyền**: low, gently falling.')
  assert.equal(why('com', 'cơm'), 'It is **cơm**, not **com**.')
  assert.equal(why('la chu khong', 'là chú không'), 'Look at the accents of **là**, **chú** and **không**.')
})

test('next to a wrong word, a missing accent is still only an accent', () => {
  assert.deepEqual(accentsAmong('Đây có phải la chú Hùng không ạ?', 'Đây có phải là bác Hùng không ạ?'), [{ at: 3, given: 'la', right: 'là' }])
  assert.deepEqual(accentsAmong('Con chao mẹ', 'Con chào mẹ ạ.'), [{ at: 1, given: 'chao', right: 'chào' }])
  assert.deepEqual(accentsAmong('Cháu chào mẹ ạ', 'Con chào mẹ ạ.'), [])
})
