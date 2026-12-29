import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ROUNDS } from '../src/content/index'
import { closest, correct, reason } from '../src/lib/correct'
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
