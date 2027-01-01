import assert from 'node:assert/strict'
import { test } from 'node:test'
import { above, boxesFor, place, slotAt } from '../src/lib/place'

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

const word = (left: number, width: number, row = 0) => ({ left, width, row })

test('a missing word stands over its gap, the right one over the wrong one', () => {
  const gap = above([{}, { mark: 'added' }, {}], [word(0, 60), word(0, 20), word(72, 50)], 288, 8)
  assert.deepEqual(gap, [{ at: 1, left: 56, row: 0, hook: 66 }])
  const instead = above([{}, { mark: 'struck' }, { mark: 'added' }], [word(0, 60), word(72, 40), word(0, 60)], 288, 8)
  assert.equal(instead[0].left + 30, 92)
})

test('words above the line never touch and stay on the paper', () => {
  const words = [{ mark: 'added' }, {}, { mark: 'added' }, {}, { mark: 'added' }]
  const boxes = [word(0, 80), word(0, 20), word(0, 90), word(32, 30), word(0, 70)]
  const out = above(words, boxes, 288, 8).sort((a, b) => a.left - b.left)
  assert.ok(out[0].left >= 0)
  out.slice(1).forEach((a, i) => assert.ok(a.left >= out[i].left + boxes[out[i].at].width + 8 - 1e-9))
  assert.ok(out.at(-1)!.left + boxes[out.at(-1)!.at].width <= 288)
})

test('a word that starts a new line has its missing neighbour above that line', () => {
  const [a] = above([{}, { mark: 'added' }, {}], [word(200, 60), word(0, 20), word(0, 50, 1)], 288, 8)
  assert.deepEqual([a.row, a.left], [1, 0])
})

test('only within a line an arc leads from the wrong place to the right one', () => {
  const words = [{}, { mark: 'added', moved: true }, {}, { mark: 'struck', moved: true }]
  const [same] = above(words, [word(0, 60), word(0, 20), word(72, 60), word(144, 30)], 288, 8)
  assert.deepEqual(same.arc, { from: 159, to: same.left + 28 })
  assert.equal(above(words, [word(0, 60), word(0, 20), word(72, 60), word(0, 30, 1)], 288, 8)[0].arc, undefined)
})
