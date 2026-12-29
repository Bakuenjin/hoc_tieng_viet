import type { Voice } from '../content/types'
import { normalize } from './vi'

/** File lookup key. Punctuation matters for how a sentence is read, so questions stay separate. */
export const audioKey = (text: string, voice: Voice) => `${voice}|${normalize(text)}${text.trim().endsWith('?') ? '?' : ''}`
