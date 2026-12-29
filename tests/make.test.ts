import assert from 'node:assert/strict'
import { test } from 'node:test'
import { expand, inWords, item } from '../src/content/make'
import { sameNumber } from '../src/lib/digits'
import { variants } from '../src/lib/variants'

test('numbers are written the way they are said in the north', () => {
  const said: [number, string][] = [
    [5, 'năm'],
    [10, 'mười'],
    [11, 'mười một'],
    [15, 'mười lăm'],
    [21, 'hai mươi mốt'],
    [30, 'ba mươi'],
    [55, 'năm mươi lăm'],
    [105, 'một trăm linh năm'],
    [115, 'một trăm mười lăm'],
    [250, 'hai trăm năm mươi'],
    [25000, 'hai mươi lăm nghìn'],
    [250000, 'hai trăm năm mươi nghìn'],
    [1500000, 'một triệu năm trăm nghìn'],
  ]
  for (const [n, vi] of said) assert.equal(inWords(n), vi)
})

test('a short form stands for every way to say it', () => {
  assert.deepEqual(expand('[Bây giờ] em sống ở {Hà Nội|Huế}.').sort(), ['Bây giờ em sống ở Huế.', 'Bây giờ em sống ở Hà Nội.', 'Em sống ở Huế.', 'Em sống ở Hà Nội.'].sort())
  assert.deepEqual(expand('[Dạ, ]em khỏe[ ạ].').sort(), ['Dạ, em khỏe ạ.', 'Dạ, em khỏe.', 'Em khỏe ạ.', 'Em khỏe.'].sort())
  const i = item({ vi: 'Em có hai chị gái.', en: 'I have two older sisters.', ask: 'To Nam', voice: 'f', casual: true, alt: ['Em có hai người chị gái.'] })
  assert.deepEqual(i.alt, ['Em có hai người chị gái.', 'Em có hai chị gái ạ.', 'Em có hai người chị gái ạ.'])
})

test('"có" is only left out where it is a question word', () => {
  assert.ok(variants('Anh có biết nói tiếng Việt không?').includes('Anh biết nói tiếng Việt không?'))
  assert.ok(variants('Nhà em có xa không?').includes('Nhà em xa không?'))
  assert.ok(!variants('Anh có con không?').includes('Anh con không?'))
  assert.ok(!variants('Anh có thể nói lại không?').some((v) => v.startsWith('Anh thể')))
  assert.ok(!variants('Chị có thẻ không?').includes('Chị thẻ không?'))
})

test('other common words count as well', () => {
  assert.ok(variants('Nhà em ở Hà Nội.').includes('Nhà của em ở Hà Nội.'))
  assert.ok(variants('Năm nay em hai mươi lăm tuổi.').includes('Năm nay em hai lăm tuổi.'))
  assert.ok(variants('Anh mở cửa giúp em được không?').includes('Anh mở cửa hộ em được không?'))
  assert.ok(!variants('Con chào bố mẹ ạ.').some((v) => v.includes('của')))
})

test('numbers in digits may be written in any usual way', () => {
  assert.ok(sameNumber('25.000', '25000') && sameNumber('7h30', '7:30') && sameNumber('07:30', '7:30') && sameNumber('20.11.', '20/11'))
  assert.ok(sameNumber('02/09', '2/9') && sameNumber('2.9.', '2/9') && sameNumber('7h05', '7:05') && !sameNumber('9/2', '2/9') && !sameNumber('29', '7:30'))
  assert.ok(!sameNumber('', '5') && !sameNumber('15', '50'))
})
