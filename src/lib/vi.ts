// Vietnamese spelling helpers: tones, plain letters, tone variants, tokens.
import { COMPOUNDS, PEOPLE, SINGLES } from '../content/syllabus'

export type Tone = 'ngang' | 'huyen' | 'sac' | 'hoi' | 'nga' | 'nang'

export const TONES: Tone[] = ['ngang', 'huyen', 'sac', 'hoi', 'nga', 'nang']

const MARK: Record<Tone, string> = {
  ngang: '',
  huyen: '\u0300',
  sac: '\u0301',
  hoi: '\u0309',
  nga: '\u0303',
  nang: '\u0323',
}
const TONE_MARKS = /[\u0300\u0301\u0309\u0303\u0323]/g
const QUALITY = /[\u0302\u0306\u031b]/
const VOWEL = /[aeiouy]/

/** "khoẻ", "hoà", "thuỷ": the newer way to place the mark, and the only one an iPhone can type. In "quý" the u belongs to the q. */
const NEWER = /o[àáảãạèéẻẽẹ](?!\p{L})|(?<!q)u[ỳýỷỹỵ](?!\p{L})/giu

/** One form for every text: composed letters, and the mark where the course puts it, as in "khỏe", "hòa", "thủy". */
export const nfc = (s: string) =>
  s.normalize('NFC').replace(NEWER, ([first, second]) => {
    const [letter, mark] = second.normalize('NFD')
    return (first + mark).normalize('NFC') + letter
  })

