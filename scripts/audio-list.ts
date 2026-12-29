// Prints every text the app needs a recording for, as JSON.
import { allAudio } from '../src/content/index'
import { audioKey } from '../src/lib/audio-key'

console.log(JSON.stringify(allAudio().map((a) => ({ ...a, key: audioKey(a.text, a.voice) })), null, 1))
