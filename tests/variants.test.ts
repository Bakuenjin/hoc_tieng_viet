import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAPTERS, ROUNDS } from '../src/content/index'
import { judge } from '../src/lib/answer'
import { accentMistakes } from '../src/lib/correct'
import { emptyProgress } from '../src/lib/progress'
import { acceptedBy, accepts } from '../src/lib/session'
import { study } from '../src/lib/study'
import { variants } from '../src/lib/variants'
import { normalize } from '../src/lib/vi'

const items = [...ROUNDS.flatMap((r) => r.pattern.items), ...CHAPTERS.flatMap((c) => [...c.finals, ...c.story.swap.items])]
const item = (vi: string) => items.find((i) => i.vi === vi)!

/** Pairs that only differ in how the English is worded. */
const SAME_MEANING: string[] = []

const RIGHT: Record<string, string[]> = {
  'Chào em.': ['Anh chào em.', 'Chị chào em.'],
  'Chào con.': ['Bố chào con.', 'Mẹ chào con.'],
  'Chào cháu.': ['Ông chào cháu.', 'Bà chào cháu.'],
  'Anh mời em uống bia.': ['Mời em uống bia.'],
  // Going up in age, either the "I" or the "ạ" is enough.
  'Con chào bố mẹ ạ.': ['Chào bố mẹ ạ.', 'Con chào bố mẹ.', 'Dạ, con chào bố mẹ ạ.'],
  'Con mời bố ăn cơm ạ.': ['Mời bố ăn cơm ạ.', 'Con mời bố ăn cơm.'],
  'Dì có khỏe không ạ?': ['Dì khỏe không ạ?', 'Dì có khỏe không?'],
  'Món này có ngon không?': ['Món này ngon không?'],
  'Bố có đói không ạ?': ['Bố đói không ạ?'],
  'Đây không phải là chú Nam.': ['Đây không phải chú Nam.'],
  'Đây có phải là chú Nam không ạ?': ['Đây có phải chú Nam không ạ?', 'Có phải đây là chú Nam không ạ?', 'Đây là chú Nam, phải không ạ?', 'Đây là chú Nam có phải không ạ?', 'Đây là chú Nam, đúng không ạ?'],
  'Cháu tên là Tom ạ.': ['Cháu tên Tom ạ.', 'Tên cháu là Tom ạ.', 'Tên của cháu là Tom ạ.'],
  'Em tên là gì?': ['Tên em là gì?', 'Tên của em là gì?', 'Em tên gì?'],
  'Đây là ai ạ?': ['Ai đây ạ?'],
  'Đây là vợ cháu ạ.': ['Đây là vợ của cháu ạ.'],
  'Đây không phải là chồng cháu. Đây là anh trai cháu ạ.': ['Đây không phải là chồng của cháu. Đây là anh trai cháu ạ.', 'Đây không phải chồng cháu ạ. Đây là anh trai của cháu.'],
  'Con khỏe ạ, cảm ơn bố.': ['Con khỏe, cảm ơn bố ạ.', 'Dạ, con khỏe ạ, con cảm ơn bố.'],
  'Con khỏe ạ, còn bố?': ['Con khỏe, còn bố ạ?'],
  'Bố ăn cơm chưa ạ?': ['Bố ăn chưa ạ?'],
  'Con chưa ăn cơm ạ.': ['Con chưa ăn ạ.', 'Dạ, con chưa ăn ạ.'],
  'Con về nhà rồi ạ.': ['Con về rồi ạ.'],
}
const WRONG: Record<string, string[]> = {
  'Chào em.': ['Em chào em.', 'Con chào em.', 'Bố chào em.', 'Anh chào anh.'],
  'Chào con.': ['Con chào con.', 'Anh chào con.'],
  'Anh mời em uống bia.': ['Em mời anh uống bia.', 'Mời anh uống bia.'],
  'Dì có khỏe không ạ?': ['Dì có khỏe ạ?', 'Dì có không khỏe ạ?', 'Dì không khỏe ạ?'],
  'Đây không phải là chú Nam.': ['Đây không là chú Nam.', 'Đây phải là chú Nam.'],
  'Đây có phải là chú Nam không ạ?': ['Đây phải là chú Nam không ạ?', 'Đây có là chú Nam không ạ?', 'Đây là chú Nam không ạ?', 'Đây là chú Nam ạ, phải không?'],
  'Con chào bố mẹ ạ.': ['Con chào bố của mẹ ạ.', 'Chào bố mẹ.', 'Chào ạ.', 'Cháu chào bố mẹ ạ.'],
  'Con khỏe ạ, cảm ơn bố.': ['Con khỏe ạ, cháu cảm ơn bố.'],
  'Con chưa ăn cơm ạ.': ['Con ăn chưa ạ.', 'Con chưa cơm ạ.'],
  'Con mời bố ăn cơm ạ.': ['Con mời bố ăn ạ.'],
}

