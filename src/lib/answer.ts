import { inWords } from '../content/make'
import { hasMarks, normalize, plain, unglue } from './vi'

export type Verdict =
  | 'right'
  /** Right letters, typed without any accents. */
  | 'plain'
  /** Right letters, wrong accents. */
  | 'accents'
  | 'wrong'

/** In a sentence the words count. Accents are corrected, but trying them must never be worse than leaving them out. */
export const sentenceIsRight = (v: Verdict): boolean => v !== 'wrong'

/** "Có ạ, …" or "Vâng, …": whoever answers a question may well begin like that. */
const YES = /^\s*(?:dạ,?\s+)?(?:vâng|vang|có|co|ừ|u)(?:\s+(?:ạ|a))?\s*[,.!]\s*(?=\S)/iu

/** "Không ạ, …" before an answer that says no anyway. */
const NO = /^\s*(?:dạ,?\s+)?(?:không|khong|chưa|chua)(?:\s+(?:ạ|a))?\s*[,.!]\s*(?=.*(?:không|khong|chưa|chua))/iu
/** "Bà ơi, …": whoever speaks to someone may call them first. */
const CALL = /^\s*\p{L}+(?:\s+\p{L}+)?\s+(?:ơi|oi)\s*[,.!]?\s*(?=\S)/iu
/** "Xin lỗi, …" or "Xin lỗi chị, …" */
const SORRY = /^\s*xin (?:lỗi|loi)(?:\s+\p{L}+)?(?:\s+(?:ạ|a))?\s*[,.!]\s*(?=\S)/iu
/** "… thôi bác ạ": the person may be named once more before the "ạ". */
const NAMED = /\s+(?:ông|bà|bố|mẹ|bác|chú|cô|cậu|dì|anh|chị)(?=\s+ạ\s*[.!?]*\s*$)/iu
/** "… không anh?" or "… rồi em ạ": the same at the very end. */
const ASKED = /(?<=(?:không|chưa|gì|đâu|nào|thế|vậy|đấy|đó|nhé|rồi)\s+)(?:ông|bà|bố|mẹ|bác|chú|cô|cậu|dì|anh|chị|em|con|cháu)(?:\s+(?:ạ|ơi))?\s*[.!?]*\s*$/iu

/** Compares typed text with every accepted answer. What is said around it, politely, never makes it wrong. */
export function judge(input: string, accepted: string[]): Verdict {
  const verdict = compare(input, accepted)
  if (verdict !== 'wrong') return verdict
  for (const extra of [YES, NO, CALL, SORRY, NAMED, ASKED]) {
    if (!extra.test(input)) continue
    const without = compare(input.replace(extra, ''), accepted)
    if (without !== 'wrong') return without
  }
  return 'wrong'
}

/**
 * Another word for the same thing, on the left, and the one the course uses. Mostly words from the south.
 * They are not taught, but whoever knows them is right.
 */
const SAME: [string, string][] = [
  ['tới', 'đến'],
  ['chờ', 'đợi'],
  ['bởi vì', 'vì'],
  ['tại vì', 'vì'],
  ['vì sao', 'tại sao'],
  ['sao', 'tại sao'],
  ['lúc', 'khi'],
  ['đó', 'đấy'],
  ['vậy', 'thế'],
  ['chiếc', 'cái'],
  ['cuốn', 'quyển'],
  ['ngàn', 'nghìn'],
  ['lẻ', 'linh'],
  ['nhăm', 'lăm'],
  ['ký', 'cân'],
  ['trái', 'quả'],
  ['trái cây', 'hoa quả'],
  ['ly', 'cốc'],
  ['tô', 'bát'],
  ['mắc', 'đắt'],
  ['trễ', 'muộn'],
  ['vô', 'vào'],
  ['quẹo', 'rẽ'],
  ['mập', 'béo'],
  ['ốm', 'gầy'],
  ['giùm', 'giúp'],
  ['xe hơi', 'ô tô'],
  ['xe lửa', 'tàu'],
  ['tàu hỏa', 'tàu'],
  ['nhà thuốc', 'hiệu thuốc'],
  ['phòng tắm', 'nhà tắm'],
  ['thanh toán', 'tính tiền'],
  ['a lô', 'alô'],
  ['tv', 'ti vi'],
  ['vô tuyến', 'ti vi'],
  ['điện', 'đèn'],
  ['chén', 'bát'],
  ['nha', 'nhé'],
  ['nhưng mà', 'nhưng'],
  ['mồng', 'mùng'],
  ['ngày', 'mùng'],
  ['thiếu', 'kém'],
  ['giờ ba mươi', 'giờ rưỡi'],
  ['dù', 'ô'],
  ['lớn', 'to'],
  ['chụp hình', 'chụp ảnh'],
  ['hình', 'ảnh'],
  ['đá banh', 'đá bóng'],
  ['hằng ngày', 'mỗi ngày'],
  ['hàng ngày', 'mỗi ngày'],
]

