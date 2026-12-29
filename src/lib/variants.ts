// Other ways to say the same thing. A right answer must never be marked wrong because we wrote it down differently.
import { cap } from '../content/people'
import { normalize } from './vi'

type Rule = (s: string) => string[]

const YOU = 'cháu|con|em|anh|chị'
const PERSON = `${YOU}|bố|mẹ|ông|bà|bác|chú|cô|cậu|dì`
const KIN = 'vợ|chồng|bố|mẹ|anh trai|chị gái|em trai|em gái|con trai|con gái'
/** What belongs to someone. "nhà em" is "nhà của em". */
const THINGS = `${KIN}|nhà|quê|gia đình|bạn|người yêu|sinh nhật|điện thoại|xe máy|tóc|mắt|tay`
/** Verbs and qualities. In a yes/no question "có" may be left out before them, but never before a noun: there it means "to have". */
const VERBS =
  'khỏe|đói|no|ngon|ăn|uống|nấu|đến|về|mời|cần|muốn|thích|hay|sống|nói|biết|hiểu|học|làm việc|làm|dạy|bận|rảnh|hiền|vui tính|vui|xinh|đẹp trai|đẹp|xa|gần|giỏi|to|nhỏ|mới|cũ|đắt|rẻ|mua|bán|lấy|vừa|chật|rộng|cay|mặn|ngọt|chua|nóng|lạnh|mát|xem|nghe|đọc|chơi|bơi|hát|đi bộ|đi|đợi|mất|mệt|khó|dễ|quan trọng|chán|cao|thấp|béo|gầy|dài|ngắn|nặng|nhẹ|nhanh|giống|thông minh|chăm|lười|đau|bị|ốm|sốt|ho|lo|nhớ|quên|đón|gặp|thuê|đặt|định|nổi tiếng|hút thuốc|dị ứng|yêu'
const swap = (from: RegExp, to: string): Rule => (s) => (from.test(s) ? [s.replace(from, to)] : [])
const end = '(?=[\\s.,?!]|$)'

/** Who greets someone younger. "cháu" is a grandchild in these sentences. */
const OLDER: Record<string, string[]> = { em: ['Anh', 'Chị'], con: ['Bố', 'Mẹ'], cháu: ['Ông', 'Bà'] }

