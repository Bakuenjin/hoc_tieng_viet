import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ALL_WORDS } from '../src/content/index'
import { accentOpen, judge, sentenceIsRight } from '../src/lib/answer'
import { lookalikes, nfc, plain, tokens, toneOf, unglue, withTone } from '../src/lib/vi'

test('reads the tone from the spelling', () => {
  const cases = { con: 'ngang', bà: 'huyen', bố: 'sac', khỏe: 'hoi', cũng: 'nga', mẹ: 'nang', ạ: 'nang', người: 'huyen' }
  for (const [w, t] of Object.entries(cases)) assert.equal(toneOf(w), t, w)
})

test('the newer place of the tone mark is the same word', () => {
  const pairs = { khoẻ: 'khỏe', Khoẻ: 'Khỏe', KHOẺ: 'KHỎE', hoà: 'hòa', hoá: 'hóa', khoá: 'khóa', hoả: 'hỏa', hoạ: 'họa', thuỷ: 'thủy', Thuý: 'Thúy', luỹ: 'lũy', 'xe cứu hoả': 'xe cứu hỏa' }
  for (const [newer, older] of Object.entries(pairs)) for (const form of ['NFC', 'NFD']) assert.equal(nfc(newer.normalize(form)), older, newer)
  // Here both ways of writing agree, so nothing may move.
  for (const w of ['quý', 'quỳ', 'Quý', 'toán', 'hoàng', 'ngoài', 'khuya', 'huỳnh', 'khuỷu', 'quả', 'của', 'chào', 'tuần', 'khỏe']) assert.equal(nfc(w), w)
  // Still the wrong tone, wherever it stands.
  assert.notEqual(nfc('khoè'), 'khỏe')
})

test('puts the tone mark on the right letter', () => {
  assert.equal(withTone('chào', 'sac'), 'cháo')
  assert.equal(withTone('con', 'huyen'), 'còn')
  assert.equal(withTone('bố', 'hoi'), 'bổ')
  assert.equal(withTone('cua', 'hoi'), 'của')
  assert.equal(withTone('nươc', 'sac'), 'nước')
  assert.equal(withTone('gia', 'huyen'), 'già')
  assert.equal(withTone('cô', 'nga'), 'cỗ')
  assert.equal(withTone('mời', 'ngang'), 'mơi')
})

test('lookalikes share the plain letters and never repeat the word', () => {
  for (const w of ['chào', 'bác', 'nước', 'đói', 'cảm ơn', 'mọi người', 'no', 'dì']) {
    const l = lookalikes(w)
    assert.ok(l.length >= 2, w)
    assert.ok(!l.includes(w), w)
    assert.ok(l.every((x) => plain(x) === plain(w)), w)
  }
  assert.ok(!lookalikes('bác').includes('bàc'), 'closed syllables only take sắc and nặng')
})

test('accepts answers typed without accents, but tells them apart', () => {
  assert.equal(judge('Cháu chào bà ạ', ['Cháu chào bà ạ.']), 'right')
  assert.equal(judge('chau chao ba a', ['Cháu chào bà ạ.']), 'plain')
  assert.equal(judge('chau cháo bà ạ', ['Cháu chào bà ạ.']), 'accents')
  assert.equal(judge('con chào bà ạ', ['Cháu chào bà ạ.']), 'wrong')
  assert.equal(judge('day', ['đây']), 'plain')
  assert.equal(judge('  ', ['đây']), 'wrong')
  // In sentences, wrong accents cost no more than missing ones.
  for (const s of ['Cháu chào bà ạ', 'chau chao ba a', 'chau cháo bà ạ']) assert.ok(sentenceIsRight(judge(s, ['Cháu chào bà ạ.'])), s)
  assert.ok(!sentenceIsRight(judge('con chào bà ạ', ['Cháu chào bà ạ.'])))
})

test('keeps two-syllable words together', () => {
  assert.deepEqual(tokens('Cháu khỏe ạ, cảm ơn cậu.'), ['cháu', 'khỏe', 'ạ', 'cảm ơn', 'cậu'])
  assert.deepEqual(tokens('Mọi người đến rồi ạ.'), ['mọi người', 'đến', 'rồi', 'ạ'])
})

test('plain letters always lead to the accent question, also when the word has no accent', () => {
  for (const w of ALL_WORDS) assert.ok(accentOpen(plain(w.vi), w.vi), w.vi)
  assert.ok(!accentOpen('còn', 'con'))
  assert.ok(!accentOpen('còn', 'còn'))
  assert.ok(!accentOpen('ban', 'con'))
})

test('learned pairs stay together, with or without accents', () => {
  assert.deepEqual(tokens('Con khỏe ạ, cảm ơn mọi người.'), ['con', 'khỏe', 'ạ', 'cảm ơn', 'mọi người'])
  assert.deepEqual(tokens('cam on moi nguoi'), ['cam on', 'moi nguoi'])
  assert.deepEqual(tokens('con ơn cảm'), ['con', 'ơn', 'cảm'])
})

test('longer words stay together, but only where they are one word', () => {
  assert.deepEqual(tokens('Năm nay em hai mươi mốt tuổi.'), ['năm nay', 'em', 'hai', 'mươi', 'mốt', 'tuổi'])
  assert.deepEqual(tokens('nam nay em bao nhieu tuoi'), ['nam nay', 'em', 'bao nhieu', 'tuoi'])
  assert.deepEqual(tokens('Nam này'), ['nam', 'này'])
  assert.deepEqual(tokens('Anh có thẻ không?'), ['anh', 'có', 'thẻ', 'không'])
  assert.deepEqual(tokens('Anh có thể nói lại không?'), ['anh', 'có thể', 'nói', 'lại', 'không'])
  assert.deepEqual(tokens('Có mấy người? Anh ơi!'), ['có', 'mấy', 'người', 'anh', 'ơi'])
  assert.deepEqual(tokens('Em là người Anh.'), ['em', 'là', 'người anh'])
})

test('overlapping longer words are split where it makes sense', () => {
  assert.deepEqual(tokens('Em đặt phòng khách sạn rồi.'), ['em', 'đặt', 'phòng', 'khách sạn', 'rồi'])
  assert.deepEqual(tokens('em dat phong khach san'), ['em', 'dat', 'phong', 'khach san'])
  assert.deepEqual(tokens('Chị có giáo viên không?'), ['chị', 'có', 'giáo viên', 'không'])
  assert.deepEqual(tokens('Phòng khách ở tầng một.'), ['phòng khách', 'ở', 'tầng', 'một'])
})

test('longer words written in one go count too', () => {
  assert.equal(unglue('Em đi Sapa'), 'Em đi Sa pa')
  assert.equal(unglue('em o hanoi'), 'em o ha noi')
  assert.equal(unglue('Em đang nghỉ'), 'Em đang nghỉ')
  assert.equal(unglue('đi một đoạn nữa'), 'đi một đoạn nữa')
  assert.equal(judge('em chua di sapa', ['Em chưa đi Sa Pa.']), 'plain')
})