test('what people really say is right', () => {
  for (const [vi, all] of Object.entries(RIGHT)) for (const s of all) assert.equal(judge(s, acceptedBy(item(vi))), 'right', s)
})

test('the mistakes of the lessons stay mistakes', () => {
  for (const [vi, all] of Object.entries(WRONG)) for (const s of all) assert.equal(judge(s, acceptedBy(item(vi))), 'wrong', s)
  for (const i of items) if (i.wrong) assert.equal(judge(i.wrong.vi, acceptedBy(i)), 'wrong', i.wrong.vi)
})

test('no rule turns a sentence into one that means something else', () => {
  const meaning = new Map(items.map((i) => [normalize(i.vi), i.en]))
  const gist = (en: string) => en.toLowerCase().replace(/[^a-z ]/g, '')
  const found: string[] = []
  for (const i of items)
    for (const v of variants(i.vi)) {
      const other = meaning.get(normalize(v))
      if (!other || normalize(v) === normalize(i.vi) || gist(other) === gist(i.en)) continue
      found.push(`${i.vi} (${i.en}) → ${v} (${other})`)
    }
  // The same thing in other English is fine. These were read one by one.
  assert.deepEqual(found.filter((f) => !SAME_MEANING.some((s) => f.startsWith(s))), [])
})

test('variants look like sentences and stay few', () => {
  for (const i of items)
    for (const v of variants(i.vi)) {
      assert.match(v, /^\p{Lu}/u, v)
      assert.doesNotMatch(v, / {2}| [.,?!]|dạ,? ạ/i, v)
      assert.ok(variants(i.vi).length < 100, i.vi)
    }
})

test('listening accepts only what was said', () => {
  const i = item('Dì có khỏe không ạ?')
  assert.ok(accepts(i, 'dì khỏe không ạ'))
  assert.ok(!accepts(i, 'dì khỏe không ạ', true))
})

test('a wrong "I" is noticed in a shortened sentence too', () => {
  const p = study(emptyProgress(), { type: 'say', topicId: 'c2r3', item: item('Con chưa ăn cơm ạ.'), tiles: [] }, { right: false, given: 'Cháu chưa ăn ạ' }, new Date(2027, 0, 1))
  assert.ok(p.spots['self:con'])
})

test('an answer may begin with yes', () => {
  const all = acceptedBy(item('Con đói quá!'))
  for (const s of ['Có ạ, con đói quá', 'Vâng, con đói quá!', 'Dạ có, con đói quá', 'co a, con doi qua']) assert.notEqual(judge(s, all), 'wrong', s)
  assert.equal(judge('Không ạ, em không có mèo', ['Em không có mèo.']), 'right')
  assert.equal(judge('Không, em có mèo', ['Em có mèo.']), 'wrong')
  for (const s of ['Có con đói quá', 'Không, con đói quá', 'Có ạ']) assert.equal(judge(s, all), 'wrong', s)
})

test('"đã" may stand where "rồi" and "chưa" say it already', () => {
  assert.ok(variants('Em ăn cơm rồi.').includes('Em đã ăn cơm rồi.'))
  assert.ok(variants('Bố ăn cơm chưa ạ?').includes('Bố đã ăn cơm chưa ạ?'))
  assert.ok(variants('Anh có con chưa?').includes('Anh đã có con chưa?'))
  assert.ok(!variants('Em chưa ăn cơm.').some((v) => v.includes('đã')))
  assert.ok(!variants('Em ăn cơm.').some((v) => v.includes('đã')))
  assert.ok(!variants('Em vừa ăn xong rồi.').some((v) => v.includes('đã')))
})

test('whoever is called gets no "ạ" of their own', () => {
  assert.ok(!variants('Bác ơi, ga Hà Nội ở đâu ạ?').some((v) => /ơi ạ/i.test(v)))
})

test('another word for the same thing is right too', () => {
  const right: [string, string][] = [
    ['Em đợi chị ở ga.', 'Em chờ chị ở ga'],
    ['Quyển sách này hai mươi lăm nghìn.', 'Cuốn sách này hai mươi nhăm ngàn'],
    ['Tại sao anh không ăn?', 'Sao anh không ăn?'],
    ['Anh là kỹ sư.', 'Anh là kĩ sư'],
    ['Đấy là cái gì thế?', 'Đó là cái gì vậy?'],
    ['Cho em hai quả cam.', 'Cho em hai trái cam'],
    ['Cho em một cốc trà đá.', 'Cho em một ly trà đá'],
    ['Cho em hai cân cam.', 'Cho em hai ký cam'],
    ['Cho em hai cân cam.', 'Cho em hai kí cam'],
  ]
  for (const [ours, theirs] of right) assert.equal(judge(theirs, [ours]), 'right', theirs)
  assert.equal(judge('em cho chi o ga', ['Em đợi chị ở ga.']), 'plain')
  assert.equal(judge('Rẽ quả.', ['Rẽ trái.']), 'wrong')
  assert.ok(!variants('Anh là bác sĩ ạ?').includes('Anh là bác sĩ?'))
})

