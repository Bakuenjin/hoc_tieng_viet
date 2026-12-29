// Vietnamese spelling helpers: tones, plain letters, tone variants, tokens.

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

/** Dictionary entries written as two syllables but learned as one word. */
const MULTI = ['cảm ơn', 'mọi người']

export const nfc = (s: string) => s.normalize('NFC')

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
  return normalize(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
}

export const hasMarks = (s: string) => plain(s) !== normalize(s)

export function toneOf(syllable: string): Tone {
  const d = syllable.toLowerCase().normalize('NFD')
  return TONES.find((t) => MARK[t] && d.includes(MARK[t])) ?? 'ngang'
}

export const syllables = (s: string) => normalize(s).split(' ').filter(Boolean)

/** Words of a sentence, keeping learned two-syllable words together, also when their accents are missing. */
export function tokens(s: string): string[] {
  const out: string[] = []
  for (const w of syllables(s)) {
    const pair = `${out.at(-1)} ${w}`
    if (out.length && MULTI.some((m) => plain(m) === plain(pair))) out[out.length - 1] = pair
    else out.push(w)
  }
  return out
}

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
  return out
}

/** Removes tone marks but keeps ă â ê ô ơ ư. Used to line up a sentence with its tones. */
export const withoutTone = (s: string) => nfc(s.normalize('NFD').replace(TONE_MARKS, ''))
