import { hasMarks, normalize, plain } from './vi'

export type Verdict =
  | 'right'
  /** Right letters, typed without any accents. */
  | 'plain'
  /** Right letters, wrong accents. */
  | 'accents'
  | 'wrong'

/** Compares typed text with every accepted answer. */
export function judge(input: string, accepted: string[]): Verdict {
  const typed = normalize(input)
  if (!typed) return 'wrong'
  if (accepted.some((a) => normalize(a) === typed)) return 'right'
  if (accepted.some((a) => plain(a) === plain(typed))) return hasMarks(typed) ? 'accents' : 'plain'
  return 'wrong'
}