test('calling someone first, or naming them again, is right', () => {
  assert.equal(judge('Bà ơi, cháu đói quá', ['Cháu đói quá!']), 'right')
  assert.equal(judge('Cháu uống nước thôi bác ạ', ['Cháu uống nước thôi ạ.']), 'right')
  assert.equal(judge('Cháu chào ạ', ['Cháu chào bác ạ.']), 'wrong')
  assert.equal(judge('Anh ăn rồi em ạ', ['Anh ăn rồi.']), 'right')
  assert.equal(judge('Em tắt TV hộ chị nha', ['Em tắt ti vi hộ chị nhé.']), 'right')
  assert.equal(judge('Tối nay anh có rảnh không anh?', ['Tối nay anh có rảnh không?']), 'right')
  assert.equal(judge('Xin lỗi chị, em không hiểu ạ', ['Em không hiểu ạ.']), 'right')
  assert.equal(judge('Xin lỗi', ['Em không hiểu ạ.']), 'wrong')
  assert.ok(!variants('Em cảm ơn anh đã giúp em.').some((v) => v.includes('hộ')))
  assert.ok(variants('Anh tắt đèn giúp em nhé.').includes('Anh tắt đèn hộ em nhé.'))
})

test('numbers may be typed as digits', () => {
  assert.equal(judge('Em 31 tuổi', ['Em ba mươi mốt tuổi.']), 'right')
  assert.equal(judge('Cái này 25.000', ['Cái này hai mươi lăm nghìn.']), 'right')
  assert.equal(judge('Số của em là 0912', ['Số của em là không chín một hai.']), 'right')
  assert.equal(judge('Em 32 tuổi', ['Em ba mươi mốt tuổi.']), 'wrong')
  assert.equal(judge('Cái này 200k ạ', ['Cái này hai trăm nghìn ạ.']), 'right')
  assert.equal(judge('Cho em 2kg cam', ['Cho em hai cân cam.']), 'right')
  assert.equal(judge('Hôm nay là thứ 4', ['Hôm nay là thứ tư.']), 'right')
  assert.equal(judge('Em dậy lúc 7h30', ['Em dậy lúc bảy giờ rưỡi.']), 'right')
  assert.equal(judge('Em dậy lúc 7:15', ['Em dậy lúc bảy giờ mười lăm.']), 'right')
  assert.equal(judge('Em dậy lúc 7h', ['Em dậy lúc bảy giờ.']), 'right')
  assert.equal(judge('Sinh nhật em là 21/10', ['Sinh nhật em là ngày hai mươi mốt tháng mười.']), 'right')
  assert.equal(judge('Sinh nhật em là 5/4', ['Sinh nhật em là mùng năm tháng tư.']), 'right')
  assert.equal(judge('Em dậy lúc 7h30', ['Em dậy lúc bảy giờ.']), 'wrong')
  assert.equal(judge('Cái này 200.000đ', ['Cái này hai trăm nghìn.']), 'right')
  assert.ok(!variants('Cam bốn mươi một cân.').includes('Cam bốn một cân.'))
})

test('an iPhone writes "khoẻ", and that is right in every word and sentence', () => {
  const newer = (s: string) => s.replace(/([òóỏõọ])([ae])(?!\p{L})/giu, (_, o: string, v: string) => o.normalize('NFD')[0] + (v + o.normalize('NFD')[1]).normalize('NFC'))
  const all = items.filter((i) => newer(i.vi) !== i.vi)
  assert.ok(all.length > 50, `${all.length} sentences`)
  for (const i of all) {
    assert.equal(judge(newer(i.vi), acceptedBy(i)), 'right', newer(i.vi))
    assert.deepEqual(accentMistakes(newer(i.vi), i.vi), [])
    assert.ok(accepts(i, newer(i.vi), true), newer(i.vi))
  }
  assert.equal(judge('khoẻ', ['khỏe']), 'right')
  // Another tone is still a mistake, and only the letter that carries it.
  assert.equal(judge('khoè', ['khỏe']), 'accents')
  assert.deepEqual(accentMistakes('Bà có khoè không ạ', 'Bà có khỏe không ạ?').map((m) => m.at), [2])
})
