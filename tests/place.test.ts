import assert from 'node:assert/strict'
import { test } from 'node:test'
import { place } from '../src/lib/place'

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