/** The sentence itself, and with the words of the course put in for others. */
function readings(typed: string): string[] {
  const out = [typed]
  for (const [other, ours] of SAME)
    // Spelled the way the sentence is by now, or "ly" would never be found.
    for (const [from, to] of [[spelled(other), spelled(ours)], [plain(spelled(other)), plain(spelled(ours))]])
      for (const s of [...out]) {
        if (out.length >= 64) return out
        const at = new RegExp(`(?<!\\p{L})${from}(?!\\p{L})`, 'gu')
        const next = s.replace(at, to)
        if (next !== s && !out.includes(next)) out.push(next)
      }
  return out
}

/** "kĩ sư" and "kỹ sư", "Mĩ" and "Mỹ": after a consonant, i and y are the same letter. */
const Y: Record<string, string> = { y: 'i', ý: 'í', ỳ: 'ì', ỷ: 'ỉ', ỹ: 'ĩ', ỵ: 'ị' }
const spelled = (s: string) => normalize(s).replace(/(?<=[bcdđghklmnprstvx])[yýỳỷỹỵ](?!\p{L})/gu, (y) => Y[y])

/** "31 tuổi", "25.000": numbers may be typed as digits. One that starts with 0 is read digit by digit. */
const spellOut = (s: string) =>
  // "200k", "2kg", "200.000đ"
  s
    .replace(/(\d)\s*k(?!\p{L})/giu, '$1 nghìn')
    // "7:30", "7h30", "7h", "21/10", "thứ 4"
    .replace(/(?<!\d)(\d{1,2})\s*[:h]\s*0?(\d{1,2})(?!\d)/giu, '$1 giờ $2')
    .replace(/(?<!\d)(\d{1,2})\s*h(?!\p{L})/giu, '$1 giờ')
    .replace(/(?<!\d)(?:(ngày|mùng|mồng) )?0?(\d{1,2})\/0?(\d{1,2})(?!\d)/giu, (_, day: string | undefined, d: string, m: string) => `${day ?? 'ngày'} ${d} tháng ${m}`)
    .replace(/(?<!\p{L})(thứ|tháng) 0?4(?!\d)/giu, '$1 tư')
    .replace(/(\d)\s*kg(?!\p{L})/giu, '$1 cân')
    .replace(/(\d)\s*(?:đ|vnd|vnđ)(?!\p{L})/giu, '$1')
    .replace(/\d{1,3}(?:[.,]\d{3})+|\d+/g, (n) => {
    const digits = n.replace(/\D/g, '')
    return digits.length > 9 || /^0\d/.test(digits) ? [...digits].map((d) => inWords(Number(d))).join(' ') : inWords(Number(digits))
  })

const ready = new WeakMap<string[], { all: Set<string>; loose: Set<string> }>()
/** The accepted answers, made comparable once and not for every try. */
function prepared(accepted: string[]) {
  const known = ready.get(accepted)
  if (known) return known
  const all = new Set(accepted.map(spelled))
  const made = { all, loose: new Set([...all].map(plain)) }
  ready.set(accepted, made)
  return made
}

function compare(input: string, accepted: string[]): Verdict {
  const typed = spelled(unglue(spellOut(input)))
  if (!typed) return 'wrong'
  const { all, loose } = prepared(accepted)
  if (all.has(typed)) return 'right'
  if (loose.has(plain(typed))) return hasMarks(typed) ? 'accents' : 'plain'
  const others = readings(typed).slice(1)
  if (others.some((s) => all.has(s))) return 'right'
  if (others.some((s) => loose.has(plain(s)))) return hasMarks(typed) ? 'accents' : 'plain'
  return 'wrong'
}

/**
 * Right letters without a single accent, so the accent still has to be asked.
 * This includes words that have none: skipping the question would give that away.
 */
export const accentOpen = (input: string, word: string): boolean => !hasMarks(normalize(input)) && plain(input) === plain(word)