const RULES: Rule[] = [
  // "Chào em" or "Anh chào em". Going down in age, "I" may be there or not.
  (s) => {
    const m = s.match(/^Chào (em|con|cháu)([.!]?)$/i)
    return m ? OLDER[m[1].toLowerCase()].map((i) => `${i} chào ${m[1]}${m[2]}`) : []
  },
  swap(/^(?:Anh|Chị) mời em /i, 'Mời em '),
  // Going up in age, one of the two is enough: "Chào bác ạ" or "Cháu chào bác". Without both it sounds curt.
  swap(/^(Dạ, )?(?:Cháu|Con|Em) (chào|mời|cảm ơn|xin lỗi) (?=.* ạ[.!]*$)/i, '$1$2 '),
  (s) => (/ ạ[.!?]*$/i.test(s) && !/^(dạ, )?(chào|mời|cảm ơn|xin lỗi) (?!(anh|chị)(?!\p{L}))/iu.test(s) && new RegExp(`(?<!\\p{L})(${PERSON})(?!\\p{L})`, 'iu').test(s) ? [s.replace(/ ạ(?=[.!?]*$)/i, '')] : []),
  // "Dì có khỏe không ạ?" or "Dì khỏe không ạ?". Only before verbs and qualities.
  swap(new RegExp(` có (?=(?:${VERBS}) (?:[^.?!]* )?không( ạ)?[.?!]?$)`, 'i'), ' '),
  // "không phải là chú Nam" or "không phải chú Nam"
  swap(/ phải là /i, ' phải '),
  // "Đây có phải là chú Nam không ạ?" or "Có phải đây là chú Nam không ạ?"
  swap(/^Đây có phải (?:là )?/i, 'Có phải đây là '),
  // or "Đây là chú Nam, phải không ạ?", which already expects a yes
  (s) => {
    const m = s.match(/^Đây có phải (?:là )?(.+) không( ạ)?([.?!]?)$/i)
    return m ? ['phải', 'có phải', 'đúng'].map((tag) => `Đây là ${m[1]}, ${tag} không${m[2] ?? ''}${m[3]}`) : []
  },
  // "Cháu tên là Tom" or "Cháu tên Tom" or "Tên cháu là Tom"
  swap(/ tên là /i, ' tên '),
  (s) => {
    const m = s.match(new RegExp(`^(${PERSON}) tên (?:là )?(.+)$`, 'i'))
    return m ? [`Tên ${m[1].toLowerCase()} là ${m[2]}`] : []
  },
  // "Tên em là gì?" or "Tên của em là gì?"
  swap(new RegExp(`^Tên (${PERSON}) là `, 'i'), 'Tên của $1 là '),
  // "Đây là ai ạ?" or "Ai đây ạ?"
  swap(/^Đây là ai/i, 'Ai đây'),
  // "vợ cháu" or "vợ của cháu", "nhà em" or "nhà của em"
  (s) => each(s, new RegExp(`(?<![\\p{L}])(${THINGS}) (?:của )?(${YOU})${end}`, 'giu'), (m) => (/ của /i.test(m) ? m.replace(/ của /i, ' ') : m.replace(new RegExp(` (${YOU})$`, 'i'), ' của $1'))),
  // Numbers are often said shorter: "hai mươi lăm" or "hai lăm". And "mươi tư" or "mươi bốn".
  swap(/ (hai|ba|bốn|năm|sáu|bảy|tám|chín) mươi (?=(một|mốt|hai|ba|bốn|tư|năm|lăm|sáu|bảy|tám|chín)(?![\p{L}]))/iu, ' $1 '),
  swap(/ mươi bốn(?![\p{L}])/iu, ' mươi tư'),
  swap(/ mươi tư(?![\p{L}])/iu, ' mươi bốn'),
  // Words from the south, or simply the other word. Not taught, but not wrong either.
  swap(/(?<![\p{L}])nghìn(?![\p{L}])/iu, 'ngàn'),
  swap(/(?<![\p{L}])quyển(?![\p{L}])/iu, 'cuốn'),
  swap(/ đấy(?![\p{L}])/iu, ' đó'),
  swap(/ thế(?=[.?!]*$)/iu, ' vậy'),
  swap(/ linh (?=(?:một|hai|ba|bốn|năm|sáu|bảy|tám|chín)(?!\p{L}))/iu, ' lẻ '),
  swap(/ mươi lăm(?!\p{L})/iu, ' mươi nhăm'),
  // "cái áo" or "chiếc áo", for one single thing
  swap(/(?<!\p{L})cái (?=(?:áo|đồng hồ|điện thoại|ghế|bút|ô|mũ|túi|giường|xe)(?!\p{L}))/iu, 'chiếc '),
  // "Em ăn rồi" or "Em đã ăn rồi", "Anh ăn chưa?" or "Anh đã ăn chưa?"
  (s) => {
    if (/(?<!\p{L})(đã|chưa có)(?!\p{L})/iu.test(s) || !/ (rồi|chưa)( ạ)?[.?!]*$/i.test(s) || /[,.;] /.test(s)) return []
    const m = s.match(new RegExp(`^(?:.*? )?(?:${PERSON}|Nam|Lan|Minh|Hoa|Hùng|Mai|Tom|Anna|ấy|họ) (?=(?:có|${VERBS})(?!\\p{L}))`, 'iu'))
    return m ? [`${m[0]}đã ${s.slice(m[0].length)}`] : []
  },
  // "mở cửa giúp em" or "mở cửa hộ em"
  swap(new RegExp(` giúp (?=(?:${PERSON})(?: (?:với|nhé|được không|ạ)| *[.?!]*$))`, 'i'), ' hộ '),
  swap(new RegExp(` hộ (?=(?:${PERSON})(?: (?:với|nhé|được không|ạ)| *[.?!]*$))`, 'i'), ' giúp '),
  // "Con ăn cơm rồi ạ" or "Con ăn rồi ạ", the same with "về nhà"
  (s) => (/ (chưa|rồi)(?=[\s.,?!]|$)/i.test(s) ? [...swap(/ ăn cơm(?=[\s.,?!]|$)/i, ' ăn')(s), ...swap(/ về nhà(?=[\s.,?!]|$)/i, ' về')(s)] : []),
  // "Con khỏe ạ, cảm ơn bố." or "Con khỏe ạ, con cảm ơn bố."
  (s) => {
    const self = s.replace(/^Dạ, /i, '').match(new RegExp(`^(${YOU})${end}`, 'i'))?.[1].toLowerCase()
    if (!self) return []
    return [...swap(/, cảm ơn /i, `, ${self} cảm ơn `)(s), ...swap(new RegExp(`([.,] )${self} cảm ơn `, 'i'), '$1cảm ơn ')(s)]
  },
  // A polite answer may start with "Dạ".
  (s) => (/^Dạ, /i.test(s) ? [cap(s.slice(4))] : / ạ[.,!]/.test(`${s}.`) && !s.includes('?') ? [`Dạ, ${s[0].toLowerCase()}${s.slice(1)}`] : []),
  // One "ạ" is enough. It may stand after any part, or after all of them.
  politeParts,
]

/** Applies a change to each match on its own. */
function each(s: string, at: RegExp, change: (m: string) => string): string[] {
  return [...s.matchAll(at)].map((m) => s.slice(0, m.index) + change(m[0]) + s.slice(m.index + m[0].length))
}

function politeParts(s: string): string[] {
  // A question tag keeps its "ạ".
  if (/, (có phải|phải|đúng) không/i.test(s)) return []
  const parts = s.match(/[^.,?!]+[.,?!]*\s*/g) ?? []
  const open = parts.map((p, i) => (/^dạ[,.\s]*$|(?<!\p{L})(ơi|chào|alô)[,.!\s]*$/iu.test(p) ? -1 : i)).filter((i) => i >= 0)
  const has = (p: string) => / ạ(?=[.,?!\s]*$)/i.test(p)
  if (open.length < 2 || !parts.some(has)) return []
  return open
    .map((i) => parts.map((p, k) => (k !== i ? p : has(p) ? p.replace(/ ạ(?=[.,?!\s]*$)/i, '') : p.replace(/(?=[.,?!\s]*$)/, ' ạ'))))
    .filter((v) => v.some(has))
    .map((v) => v.join(''))
}

/** No sentence comes near this. It only keeps a careless new rule from running forever. */
const MOST = 200

const cache = new Map<string, string[]>()

/** The sentence itself, then everything the rules make of it, alone and combined. */
export function variants(sentence: string): string[] {
  const known = cache.get(sentence)
  if (known) return known
  const out = [sentence]
  const seen = new Set([normalize(sentence)])
  for (let i = 0; i < out.length && out.length < MOST; i++)
    for (const rule of RULES)
      for (const v of rule(out[i])) {
        const w = cap(v.replace(/([.?!] )(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()))
        if (seen.has(normalize(w))) continue
        seen.add(normalize(w))
        out.push(w)
      }
  cache.set(sentence, out)
  return out
}
