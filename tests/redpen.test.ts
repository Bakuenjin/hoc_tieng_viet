import assert from 'node:assert/strict'
import { test } from 'node:test'
import { heardIn } from '../src/lib/heard'
import { LONGEST, redPen, type Marked } from '../src/lib/redpen'

test('a wrong word is crossed out before the right one is written', () => {
  const { strokes, total } = redPen([{ text: 'Đây' }, { text: 'là' }, { text: 'vợ', mark: 'struck' }, { text: 'chồng', mark: 'added' }, { text: 'cháu' }])
  assert.deepEqual(strokes.map((s) => [s.do, s.at]), [['strike', 2], ['write', 3]])
  assert.ok(strokes[1].start >= strokes[0].start + strokes[0].ms)
  assert.ok(total < 600)
})

test('a word in the wrong place leaves first, then it travels', () => {
  const { strokes } = redPen([{ text: 'Con' }, { text: 'chưa', mark: 'added', moved: true }, { text: 'ăn' }, { text: 'chưa', mark: 'struck', moved: true }, { text: 'cơm' }])
  assert.deepEqual(strokes.map((s) => [s.do, s.at]), [['strike', 3], ['travel', 1]])
})

test('even many corrections stay short, and nothing ends after the end', () => {
  const words: Marked[] = Array.from({ length: 12 }, (_, i) => ({ text: 'người', mark: i % 2 ? 'added' : 'struck' }))
  const { strokes, total } = redPen(words)
  assert.ok(total <= LONGEST)
  for (const s of strokes) assert.ok(s.start + s.ms <= total + 1)
  assert.equal(redPen([{ text: 'Con' }]).total, 0)
})

test('finds the word between the silence', () => {
  const rate = 1000
  const samples = new Float32Array(1000)
  for (let i = 200; i < 600; i++) samples[i] = Math.sin(i)
  assert.deepEqual(heardIn(samples, rate), { from: 0.2, to: 0.6 })
  assert.equal(heardIn(new Float32Array(500), rate), null)
})
