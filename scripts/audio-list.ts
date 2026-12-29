// Prints every recording the course needs as JSON, for scripts/make_audio.py.
// With chapter numbers, only what these chapters need, also before they are part of the course: npx tsx scripts/audio-list.ts 14 15
import { allAudio, audioOf } from '../src/content/index'
import type { Chapter } from '../src/content/types'
import { audioKey } from '../src/lib/audio-key'

const wanted = process.argv.slice(2)
const chapters: Chapter[] = []
for (const n of wanted) chapters.push(Object.values(await import(new URL(`../src/content/chapter${n}.ts`, import.meta.url).href)).find((x) => (x as Chapter)?.rounds) as Chapter)
const list = wanted.length ? [...new Map(chapters.flatMap(audioOf).map((a) => [audioKey(a.text, a.voice), a])).values()] : allAudio()
console.log(JSON.stringify(list.map((a) => ({ key: audioKey(a.text, a.voice), text: a.text, voice: a.voice }))))
