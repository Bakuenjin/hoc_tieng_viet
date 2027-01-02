import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAPTERS, ROUNDS } from '../src/content/index'
import type { Item } from '../src/content/types'
import { judge } from '../src/lib/answer'
import { acceptedBy } from '../src/lib/session'
import { accentLayers, accentMistakes, accentReason, closest, correct, edits, explain, reason } from '../src/lib/correct'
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

test('wrong accents are found where they are', () => {
  assert.deepEqual(accentMistakes('Đây có phải la chú Hùng không ạ?', 'Đây có phải là chú Hùng không ạ?'), [{ at: 3, given: 'la', right: 'là' }])
  assert.deepEqual(accentMistakes('Con chào mẹ ạ', 'Con chào mẹ ạ.'), [])
  assert.deepEqual(accentMistakes('me co khoe', 'mẹ có khỏe').map((m) => m.at), [0, 1, 2])
})

test('a letter with a wrong accent is drawn with every mark once', () => {
  const drawn = (given: string, right: string) => {
    const { body, layers } = accentLayers(given, right)
    return [body, ...layers.filter((l) => l.as !== 'clear').map((l) => `${l.as} ${l.text}${l.lift ? ' higher' : ''}`)].join(', ')
  }
  const cases: [string, string, string][] = [
    ['a', 'à', 'a, is à'],
    // Only the hat was missing. The tone was right and stays in ink, where the typeface puts it beside a hat.
    ['ó', 'ố', 'o, own ố, is ô'],
    ['ố', 'ó', 'o, own ố, was ô'],
    ['ồ', 'ố', 'o, was ồ, own ô, is ó higher'],
    ['ò', 'ố', 'o, was ò, is ố higher'],
    ['ờ', 'ớ', 'ơ, was ò, is ó higher'],
    ['ớ', 'ố', 'o, was ơ, own ố, is ô'],
    ['é', 'ẹ', 'e, is ẹ, was é'],
    ['đ', 'd', 'd, was đ'],
    ['D', 'đ', 'D, is Đ'],
    ['ắ', 'ấ', 'a, was ă, own ắ, is â higher'],
    // No dot where a tone stands, and the dot comes back when the tone was wrong.
    ['i', 'í', 'ı, is í'],
    ['ì', 'í', 'ı, was ì, is í higher'],
    ['í', 'i', 'i, was í higher'],
  ]
  for (const [given, right, want] of cases) assert.deepEqual(drawn(given, right).split(', ').sort(), want.split(', ').sort(), `${given} → ${right}`)
})

test('the reason names the word', () => {
  const why = (a: string, b: string) => accentReason(accentMistakes(a, b))
  assert.equal(why('la', 'là'), '**là** has the tone **huyền**: low, gently falling.')
  assert.equal(why('com', 'cơm'), 'It is **cơm**, not **com**.')
  assert.equal(why('la chu khong', 'là chú không'), 'Look at the accents of **là**, **chú** and **không**.')
})

const marked = (given: string, right: string, typed = false) => {
  const [g, r] = [tokens(given), tokens(right)]
  return edits(given, right, typed).map((e) => (e.kind === 'missing' ? `+${r[e.to]}` : e.kind === 'extra' ? `-${g[e.at]}` : g[e.at] === r[e.to] ? g[e.at] : `${g[e.at]}>${r[e.to]}`)).join(' ')
}

test('missing words are written in where they belong', () => {
  assert.equal(marked('Đây không là chồng của cháu.', 'Đây không phải là chồng của cháu.'), 'đây không +phải là chồng của cháu')
  assert.equal(marked('Con chào mẹ', 'Con chào mẹ ạ.'), 'con chào mẹ +ạ')
  assert.equal(marked('Chào mẹ ạ', 'Con chào mẹ ạ.'), '+con chào mẹ ạ')
})

test('a wrong word is crossed out, and the right one follows', () => {
  assert.equal(marked('Cháu chào mẹ ạ', 'Con chào mẹ ạ.'), '-cháu +con chào mẹ ạ')
  assert.equal(marked('Bà là khỏe', 'Bà khỏe.'), 'bà -là khỏe')
})

test('typed words only get their accents corrected, slips are other words', () => {
  assert.equal(marked('Đây có phải la con Hùng không ạ?', 'Đây có phải là bác Hùng không ạ?', true), 'đây có phải la>là -con +bác hùng không ạ')
  assert.equal(marked('cháu khỏe ạ con bố', 'Cháu khỏe ạ, còn bố?'), 'cháu khỏe ạ -con +còn bố')
})

