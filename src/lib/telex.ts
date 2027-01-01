// Turns plain keys into Vietnamese letters while typing (Telex): aa is â, as is á, dd is đ.
import { toneOf, withTone, withoutTone, type Tone } from './vi'

const TONE_KEY: Record<string, Tone> = { s: 'sac', f: 'huyen', r: 'hoi', x: 'nga', j: 'nang' }
const HAT: Record<string, string> = { a: 'â', e: 'ê', o: 'ô' }
const HOOK: Record<string, string> = { a: 'ă', o: 'ơ', u: 'ư' }

const START = '(?:ngh|ng|nh|gh|gi|kh|ph|qu|th|tr|ch|[bcdđghklmnprstvx])?'
/** What can be a Vietnamese syllable, finished or not. Anything else, like "Lars", stays as it was typed. */
const SYLLABLE = new RegExp(`^${START}[aăâeêioôơuưy]{1,3}(?:ng|nh|ch|[cmnpt])?$`)
const ONLY_START = new RegExp(`^${START}$`)

const last = (s: string, ok: (c: string) => boolean) => [...s].findLastIndex(ok)
const swap = (s: string, i: number, c: string) => s.slice(0, i) + c + s.slice(i + 1)

/** One more key in a lower-case word. The same key twice takes its mark back, so every letter can still be written. */
function press(word: string, key: string): string {
  const bare = withoutTone(word)
  const tone = toneOf(word)
  const keep = (w: string) => withTone(w, tone)

  if (key === 'd') {
    if (bare[0] === 'd' && (bare === 'd' || SYLLABLE.test(bare))) return keep(`đ${bare.slice(1)}`)
    if (bare === 'đ') return 'dd'
  }
  if (key === 'w' && ONLY_START.test(bare)) return `${bare}ư`
  // The one word of the course that is written as one but has two syllables.
  if (bare === 'alo' && key === 'o') return 'alô'
  if (!SYLLABLE.test(bare)) return word + key

  if (HAT[key]) {
    const i = last(bare, (c) => c === key || c === HAT[key])
    if (i >= 0) return bare[i] === key ? keep(swap(bare, i, HAT[key])) : keep(swap(bare, i, key)) + key
  }
  if (key === 'w') {
    // "thuở" ends here, "nước" goes on: see below.
    if (/uo$/.test(bare)) return keep(bare.replace(/uo$/, 'uơ'))
    if (/uo/.test(bare)) return keep(bare.replace('uo', 'ươ'))
    // "hưu", "cứu"
    if (/uu$/.test(bare)) return keep(bare.replace(/uu$/, 'ưu'))
    if (/ua$/.test(bare) && bare[0] !== 'q') return keep(bare.replace(/ua$/, 'ưa'))
    const i = last(bare, (c) => !!HOOK[c])
    if (i >= 0) return keep(swap(bare, i, HOOK[bare[i]]))
    const hooked = last(bare, (c) => Object.values(HOOK).includes(c))
    if (hooked >= 0) return keep(swap(bare, hooked, withoutHook(bare[hooked]))) + key
  }
  if (TONE_KEY[key]) return tone === TONE_KEY[key] ? bare + key : withTone(bare, TONE_KEY[key])
  if (key === 'z' && tone !== 'ngang') return bare

  // The syllable grows, so a letter or the tone may have to change place: "hòa" and "n" make "hoàn".
  const longer = (/uơ$/.test(bare) && bare[0] !== 'q' ? bare.replace(/uơ$/, 'ươ') : bare) + key
  if (SYLLABLE.test(longer)) return keep(longer)
  // It is no Vietnamese word after all, so the tone was a letter: "bẻ" and "l" are the beginning of "Berlin".
  return tone === 'ngang' ? word + key : bare + LETTER_OF[tone] + key
}
const LETTER_OF: Record<Tone, string> = { ngang: '', sac: 's', huyen: 'f', hoi: 'r', nga: 'x', nang: 'j' }
const withoutHook = (c: string) => Object.keys(HOOK).find((k) => HOOK[k] === c)!

const LETTER = /\p{L}/u

/** The text after one key, or nothing if the browser should just type it. */
export function telex(text: string, caret: number, key: string): { text: string; caret: number } | null {
  if (!/^[a-z]$/i.test(key) || LETTER.test(text[caret] ?? '')) return null
  const before = text.slice(0, caret)
  const word = before.match(/\p{L}+$/u)?.[0] ?? ''
  const low = press(word.toLowerCase(), key.toLowerCase())
  if (low === word.toLowerCase() + key.toLowerCase()) return null
  const first = word[0] ?? key
  const shout = word.length > 1 && word === word.toUpperCase()
  const done = shout ? low.toUpperCase() : first !== first.toLowerCase() ? low[0].toUpperCase() + low.slice(1) : low
  const head = before.slice(0, before.length - word.length) + done
  return { text: head + text.slice(caret), caret: head.length }
}

/** The same, when the key is in the text already. Android keyboards hand over the whole word each time, and only afterwards it can be changed. */
export function telexAfter(before: string, now: string, caret: number): { text: string; caret: number } | null {
  const at = caret - 1
  const oneMore = at >= 0 && now.length === before.length + 1 && now.slice(0, at) === before.slice(0, at) && now.slice(caret) === before.slice(at)
  return oneMore ? telex(before, at, now[at]) : null
}

/** Letters that only come from a Vietnamese keyboard. Whoever has one needs no help from us. */
export const fromVietnameseKeyboard = (s: string) => /[ăđơư\u1EA0-\u1EF9]/i.test(s)