/** Lower case, no punctuation, single spaces. */
export function normalize(s: string): string {
  return nfc(s)
    .toLowerCase()
    .replace(/[.,!?;:"“”„'’()…]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Only the plain letters: "đây" becomes "day". */
export function plain(s: string): string {
  const known = plained.get(s)
  if (known !== undefined) return known
  const out = normalize(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
  if (plained.size > 20000) plained.clear()
  plained.set(s, out)
  return out
}
const plained = new Map<string, string>()

export const hasMarks = (s: string) => plain(s) !== normalize(s)

export function toneOf(syllable: string): Tone {
  const d = syllable.toLowerCase().normalize('NFD')
  return TONES.find((t) => MARK[t] && d.includes(MARK[t])) ?? 'ngang'
}

export const syllables = (s: string) => normalize(s).split(' ').filter(Boolean)

/** Learned words of several syllables, by their plain letters. */
const MULTI = new Map<string, string[][]>()
for (const w of COMPOUNDS) MULTI.set(plain(w), [...(MULTI.get(plain(w)) ?? []), syllables(w)])
const LONGEST = Math.max(...COMPOUNDS.map((w) => syllables(w).length))

const KNOWN = new Set([...SINGLES, ...PEOPLE])

/** The accents may be missing, or one of them may be wrong. "Nam này" is still not "năm nay". */
function compoundCost(part: string[]): number | undefined {
  const known = MULTI.get(plain(part.join(' ')))
  if (!known) return undefined
  if (known.some((w) => w.every((s, i) => s === part[i]))) return 1
  if (part.every((s) => !hasMarks(s))) return 1.2
  // "có giáo viên" is "có" and "giáo viên", not a misspelt "cô giáo" and a "viên".
  return !part.every((s) => KNOWN.has(s)) && known.some((w) => w.filter((s, i) => s !== part[i]).length <= 1) ? 1.5 : undefined
}

const KNOWN_PLAIN = new Set(SINGLES.map(plain))
const isWord = (s: string) => KNOWN.has(s) || (!hasMarks(s) && KNOWN_PLAIN.has(s))

/** As few words as possible, and as few unknown ones: "phòng khách sạn" is a "phòng" in a "khách sạn", not a "phòng khách" and a "sạn". */
function split(all: string[]): string[] {
  const best: { cost: number; take: number }[] = Array(all.length + 1)
  best[all.length] = { cost: 0, take: 0 }
  for (let i = all.length - 1; i >= 0; i--) {
    best[i] = { cost: best[i + 1].cost + (isWord(all[i]) ? 1 : 10), take: 1 }
    for (let n = 2; n <= Math.min(LONGEST, all.length - i); n++) {
      const own = compoundCost(all.slice(i, i + n))
      // Among equals, the longer word first.
      if (own !== undefined && best[i + n].cost + own <= best[i].cost) best[i] = { cost: best[i + n].cost + own, take: n }
    }
  }
  const out: string[] = []
  for (let i = 0; i < all.length; i += best[i].take) out.push(all.slice(i, i + best[i].take).join(' '))
  return out
}

const seen = new Map<string, string[]>()

/** Words of a sentence, keeping learned words of several syllables together, also when their accents are missing. */
export function tokens(s: string): string[] {
  const known = seen.get(s)
  if (known) return [...known]
  // A longer word never goes on after a comma or a full stop.
  const out = s.split(/[.,!?;:…]/).flatMap((part) => split(syllables(part)))
  if (seen.size > 20000) seen.clear()
  seen.set(s, out)
  return [...out]
}

/** One syllable, in plain letters. "doan" could be "đồ ăn", but it is "đoạn". */
const SYLLABLE = /^(?:ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnprstvx])?[aeiouy]{1,3}(?:ng|nh|ch|[cmnpt])?$/

const JOINED = new Map(COMPOUNDS.map((w) => [plain(w).replace(/ /g, ''), w]))

/** "Sapa", "Hanoi", "xinloi": longer words written in one go are taken apart. */
export const unglue = (s: string): string =>
  s.replace(/\p{L}{4,}/gu, (w) => {
    const whole = JOINED.get(plain(w))
    if (!whole || SYLLABLE.test(plain(w))) return w
    // The letters stay as they were typed, only the gaps come back.
    let at = 0
    const letters = [...nfc(w)]
    return whole.split(' ').map((part) => letters.slice(at, (at += [...part].length)).join('')).join(' ')
  })

interface Letter {
  base: string
  quality: string
}

/** Splits a syllable into letters without the tone, plus the letter that carries the tone. */
function letters(syllable: string): { list: Letter[]; carrier: number } {
  const list: Letter[] = []
  let marked = -1
  for (const ch of syllable.toLowerCase().normalize('NFD')) {
    if (/[\u0300-\u036f]/.test(ch)) {
      if (QUALITY.test(ch)) list[list.length - 1].quality += ch
      else marked = list.length - 1
    } else list.push({ base: ch, quality: '' })
  }
  if (marked >= 0) return { list, carrier: marked }

  // No tone mark yet: find where one would go.
  const start = /^(qu|gi(?=[aeiouy]))/.test(list.map((l) => l.base).join('')) ? 2 : 0
  const vowels = list.map((l, i) => (i >= start && VOWEL.test(l.base) ? i : -1)).filter((i) => i >= 0)
  const withQuality = vowels.filter((i) => list[i].quality)
  if (withQuality.length) return { list, carrier: withQuality[withQuality.length - 1] }
  const last = vowels[vowels.length - 1] ?? 0
  const open = last === list.length - 1
  return { list, carrier: open && vowels.length > 1 ? vowels[vowels.length - 2] : last }
}

const join = (list: Letter[], carrier: number, tone: Tone) =>
  nfc(list.map((l, i) => l.base + l.quality + (i === carrier ? MARK[tone] : '')).join(''))

export function withTone(syllable: string, tone: Tone): string {
  const { list, carrier } = letters(syllable)
  return join(list, carrier, tone)
}

/** Syllables ending in p, t, c or ch can only carry sắc or nặng. */
export const possibleTones = (syllable: string): Tone[] =>
  /(p|t|c|ch)$/.test(plain(syllable)) ? ['sac', 'nang'] : TONES

const SWAPS: Record<string, string[]> = {
  a: ['', '\u0302', '\u0306'],
  e: ['', '\u0302'],
  o: ['', '\u0302', '\u031b'],
  u: ['', '\u031b'],
}

function qualityVariants(syllable: string): string[] {
  const { list, carrier } = letters(syllable)
  const tone = toneOf(syllable)
  const { base, quality } = list[carrier]
  return (SWAPS[base] ?? [])
    .filter((q) => q !== quality)
    .map((q) => join(list.map((l, i) => (i === carrier ? { base, quality: q } : l)), carrier, tone))
}

/** Other spellings with the same plain letters. Tone changes come first. */
export function lookalikes(word: string): string[] {
  const parts = nfc(word.toLowerCase()).split(' ')
  const out: string[] = []
  const add = (i: number, s: string) => {
    const w = parts.map((p, k) => (k === i ? s : p)).join(' ')
    if (w !== parts.join(' ') && !out.includes(w)) out.push(w)
  }
  parts.forEach((p, i) => possibleTones(p).forEach((t) => add(i, withTone(p, t))))
  parts.forEach((p, i) => qualityVariants(p).forEach((s) => add(i, s)))
  // "ít" can only become "ịt". Two choices are no real question, so tones that never occur there help out.
  if (out.length < 3) TONES.forEach((t) => add(0, withTone(parts[0], t)))
  return out
}

/** Removes tone marks but keeps ă â ê ô ơ ư. Used to line up a sentence with its tones. */
export const withoutTone = (s: string) => nfc(s.normalize('NFD').replace(TONE_MARKS, ''))
