// npx tsx scripts/check-chapter.ts 7            lists everything that is wrong with chapter 7
// npx tsx scripts/check-chapter.ts 7 accepted   prints every answer that counts as right, to look for wrong ones
import { existsSync } from 'node:fs'
import type { Chapter } from '../src/content/types'
import { problemsIn } from '../src/content/check'
import { acceptedBy, drillsOf } from '../src/lib/session'

const n = process.argv[2]
const file = new URL(`../src/content/chapter${n}.ts`, import.meta.url)
if (!existsSync(file)) throw new Error(`no chapter ${n} yet`)
const c = Object.values(await import(file.href)).find((x) => (x as Chapter)?.rounds) as Chapter

if (process.argv[3] === 'accepted') {
  for (const i of [...c.rounds.flatMap((r) => r.pattern.items), ...c.story.swap.items, ...(c.talk?.turns.map((t) => t.you) ?? []), ...c.finals]) {
    const more = acceptedBy(i).slice(1)
    if (more.length) console.log(`${i.vi}\n${more.map((v) => `    = ${v}`).join('\n')}`)
  }
} else {
  const found = problemsIn(c)
  console.log(found.join('\n'))
  for (const r of c.rounds) console.log(`\n${r.id} ${r.title}: ${r.words.length} words, ${r.pattern.items.length} sentences, parts: ${drillsOf(r).join(', ')}`)
  console.log(found.length ? `\n${found.length} problems` : '\nno problems')
}