test('the edits always lead to the right sentence', () => {
  const all = ROUNDS.flatMap((r) => r.pattern.items.map((i) => i.vi))
  all.forEach((given, i) => {
    const right = all[(i * 7 + 3) % all.length]
    const want = tokens(right)
    assert.deepEqual(edits(given, right).flatMap((e) => (e.kind === 'extra' ? [] : [want[e.to]])), want)
  })
})

test('the reason says what is missing, too much or different', () => {
  const item = { ask: '', vi: 'Đây không phải là chồng cháu.', en: '', voice: 'm' as const }
  assert.equal(reason(item, 'Đây không là chồng cháu'), '**phải** is missing. The negative of **là** is **không phải là**.')
  assert.equal(reason(item, 'Đây không phải chồng', 'Đây không phải là chồng cháu.'), '**là** and **cháu** are missing.')
  assert.equal(reason(item, 'Đây không phải là là chồng cháu'), '**là** does not belong here.')
  assert.equal(reason(item, 'Đây không phải là vợ cháu'), 'It is **chồng**, not **vợ**.')
  assert.equal(reason({ ...item, vi: 'Cháu no rồi ạ, cảm ơn dì.' }, 'Con no roi ạ cam on cậu', undefined, true), 'It is **cháu**, not **con**, and **dì**, not **cậu**.')
  assert.equal(reason({ ...item, vi: 'Đây có phải là chú Hùng không ạ?' }, 'Đây phải là chú Hùng không ạ?'), '**có** stays here. The question form of **là** is **có phải là ... không**.')
  assert.equal(reason({ ...item, vi: 'Con chào mẹ ạ.' }, 'Con chào mẹ'), '**ạ** at the end makes it polite.')
})

test('the question tag is only offered to someone who tried it', () => {
  const all = ['Đây có phải là chú Hùng không ạ?', 'Đây là chú Hùng, phải không ạ?']
  assert.equal(closest('Đây là chú Hùng không ạ?', all), all[0])
  assert.equal(closest('Đây phải là chú Hùng không ạ?', all), all[0])
  assert.equal(closest('Đây là cô Hùng phai không ạ?', all), all[1])
})

test('compares with the accepted sentence that is really closest', () => {
  const all = ['Chú tên là gì ạ?', 'Tên chú là gì ạ?', 'Tên của chú là gì ạ?']
  assert.equal(closest('Tên của chú là gì?', all), all[2])
  assert.equal(closest('ten cua chu la gi', all), all[2])
  assert.equal(closest('Tên chú là gì?', all), all[1])
  assert.equal(closest('Chú tên gì?', all), all[0])
  // The wrong "I" is replaced, not just crossed out.
  assert.equal(closest('Cháu chào mẹ ạ', ['Con chào mẹ ạ.', 'Chào mẹ ạ.', 'Con chào mẹ.']), 'Con chào mẹ ạ.')
})

test('with one word forgotten, nothing the learner wrote is crossed out', () => {
  for (const item of [...ROUNDS.flatMap((r) => r.pattern.items), ...CHAPTERS.flatMap((c) => c.finals)]) {
    const all = acceptedBy(item)
    // Some sentences can be said in very many ways. A few of them, evenly spread, are enough.
    for (const right of all.filter((_, i) => i % Math.ceil(all.length / 4) === 0)) {
      const words = tokens(right)
      words.forEach((_, i) => {
        const given = words.filter((_, k) => k !== i).join(' ')
        // Right anyway, perhaps with another accent.
        if (!given || judge(given, all) !== 'wrong') return
        // Without its comma, "người Mỹ, anh ấy" minus one word looks like "người Anh".
        if (tokens(given).length !== words.length - 1) return
        const target = closest(given, all)
        const extra = edits(given, target).filter((e) => e.kind === 'extra')
        assert.ok(!extra.length || /(phải|đúng) không/.test(right), `${given} → ${target}`)
      })
    }
  }
})

test('the rule follows where it is about the word that went wrong, and never twice', () => {
  const rule = '**chưa** stands before the verb.'
  const item: Item = { vi: 'Con chưa ăn cơm ạ.', en: '', ask: '', voice: 'm', gap: { at: 1, options: [], why: rule } }
  const said = (given: string, of = item) => explain(of, given, of.vi, false, rule)
  assert.ok(said('con ăn chưa cơm ạ').endsWith(rule) && said('con ăn chưa cơm ạ').length > rule.length)
  // The moved word is another one, so this rule would only confuse.
  assert.ok(!said('chưa ăn cơm con ạ').includes(rule))
  assert.ok(!said('con chưa ăn phở ạ').includes(rule))
  // Nothing useful was said so far.
  assert.ok(said('em rồi uống bia nhé').endsWith(rule))
  const known: Item = { ...item, wrong: { vi: 'Con ăn chưa cơm ạ.', at: 2, why: rule } }
  assert.equal(said('con ăn chưa cơm ạ', known), rule)
})
