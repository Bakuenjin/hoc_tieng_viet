// npx tsx scripts/check-chapter.ts 7            lists everything that is wrong with chapter 7
// npx tsx scripts/check-chapter.ts 7 accepted   prints every answer that counts as right, to look for wrong ones
// npx tsx scripts/check-chapter.ts 7 print      prints the whole chapter to read it from start to end
import { existsSync } from 'node:fs'
import type { Chapter, Item } from '../src/content/types'
import { problemsIn } from '../src/content/check'
import { acceptedBy, drillsOf, gapsOf, mistakesOf } from '../src/lib/session'
import { tokens } from '../src/lib/vi'

const n = process.argv[2]
const file = new URL(`../src/content/chapter${n}.ts`, import.meta.url)
if (!existsSync(file)) throw new Error(`no chapter ${n} yet`)
const c = Object.values(await import(file.href)).find((x) => (x as Chapter)?.rounds) as Chapter

if (process.argv[3] === 'accepted') {
  for (const i of [...c.rounds.flatMap((r) => r.pattern.items), ...c.story.swap.items, ...(c.talk?.turns.map((t) => t.you) ?? []), ...c.finals]) {
    const more = acceptedBy(i).slice(1)
    if (more.length) console.log(`${i.vi}\n${more.map((v) => `    = ${v}`).join('\n')}`)
  }
} else if (process.argv[3] === 'print') {
  const show = (i: Item) => {
    console.log(`\n${i.vi}   [${i.voice}]\n   ${i.en}   (${i.ask})${i.who ? `   who: ${i.who}` : ''}${i.digits ? `   digits: ${i.digits}` : ''}`)
    if (i.from) console.log(`   from: ${i.from.vi} ${i.from.task}`)
    if (i.reply) console.log(`   reply to: ${i.reply.to.vi} (${i.reply.to.en})\n      not: ${i.reply.not.join('  |  ')}\n      ${i.reply.why}`)
    for (const g of gapsOf(i)) console.log(`   gap: ${tokens(i.vi).map((w, k) => (k === g.at ? '___' : w)).join(' ')}   ${g.options.join(' / ')}\n      ${g.why}`)
    for (const m of mistakesOf(i)) console.log(`   wrong: ${m.vi}   (${[m.at, ...(m.also ?? [])].map((k) => tokens(m.vi)[k]).join(', ')})\n      ${m.why}`)
  }
  const say = (l: { who?: string; scene?: string; vi: string; en: string }) => console.log(`${l.who ?? l.scene}: ${l.vi}   (${l.en})`)
  console.log(`${c.title} / ${c.viTitle}\n${c.goals.join('\n')}\nTask: ${c.task}`)
  for (const r of c.rounds) {
    const { pattern: p } = r
    console.log(`\n\n===== ${r.id} ${r.title}: ${p.title}\n${p.lead}\nRemember: ${p.remember}\n${p.notes.join('\n')}`)
    if (r.note) console.log(`${r.note.title}: ${r.note.body.join(' ')}`)
    for (const f of p.frames) console.log(`${f.slots.map((s) => `[${s.vi}${s.hot ? '*' : ''}: ${s.label}]`).join(' ')}   ${f.en}`)
    p.examples.forEach(say)
    p.items.forEach(show)
  }
  console.log(`\n\n===== Tones\n${c.tonePairs.map((s) => s.map((w) => `${w.vi} (${w.en})`).join('  ')).join('\n')}`)
  console.log(`\n===== Story: ${c.story.title}\n${c.story.intro}\nGloss: ${c.story.gloss.map((g) => `${g.vi} = ${g.en}`).join(', ')}`)
  for (const s of c.story.scenes) (s.title && console.log(`-- ${s.title}`), s.lines.forEach(say))
  for (const q of c.story.questions) console.log(`? ${q.question}\n${q.options.map((o, i) => `   ${i === q.answer ? '*' : ' '} ${o}`).join('\n')}\n   ${q.why}`)
  console.log(`\n===== Change the story: ${c.story.swap.task}`)
  c.story.swap.items.forEach(show)
  console.log(`\n===== Talk: ${c.talk?.title}\n${c.talk?.intro}`)
  for (const t of c.talk?.turns ?? []) (t.they && (console.log(), say(t.they)), show(t.you))
  if (c.talk?.end) say(c.talk.end)
  console.log('\n===== Test')
  c.finals.forEach(show)
} else {
  const found = problemsIn(c)
  console.log(found.join('\n'))
  for (const r of c.rounds) console.log(`\n${r.id} ${r.title}: ${r.words.length} words, ${r.pattern.items.length} sentences, parts: ${drillsOf(r).join(', ')}`)
  console.log(found.length ? `\n${found.length} problems` : '\nno problems')
}
