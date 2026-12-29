import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boxesFor, place, slotAt } from '../src/lib/place'

test('all words on a line keep the same space, and every line starts at the edge', () => {
  const widths = [40, 21, 33, 52, 28, 47, 60, 19]
  const spots = place(widths, 12, 8)
  spots.forEach((s, i) => {
    if (i && s.row === spots[i - 1].row) assert.equal(s.x - (spots[i - 1].x + widths[i - 1]), 12)
    else assert.equal(s.x, 0)
    assert.ok(s.x + widths[i] <= 8 * 24)
  })
  assert.ok(spots.at(-1)!.row > 0)
})

test('a wrong answer colours its box red, also when a box stands for two', () => {
  assert.deepEqual(boxesFor([true, false], 4, 4), ['right', 'wrong', undefined, undefined])
  assert.deepEqual(boxesFor([], 3, 3), [undefined, undefined, undefined])
  assert.deepEqual(boxesFor([false], 12, 10).slice(0, 2), ['wrong', undefined])
  assert.deepEqual(boxesFor([true, false], 12, 10).slice(0, 2), ['wrong', undefined])
  assert.equal(boxesFor(Array(11).fill(true), 12, 10).at(-1), undefined, 'not full before the last answer')
  const ten = [true, true, true, true, true, true, true, true, true, false]
  assert.deepEqual(boxesFor(ten, 10, 9).at(-1), 'wrong')
  for (let n = 5; n <= 10; n++)
    for (let wrong = 0; wrong < 10; wrong++) {
      const boxes = boxesFor(ten.map((_, i) => i !== wrong), 10, n)
      assert.equal(boxes.filter((b) => b === 'wrong').length, 1)
      assert.ok(boxes.every(Boolean))
    }
})

test('a slip goes between the two it is held over, also in the second row', () => {
  const line = [{ x: 20, row: 0 }, { x: 70, row: 0 }, { x: 130, row: 0 }, { x: 25, row: 1 }]
  assert.equal(slotAt([], 50, 0), 0)
  assert.equal(slotAt(line, 5, 0), 0)
  assert.equal(slotAt(line, 100, 0), 2)
  assert.equal(slotAt(line, 300, 0), 3)
  assert.equal(slotAt(line, 5, 1), 3)
  assert.equal(slotAt(line, 90, 1), 4)
})
