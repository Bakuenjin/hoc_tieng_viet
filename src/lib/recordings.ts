// Which file says what. With thousands of recordings the list is long, so it comes after the app has started.
import type { Voice } from '../content/types'
import { audioKey } from './audio-key'

let list: Promise<Record<string, string>> | undefined
const files = () => (list ??= import('../content/audio.json').then((m) => m.default as Record<string, string>))

/** The file for this sentence, if it was recorded. */
export const recordingOf = async (text: string, voice: Voice): Promise<string | undefined> => (await files())[audioKey(text, voice)]

export const loadRecordings = () => void files().catch(() => (list = undefined))
