// Reads a chapter like a strict editor and lists everything that is wrong with it. Used by the tests and by scripts/check-chapter.ts.
import { judge } from '../lib/answer'
import { seeded } from '../lib/random'
import { acceptedBy, drillSession, drillsOf, gapCue, gapsOf, mistakesOf, otherMeanings, askingFor } from '../lib/session'
import { normalize, plain, tokens } from '../lib/vi'
import { vocabularyUpTo } from './index'
import { NAMES, SELVES } from './people'
import type { Chapter, Item, Round } from './types'

const bold = (s: string) => [...s.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1])
const count = (list: string[]) => list.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())
const most = (list: string[]) => Math.max(0, ...count(list).values())

/** Vietnamese that explanations may mention although it is not taught: what learners will hear, often from the south. */
const MENTIONED = 'tôi bạn mình chiếc cuốn đó vậy ngàn lẻ mồng biếu cứ nâu thanh toán mừng nha'.split(' ')

export function problemsIn(c: Chapter): string[] {
  const out: string[] = []
  const say = (where: string, what: string) => out.push(`${where}: ${what}`)
  const seen = new Map<string, string>()
  const meet = (vi: string, where: string) => seen.set(normalize(vi), where)

  /** Words of a sentence that nobody has taught yet. */
  const open = (s: string, known: Set<string>) => tokens(s).filter((w) => !known.has(w) && !NAMES.includes(w))
  const sentence = (where: string, vi: string, known?: Set<string>) => {
    if (!/^\p{Lu}/u.test(vi)) say(where, `"${vi}" does not start with a capital letter`)
    if (!/[.?!]$/.test(vi)) say(where, `"${vi}" does not end with . ? or !`)
    if (vi !== vi.normalize('NFC')) say(where, `"${vi}" is not in NFC`)
    if (/\s{2}|\s[.,?!]/.test(vi)) say(where, `"${vi}" has a space too many`)
    const un = known ? open(vi, known) : []
    if (un.length) say(where, `"${vi}" uses words that are not taught yet: ${un.join(', ')}`)
  }
  const explained = (where: string, text: string, known: Set<string>) => {
    for (const v of bold(text)) {
      const un = open(v.replace(/\.\.\./g, ' '), known).filter((w) => !MENTIONED.includes(w))
      if (un.length) say(where, `explains with words that are not taught yet: ${un.join(', ')} in "${text}"`)
    }
  }

  const item = (where: string, i: Item, known: Set<string>) => {
    sentence(where, i.vi, known)
    if (!i.en || !i.ask) say(where, `"${i.vi}" needs en and ask`)
    if (!/[.?!]$/.test(i.en)) say(where, `the English "${i.en}" does not end with . ? or !`)
    for (const a of i.alt ?? []) {
      // Someone may well know more than we taught, so other words are welcome here.
      sentence(where, a)
      if (normalize(a) === normalize(i.vi)) say(where, `alt "${a}" is the sentence itself`)
    }
    if (i.from) sentence(where, i.from.vi, known)
    const accepted = acceptedBy(i)
    for (const g of gapsOf(i)) {
      const at = `${where} gap in "${i.vi}"`
      if (g.at < 0) {
        say(at, `the word "${g.options[0]}" is not in the sentence as one word. Words are: ${tokens(i.vi).join(' | ')}`)
        continue
      }
      if (new Set(g.options).size !== 3) say(at, `needs three different options, has ${g.options.join('/')}`)
      const answer = tokens(i.vi)[g.at]
      for (const o of g.options) {
        const un = open(o, known)
        if (un.length) say(at, `option "${o}" is not taught yet`)
        if (tokens(o).length !== 1) say(at, `option "${o}" is not one word`)
        if (o !== answer && judge(tokens(i.vi).with(g.at, o).join(' '), accepted) !== 'wrong') say(at, `option "${o}" makes a sentence that counts as right`)
      }
      if (!bold(g.why).length) say(at, `why does not name a word in **bold**: "${g.why}"`)
      explained(at, g.why, known)
      const cue = gapCue(askingFor(i, g))
      if (new RegExp(`\\b(call|say|calls|says) ${answer}\\b`).test(cue)) say(at, `the cue "${cue}" gives the answer away`)
    }
    if (new Set(gapsOf(i).map((g) => g.at)).size !== gapsOf(i).length) say(where, `"${i.vi}" has two gaps for the same word`)
    if (new Set(mistakesOf(i).map((m) => m.vi)).size !== mistakesOf(i).length) say(where, `"${i.vi}" has the same mistake twice`)
    for (const m of mistakesOf(i)) {
      const at = `${where} mistake "${m.vi}"`
      sentence(at, m.vi, known)
      const [right, wrong] = [tokens(i.vi), tokens(m.vi)]
      if (m.at < 0 || m.also?.some((a) => a < 0)) {
        say(at, `names a word that is not in it as one word. Words are: ${wrong.join(' | ')}`)
        continue
      }
      if (judge(m.vi, accepted) !== 'wrong') say(at, 'counts as a right answer')
      const without = wrong.toSpliced(m.at, 1)
      const repaired =
        without.join(' ') === right.join(' ') ||
        right.some((_, k) => without.toSpliced(k, 0, wrong[m.at]).join(' ') === right.join(' ')) ||
        (wrong.length === right.length && wrong.with(m.at, right[m.at]).join(' ') === right.join(' ')) ||
        (m.also ?? []).some((a) => wrong.with(m.at, wrong[a]).with(a, wrong[m.at]).join(' ') === right.join(' '))
      if (!repaired) say(at, `changing or moving "${wrong[m.at]}" alone does not give "${i.vi}". One mistake per sentence, and "word" has to be the mistake`)
      if (!bold(m.why).length) say(at, `why does not name a word in **bold**: "${m.why}"`)
      explained(at, m.why, known)
    }
    if (i.reply) {
      const at = `${where} reply to "${i.reply.to.vi}"`
      sentence(at, i.reply.to.vi, known)
      if (i.reply.not.length !== 2) say(at, 'needs exactly two answers that do not fit')
      for (const n of i.reply.not) {
        sentence(at, n, known)
        if (judge(n, accepted) !== 'wrong') say(at, `"${n}" counts as the right answer`)
      }
      if (new Set([i.vi, ...i.reply.not]).size !== 3) say(at, 'has the same answer twice')
      explained(at, i.reply.why, known)
    }
    if (i.digits !== undefined && !/^\d[\d.:/ ]*$/.test(i.digits)) say(where, `digits "${i.digits}" should look like 25000 or 7:30`)
  }

  const round = (r: Round) => {
    const known = new Set(vocabularyUpTo(r).map((w) => w.vi))
    const { items, examples } = r.pattern
    if (items.length < 24) say(r.id, `has ${items.length} sentences, needs at least 24`)
    if (examples.length < 4) say(r.id, 'needs at least 4 examples')
    examples.forEach((e) => (sentence(`${r.id} example`, e.vi, known), meet(e.vi, r.id)))
    items.forEach((i) => item(r.id, i, known))
    const twice = [...count(items.map((i) => normalize(i.vi) + (i.vi.endsWith('?') ? '?' : '')))].filter(([, n]) => n > 1)
    if (twice.length) say(r.id, `sentences that appear twice: ${twice.map(([v]) => v).join(', ')}`)
    items.forEach((i) => (meet(i.vi, r.id), i.from && meet(i.from.vi, r.id), i.reply && meet(i.reply.to.vi, r.id)))
    // One prompt, one meaning: whoever sees the situation and the English must be able to know the sentence.
    const asked = new Map<string, Item>()
    for (const i of items) {
      const other = asked.get(`${i.ask}|${i.en}`)
      if (other && judge(i.vi, acceptedBy(other)) === 'wrong') say(r.id, `the same situation and English lead to two sentences: "${other.vi}" and "${i.vi}". Say in ask what is different, or add the other one as alt`)
      asked.set(`${i.ask}|${i.en}`, i)
    }
    const tasks = new Map<string, string>()
    for (const i of items) {
      if (!i.from) continue
      const key = `${i.from.task}|${normalize(i.from.vi)}`
      if (tasks.has(key) && tasks.get(key) !== i.vi) say(r.id, `the same transformation leads to two sentences: ${key}`)
      tasks.set(key, i.vi)
    }
    for (const w of r.words) {
      const n = items.filter((i) => tokens(i.vi).includes(w.vi)).length
      if (n < 2) say(r.id, `the new word "${w.vi}" is used in only ${n} sentences, needs at least 2`)
    }
    const m = items.filter((i) => i.voice === 'm').length / items.length
    if (m < 0.35 || m > 0.65) say(r.id, `voices are not balanced: ${Math.round(m * 100)} % male`)
    for (const i of items) if (otherMeanings(i, r, 2, seeded(1)).length < 2) say(r.id, `no two clearly different meanings to choose from for "${i.vi}" (${i.en})`)
    const drills = drillsOf(r)
    for (const d of ['mean', 'gap', 'spot', 'hear', 'say'] as const) if (!drills.includes(d)) say(r.id, `not enough sentences for the exercise "${d}"`)
    if (!drills.some((d) => ['reply', 'digits', 'change'].includes(d))) say(r.id, 'needs five sentences with reply, digits or from')
    // Whoever always does the same must not get through.
    for (const drill of ['gap', 'spot'] as const) {
      if (!drills.includes(drill)) continue
      const worst = { word: 0, place: 0, reason: 0 }
      for (let s = 0; s < 30; s++) {
        const list = drillSession(r, drill, [], seeded(s)) as { item: Item }[]
        const x = list.map(({ item: i }) => (drill === 'gap' ? { word: tokens(i.vi)[i.gap!.at], place: i.gap!.at, why: i.gap!.why } : { word: tokens(i.wrong!.vi)[i.wrong!.at], place: i.wrong!.at, why: i.wrong!.why }))
        worst.word = Math.max(worst.word, most(x.map((y) => y.word)))
        worst.place = Math.max(worst.place, most(x.map((y) => String(y.place))))
        worst.reason = Math.max(worst.reason, most(x.map((y) => y.why)))
      }
      if (worst.word > 2 || worst.place > 3 || worst.reason > 2) say(r.id, `"${drill}" is predictable: in five tasks the same word up to ${worst.word} times (max 2), the same place ${worst.place} (max 3), the same reason ${worst.reason} (max 2). Add other ${drill === 'gap' ? 'gaps' : 'mistakes'} to more sentences`)
    }
    for (const text of [r.pattern.lead, r.pattern.remember, ...r.pattern.notes, ...(r.note?.body ?? []), ...r.words.map((w) => w.note ?? '')]) explained(r.id, text, known)
    for (const f of r.pattern.frames) {
      if (!f.slots.some((s) => s.hot)) say(r.id, `the frame "${f.en}" has no hot slot`)
      f.slots.forEach((s) => explained(`${r.id} frame`, `**${s.vi}**`, known))
      if (f.slots.length > 6) say(r.id, `the frame "${f.en}" has more than 6 boxes`)
    }
    if (r.pattern.title.length > 24) say(r.id, `the title "${r.pattern.title}" has more than 24 characters and runs off a small phone`)
    if (r.pattern.remember.length > 110) say(r.id, 'remember is longer than 110 characters')
  }

  c.rounds.forEach(round)

  const last = c.rounds[c.rounds.length - 1]
  const known = new Set(vocabularyUpTo(last).map((w) => w.vi))
  const glossed = new Set([...known, ...c.story.gloss.map((g) => g.vi)])
  const lines = c.story.scenes.flatMap((s) => s.lines)
  if (lines.length < 10 || lines.length > 18) say('story', `has ${lines.length} lines, needs 10 to 18`)
  for (const l of lines) {
    sentence('story', l.vi, glossed)
    meet(l.vi, 'story')
  }
  const words = lines.flatMap((l) => tokens(l.vi)).filter((w) => !NAMES.includes(w))
  const strange = words.filter((w) => !known.has(w))
  if (strange.length / words.length > 0.05) say('story', `more than 5 % unknown words: ${strange.join(', ')}`)
  for (const g of c.story.gloss) if (known.has(g.vi)) say('story', `glosses "${g.vi}", which is taught already`)
  if (!lines.some((l) => l.who === c.story.part)) say('story', `nobody is called "${c.story.part}"`)
  if (c.story.questions.length !== 4) say('story', 'needs 4 questions')
  c.story.questions.forEach((q) => {
    if (q.options.length !== 3 || !q.options[q.answer]) say('story', `the question "${q.question}" needs 3 options and a right one`)
    ;[q.question, q.why, ...q.options].forEach((s) => explained('story question', s, glossed))
  })
  if (new Set(c.story.questions.map((q) => q.answer)).size < 2) say('story', 'the right answer always has the same place')
  if (c.story.swap.items.length < 3) say('swap', 'needs at least 3 lines')
  c.story.swap.items.forEach((i) => (item('swap', i, known), meet(i.vi, 'swap')))

  if (!c.talk) say('talk', 'is missing')
  else {
    if (c.talk.turns.length < 5 || c.talk.turns.length > 7) say('talk', `has ${c.talk.turns.length} turns, needs 5 to 7`)
    for (const { they, you } of c.talk.turns) {
      if (they) (sentence('talk', they.vi, known), meet(they.vi, 'talk'))
      item('talk', you, known)
      meet(you.vi, 'talk')
    }
    if (c.talk.end) sentence('talk', c.talk.end.vi, known)
  }

  if (c.finals.length < 12) say('finals', `has ${c.finals.length} sentences, needs at least 12`)
  const finals = new Set<string>()
  for (const f of c.finals) {
    item('final', f, known)
    if (seen.has(normalize(f.vi))) say('final', `"${f.vi}" was already used in ${seen.get(normalize(f.vi))}. The test needs new sentences`)
    if (finals.has(normalize(f.vi))) say('final', `"${f.vi}" appears twice`)
    finals.add(normalize(f.vi))
  }
  const fresh = new Set(c.rounds.flatMap((r) => r.words.map((w) => w.vi)))
  const tested = new Set(c.finals.flatMap((f) => tokens(f.vi)).filter((w) => fresh.has(w)))
  if (tested.size < fresh.size * 0.4) say('finals', `use only ${tested.size} of the ${fresh.size} new words, needs 40 %`)

  if (c.tonePairs.length < 3) say('tones', 'needs at least 3 sets')
  for (const set of c.tonePairs) if (set.length < 2 || set.length > 4 || new Set(set.map((w) => plain(w.vi))).size > 1 || new Set(set.map((w) => w.vi)).size !== set.length) say('tones', `${set.map((w) => w.vi).join('/')}: 2 to 4 words that differ only in their tone`)
  for (const title of [c.story.title, c.talk?.title ?? '', ...c.rounds.map((r) => r.title)]) if (title.length > 22) say('chapter', `the title "${title}" has more than 22 characters and runs off a small phone`)
  if (c.goals.length !== 4) say('chapter', 'needs 4 goals')
  if (!c.task) say('chapter', 'needs a task for real life')

  // A sentence that is right for one prompt must not be the answer to another one with a different meaning.
  for (const r of c.rounds) {
    const meaning = new Map(r.pattern.items.map((i) => [normalize(i.vi), i]))
    for (const i of r.pattern.items)
      for (const v of acceptedBy(i)) {
        const other = meaning.get(normalize(v))
        if (other && other !== i && other.en !== i.en && other.vi.at(-1) === i.vi.at(-1)) say(r.id, `"${v}" is accepted for "${i.en}" but is also the sentence for "${other.en}"`)
      }
  }
  if (c.rounds.some((r) => r.pattern.items.some((i) => gapsOf(i).some((g) => g.options.every((o) => SELVES.includes(o)) && g.by !== 'ask')))) say('chapter', "gaps for con/cháu/em need by: 'ask'")
  return out
}
