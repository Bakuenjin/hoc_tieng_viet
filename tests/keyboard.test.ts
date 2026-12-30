import assert from 'node:assert/strict'
import { test } from 'node:test'
import { space } from '../src/lib/keyboard'

const K = 24

test('the button stands above the keyboard, with whole boxes over it', () => {
  for (const [page, seen] of [[793, 457], [647, 387], [873, 527], [720, 384], [793, 456.5]]) {
    const { keys, gap } = space({ page, seen, box: K })
    assert.equal(keys, page - seen)
    assert.ok(gap >= K / 2 && gap < K * 1.5, `${gap} free under the button`)
    assert.ok(Math.abs(Math.round((seen - gap) / K) * K - (seen - gap)) < 1e-6, 'the rest is whole boxes')
  }
})

test('a phone that makes the window smaller has nothing covered', () => {
  assert.equal(space({ page: 440, seen: 440, box: K }).keys, 0)
  assert.equal(space({ page: 438, seen: 440, box: K }).keys, 0)
})
