import assert from 'node:assert/strict'
import { test } from 'node:test'
import { goodMoment, occupied } from '../src/lib/fresh'

const quiet = { engaged: false, saves: true }

test('a new version never cuts off an exercise', () => {
  for (const hash of ['#/run/words/c1r1', '#/run/grammar/c1r1/mix', '#/run/test/c3', '#/run/refresh', '#/settings', '#/sync/enter']) {
    assert.ok(occupied(hash), hash)
    assert.ok(!goodMoment({ hash, ...quiet }), hash)
  }
  for (const hash of ['', '#/', '#/chapters', '#/chapter/c2', '#/practise', '#/look/words', '#/reading/c1', '#/word/run']) assert.ok(goodMoment({ hash, ...quiet }), hash)
})

test('it waits for typing, voices and open questions, and for a browser that cannot save', () => {
  assert.ok(!goodMoment({ hash: '#/look', engaged: true, saves: true }))
  assert.ok(!goodMoment({ hash: '#/', engaged: false, saves: false }))
})
