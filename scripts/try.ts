// npx tsx scripts/try.ts 7 "Cái này bao nhiêu tiền ạ?" "Cái này giá bao nhiêu ạ?" "Bao nhiêu tiền ạ?"
// Says for each answer whether the course would take it as right for this sentence.
import type { Chapter } from '../src/content/types'
import { judge, sentenceIsRight } from '../src/lib/answer'
import { closest, reason } from '../src/lib/correct'
import { acceptedBy } from '../src/lib/session'
import { normalize } from '../src/lib/vi'

const [n, vi, ...answers] = process.argv.slice(2)
const c = Object.values(await import(new URL(`../src/content/chapter${n}.ts`, import.meta.url).href)).find((x) => (x as Chapter)?.rounds) as Chapter
const all = [...c.rounds.flatMap((r) => r.pattern.items), ...c.story.swap.items, ...(c.talk?.turns.map((t) => t.you) ?? []), ...c.finals]
const found = all.filter((i) => normalize(i.vi) === normalize(vi))
if (!found.length) throw new Error(`"${vi}" is not a sentence of chapter ${n}`)
for (const i of found) {
  console.log(`${i.vi}   (${i.ask} / ${i.en})   ${acceptedBy(i).length} accepted answers`)
  for (const a of answers) {
    const right = sentenceIsRight(judge(a, acceptedBy(i)))
    console.log(`  ${right ? 'right' : 'WRONG'}  ${a}${right ? '' : `   → ${closest(a, acceptedBy(i))}   "${reason(i, a, closest(a, acceptedBy(i)), true)}"`}`)
  }
}
