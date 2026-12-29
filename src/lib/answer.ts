import { hasMarks, normalize, plain } from './vi'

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

/** Compares typed text with every accepted answer. */
export function judge(input: string, accepted: string[]): Verdict {
  const verdict = compare(input, accepted)
  return verdict === 'wrong' && YES.test(input) ? compare(input.replace(YES, ''), accepted) : verdict
}

function compare(input: string, accepted: string[]): Verdict {
  const typed = normalize(input)
  if (!typed) return 'wrong'
  if (accepted.some((a) => normalize(a) === typed)) return 'right'
  if (accepted.some((a) => plain(a) === plain(typed))) return hasMarks(typed) ? 'accents' : 'plain'
  return 'wrong'
}

/**
 * Right letters without a single accent, so the accent still has to be asked.
 * This includes words that have none: skipping the question would give that away.
 */
export const accentOpen = (input: string, word: string): boolean => !hasMarks(normalize(input)) && plain(input) === plain(word)
