// Builds practice sessions. Pure functions with an injectable random source.
import { ALL_WORDS, CHAPTERS, roundById, ROUNDS, vocabularyUpTo } from '../content/index'
import { cap, NAMES, SELVES, TREE, type TreeNode } from '../content/people'
import type { Chapter, Gap, Item, Mistake, Round, Voice, Word } from '../content/types'
import type { Text } from './lang'
import type { Drill } from './progress'
import { pick, seeded, shuffle, type Rng } from './random'
import { sentencesFor, tonesOf, type Spot } from './spots'
import { variants } from './variants'
import { lookalikes, normalize, tokens, toneOf } from './vi'

export type Exercise = { topicId: string } & (
  | { type: 'say' | 'change' | 'hear'; item: Item; tiles: string[] }
  | { type: 'gap'; item: Item; options: string[] }
  | { type: 'spot'; item: Item }
  | { type: 'who'; item: Item; options: string[] }
  | { type: 'mean'; item: Item; options: string[] }
  | { type: 'reply'; item: Item; options: string[] }
  | { type: 'digits'; item: Item }
  | { type: 'family'; node: TreeNode; ask: 'them' | 'self'; options: string[] }
)

export const DRILL_NAMES: Record<Drill, Text> = {
  mean: 'Understand it',
  gap: 'Fill the gap',
  change: 'Turn it around',
  spot: 'Find the mistake',
  reply: 'Find the answer',
  digits: 'Catch the number',
  who: 'Who is talking?',
  family: 'Family tree',
  hear: 'Write what you hear',
  say: 'Build your own',
}

const ORDER = Object.keys(DRILL_NAMES) as Drill[]

export const DRILL_SIZE = 5
const MIX_SIZE = 10
const PRONOUNS = ['con', 'cháu', 'em', 'anh', 'chị', 'bác', 'chú', 'cô', 'cậu', 'dì', 'tôi', 'bạn']
/** A lesson has at most so many parts. */
export const MOST_PARTS = 7
/** What stays when a lesson could have more parts than that. */
const KEEP: Drill[] = ['say', 'gap', 'mean', 'hear', 'digits', 'family', 'reply', 'spot', 'change', 'who']

/** Tiles for a sentence, with believable extra words. */
export function tilesFor(item: Item, known: string[], rng: Rng, extra = 3): string[] {
  const need = tokens(item.vi)
  const spare = (w: string) => known.includes(w) && !need.includes(w) && !NAMES.includes(w)
  const from = (list: string[], n: number) => pick([...new Set(list)].filter((w) => spare(w) && !more.includes(w)), Math.max(0, n), rng)
  const more: string[] = []
  // A long sentence can take one more.
  const room = extra + (need.length > 6 ? 1 : 0)
  // Who am I, who are you? That is always worth a thought.
  if (need.some((w) => PRONOUNS.includes(w))) more.push(...from(PRONOUNS, room > 3 ? 2 : 1))
  // Words that tempt here: from the gaps and the usual mistakes. Then one that another right answer needs.
  more.push(...from([...gapsOf(item).flatMap((g) => g.options), ...mistakesOf(item).flatMap((m) => tokens(m.vi))], 2 - (more.length > 1 ? 1 : 0)))
  more.push(...from((item.alt ?? []).flatMap(tokens), Math.min(1, room - more.length)))
  // The rest are words that were learned lately.
  more.push(...from(known.slice(-40), room - more.length))
  return shuffle([...need, ...more], rng)
}

const words = (r: Round) => vocabularyUpTo(r).map((w) => w.vi)

const FITS: Record<Exclude<Drill, 'family'>, (i: Item) => boolean> = {
  gap: (i) => gapsOf(i).length > 0,
  change: (i) => !!i.from,
  spot: (i) => mistakesOf(i).length > 0,
  mean: () => true,
  reply: (i) => !!i.reply,
  digits: (i) => !!i.digits,
  who: (i) => !!i.who,
  hear: () => true,
  say: () => true,
}

// ---- Not always the same question

const present = <T,>(x: T | undefined): x is T => x !== undefined
export const gapsOf = (i: Item): Gap[] => [i.gap, ...(i.gaps ?? [])].filter(present)
export const mistakesOf = (i: Item): Mistake[] => [i.wrong, ...(i.wrongs ?? [])].filter(present)

/** The sentence with this gap or mistake as the one that is asked for. The others stay known. */
export const askingFor = (i: Item, gap: Gap): Item => ({ ...i, gap, gaps: gapsOf(i).filter((g) => g !== gap) })
export const spoiledBy = (i: Item, wrong: Mistake): Item => ({ ...i, wrong, wrongs: mistakesOf(i).filter((m) => m !== wrong) })

/** What a question is about. If two questions share it, the second one is answered without thinking. */
function traits(drill: 'gap' | 'spot', i: Item, x: Gap | Mistake): string[] {
  const word = tokens(drill === 'gap' ? i.vi : (x as Mistake).vi)[x.at]
  const person = x.by === 'ask' || (SELVES.includes(word) && x.at === 0)
  const kind = !person ? `word ${word}` : (drill === 'gap' ? (x as Gap).options : [word, tokens(i.vi)[x.at]]).every((o) => SELVES.includes(o)) ? 'self' : 'them'
  return [kind, `word ${word}`, `at ${x.at}`, `why ${x.why}`]
}

/** Remembers what was asked, so that the next question is about something else. */
export function varied(rng: Rng) {
  const asked = new Map<string, number>()
  /** The best question among the first sentences of the queue. The sentence leaves the queue. */
  return (drill: 'gap' | 'spot', queue: Item[], ok: (i: Item) => boolean = () => true): Item | undefined => {
    let best: { score: number; item: Item; made: Item; traits: string[] } | undefined
    queue.filter((i) => ok(i) && (drill === 'gap' ? gapsOf(i) : mistakesOf(i)).length).slice(0, 14).forEach((item, k) => {
      for (const x of drill === 'gap' ? gapsOf(item) : mistakesOf(item)) {
        const about = traits(drill, item, x)
        const score = about.reduce((sum, a) => sum + 2 * (asked.get(a) ?? 0) ** 2, 0) + k * 0.05 + rng()
        if (!best || score < best.score) best = { score, item, made: drill === 'gap' ? askingFor(item, x as Gap) : spoiledBy(item, x as Mistake), traits: about }
      }
    })
    if (!best) return undefined
    best.traits.forEach((a) => asked.set(a, (asked.get(a) ?? 0) + 1))
    queue.splice(queue.indexOf(best.item), 1)
    return best.made
  }
}

const whos = (r: Round) => [...new Set(r.pattern.items.flatMap((i) => i.who ?? []))]

/** The kinds of exercise a topic has enough sentences for. */
/** Sentences whose meaning can be asked: two others in the lesson have to mean something clearly different. */
const asksMeaning = new WeakMap<Round, Set<Item>>()
function clear(r: Round): Set<Item> {
  let known = asksMeaning.get(r)
  if (!known) asksMeaning.set(r, (known = new Set(r.pattern.items.filter((i) => otherMeanings(i, r, 2, seeded(1)).length === 2 && otherMeanings(i, r, 2, seeded(2)).length === 2))))
  return known
}

/** Which sentences of the lesson can be used for this exercise? */
const fits = (d: Exclude<Drill, 'family'>, r: Round) => (d === 'mean' ? (i: Item) => clear(r).has(i) : FITS[d])

export const drillsOf = (r: Round): Drill[] =>
  KEEP.filter((d) => (d === 'family' ? !!r.family : d === 'who' ? whos(r).length >= 4 : r.pattern.items.filter(fits(d, r)).length >= DRILL_SIZE))
    .slice(0, MOST_PARTS)
    .sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))

/** They say little about which sentence it is, in English and in German. */
const EMPTY = 'so very please the a an already now then really sehr bitte der die das den dem ein eine einen einem schon jetzt dann wirklich denn mal'.split(' ')
/** The words that carry the meaning of a sentence. */
const gist = (en: string) => new Set(en.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, ' ').split(' ').filter((w) => w && !EMPTY.includes(w)))
const within = (a: Set<string>, b: Set<string>) => [...a].every((w) => b.has(w))

/** Meanings of other sentences of the lesson: close enough to have to listen, and surely different. */
export function otherMeanings(item: Item, r: Round, n: number, rng: Rng): string[] {
  const mine = gist(item.en)
  const seen = new Set<string>()
  const near = shuffle(r.pattern.items, rng)
    .filter((o) => {
      const theirs = gist(o.en)
      if (seen.has(o.en) || item.alsoMeans?.includes(o.en) || within(mine, theirs) || within(theirs, mine)) return false
      return !!seen.add(o.en)
    })
    .map((o) => ({ en: o.en, score: [...gist(o.en)].filter((w) => mine.has(w)).length + (o.en.at(-1) === item.en.at(-1) ? 1.5 : 0) - Math.abs(o.en.length - item.en.length) / 25 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((o) => o.en)
  const out: string[] = []
  // The two wrong ones must differ from each other as well.
  for (const en of shuffle(near, rng)) if (out.length < n && !out.some((o) => within(gist(o), gist(en)) || within(gist(en), gist(o)))) out.push(en)
  return out
}

function make(drill: Exclude<Drill, 'family'>, item: Item, r: Round, rng: Rng, extra = 3): Exercise {
  if (drill === 'gap') return { type: 'gap', topicId: r.id, item, options: shuffle(item.gap!.options, rng) }
  if (drill === 'spot') return { type: 'spot', topicId: r.id, item }
  if (drill === 'mean') {
    let others = otherMeanings(item, r, 2, rng)
    for (let s = 0; others.length < 2 && s < 5; s++) others = otherMeanings(item, r, 2, seeded(s))
    return { type: 'mean', topicId: r.id, item, options: shuffle([item.en, ...others], rng) }
  }
  if (drill === 'reply') return { type: 'reply', topicId: r.id, item, options: shuffle([item.vi, ...item.reply!.not], rng) }
  if (drill === 'digits') return { type: 'digits', topicId: r.id, item }
  if (drill === 'who') return { type: 'who', topicId: r.id, item, options: shuffle([item.who!, ...pick(whos(r).filter((w) => w !== item.who), 2, rng)], rng) }
  return { type: drill, topicId: r.id, item, tiles: tilesFor(item, words(r), rng, extra) }
}

function familyQuestions(r: Round, n: number, rng: Rng): Exercise[] {
  return pick(TREE, n, rng).map((node, i) => {
    const ask = i % 2 ? 'self' : 'them'
    const right = ask === 'them' ? node.vi : node.self
    const pool = ask === 'self' ? ['con', 'cháu', 'em'] : [...new Set(TREE.map((t) => t.vi))]
    return { type: 'family', topicId: r.id, node, ask, options: shuffle([right, ...pick(pool.filter((o) => o !== right), 2, rng)], rng) }
  })
}

/** Unseen sentences first. */
const inOrder = (items: Item[], seen: string[], rng: Rng) => [...shuffle(items.filter((i) => !seen.includes(i.vi)), rng), ...shuffle(items.filter((i) => seen.includes(i.vi)), rng)]

/** Five exercises of one kind. */
export function drillSession(r: Round, drill: Drill, seen: string[], rng: Rng = Math.random): Exercise[] {
  if (drill === 'family') return familyQuestions(r, DRILL_SIZE, rng)
  const queue = inOrder(r.pattern.items.filter(fits(drill, r)), seen, rng)
  if (drill !== 'gap' && drill !== 'spot') return queue.slice(0, DRILL_SIZE).map((i) => make(drill, i, r, rng))
  const next = varied(rng)
  return Array.from({ length: DRILL_SIZE }, () => next(drill, queue)).filter(present).map((i) => make(drill, i, r, rng))
}

/** Ten exercises of all kinds. Every sentence at most once, easier ones first, then building freely. */
export function mixSession(r: Round, seen: string[], rng: Rng = Math.random): Exercise[] {
  const queue = inOrder(r.pattern.items, seen, rng)
  const take = (ok: (i: Item) => boolean): Item | undefined => {
    const k = queue.findIndex(ok)
    return k < 0 ? undefined : queue.splice(k, 1)[0]
  }
  const next = varied(rng)
  const has = drillsOf(r)
  const out: Exercise[] = has.includes('family') ? familyQuestions(r, 2, rng) : []
  const plan: [Exclude<Drill, 'family'>, number][] = [['mean', 1], ['who', 1], ['digits', 1], ['reply', 1], ['gap', 2], ['spot', 1], ['change', 1], ['hear', 1]]
  for (const [drill, n] of plan)
    for (let k = 0; k < n && has.includes(drill); k++) {
      const i = drill === 'gap' || drill === 'spot' ? next(drill, queue) : take(fits(drill, r))
      if (i) out.push(make(drill, i, r, rng))
    }
  const warm = shuffle(out, rng).slice(0, MIX_SIZE - 2)
  while (warm.length < MIX_SIZE) {
    const i = take(() => true)
    if (!i) break
    warm.push(make('say', i, r, rng))
  }
  return warm
}

/**
 * Ten exercises from what is finished, as many different topics as possible: some of the latest, some that are shaky,
 * and the rest from anywhere before. So nothing from long ago is ever lost.
 */
export function reviewSession(rounds: Round[], seen: (id: string) => string[], shaky: (id: string) => boolean = () => false, rng: Rng = Math.random): Exercise[] {
  const late = shuffle(rounds.slice(-4), rng)
  const order = [...new Set([...late.slice(0, 3), ...shuffle(rounds.filter((r) => shaky(r.id)), rng).slice(0, 3), ...shuffle(rounds, rng)])].slice(0, MIX_SIZE)
  const queues = order.map((r) => mixSession(r, seen(r.id), rng))
  const out: Exercise[] = []
  const kinds = new Map<string, number>()
  while (out.length < MIX_SIZE && queues.some((q) => q.length))
    for (const q of queues) {
      if (out.length === MIX_SIZE || !q.length) continue
      // Not the same kind of exercise all the time.
      const k = q.reduce((best, e, i) => ((kinds.get(e.type) ?? 0) < (kinds.get(q[best].type) ?? 0) ? i : best), 0)
      const [e] = q.splice(k, 1)
      kinds.set(e.type, (kinds.get(e.type) ?? 0) + 1)
      out.push(e)
    }
  return shuffle(out, rng)
}

/** Five sentences around one weak spot. */
export function spotSession(key: string, spot: Spot, rng: Rng = Math.random): Exercise[] {
  const [kind, rest] = key.split(':')
  return pick(sentencesFor(key, spot).slice(0, 24), DRILL_SIZE, rng).map(({ item, topicId }, i) => {
    const r = roundById(topicId)!
    // The gap that asks for exactly these words.
    const mixed = kind === 'self' ? SELVES : kind === 'swap' ? rest.split('|') : []
    const gap = gapsOf(item).find((g) => mixed.includes(tokens(item.vi)[g.at]) && g.options.filter((o) => mixed.includes(o)).length > 1)
    const wrong = mistakesOf(item)[0]
    if (i % 2 === 0 && gap) return make('gap', askingFor(item, gap), r, rng)
    if (i % 2 === 0 && wrong && kind !== 'polite') return make('spot', item, r, rng)
    return make(item.from && kind === 'order' ? 'change' : 'say', item, r, rng)
  })
}

/** A few sentences from topics that already work, for the daily refresh. */
export function refreshSentences(rounds: Round[], n: number, rng: Rng = Math.random): Exercise[] {
  return pick(rounds.flatMap((r) => r.pattern.items.map((i) => ({ i, r }))), n, rng).map(({ i, r }) => make('say', i, r, rng))
}

/** Seven held-back sentences with more distractors. Unseen ones first. */
export function testSession(c: Chapter, seen: string[], size: number, rng: Rng = Math.random): Exercise[] {
  const last = c.rounds[c.rounds.length - 1]
  return inOrder(c.finals, seen, rng).slice(0, size).map((item) => make('say', item, last, rng, 5))
}

/** What the learner says in the conversation of a chapter. */
export function talkSession(c: Chapter, rng: Rng = Math.random): Exercise[] {
  const last = c.rounds[c.rounds.length - 1]
  // No topic: a conversation mixes everything, so no single rule belongs next to it.
  return c.talk!.turns.map((x) => ({ ...make('say', x.you, last, rng, 4), topicId: '' }))
}

export function swapSession(c: Chapter, rng: Rng = Math.random): Exercise[] {
  const last = c.rounds[c.rounds.length - 1]
  return c.story.swap.items.map((item) => make('say', item, last, rng, 4))
}

/** The one thing a learner has to know to fill the gap. For people, that is the situation. For all other words, it is the meaning. */
export function gapCue(item: Item): string {
  const { at, by } = item.gap!
  const answer = tokens(item.vi)[at]
  // "các" is the exception: only the situation tells that there are several people.
  return by === 'ask' || (SELVES.includes(answer) && item.gap!.options.every((o) => SELVES.includes(o))) || answer === 'các' ? item.ask : item.en
}

/** The situation, wherever a wrong person would be a possible mistake. It is shown for the other mistakes too, or it would give the answer away. */
export const spotCue = (item: Item): string | undefined => (mistakesOf(item).some((m) => m.by === 'ask' || SELVES.includes(tokens(m.vi)[m.at])) ? item.ask : undefined)

/** Everything that is right: our sentence, the alternatives written next to it, and what the rules allow for each of them. */
export function acceptedBy(item: Item): string[] {
  const stop = item.vi.match(/[.?!]$/)?.[0] ?? '.'
  const ours = [item.vi, ...(item.alt ?? []).map((a) => cap(/[.?!]$/.test(a) ? a : a + stop))]
  return [...new Set([...ours, ...ours.flatMap(variants)])]
}

/** Is this order of tiles one of the accepted answers? */
export const accepts = (item: Item, given: string, heard = false) => (heard ? [item.vi] : acceptedBy(item)).some((a) => normalize(a) === normalize(given))

// ---- Learning words

/** Choices for "which spelling is it?": real course words first, then other tones. */
export function spellingOptions(word: string, rng: Rng = Math.random): string[] {
  const others = lookalikes(word)
  const real = others.filter((o) => ALL_WORDS.some((w) => w.vi === o))
  const rest = pick(others.slice(0, 6).filter((o) => !real.includes(o)), 3, rng)
  return shuffle([word, ...real, ...rest].slice(0, 4), rng)
}

export const roundOf = (vi: string): Round => ROUNDS.find((r) => r.words.some((w) => w.vi === vi))!

/** Meanings to choose from, taken from the same page, so all of them are believable. */
export const meaningOptions = (word: Word, rng: Rng = Math.random): string[] =>
  shuffle([word.en, ...pick(roundOf(word.vi).words.filter((w) => w.vi !== word.vi), 3, rng).map((w) => w.en)], rng)

/** meet: see and hear it. know: pick the meaning. write: from English to Vietnamese. */
export type Stage = 'meet' | 'know' | 'write'

export interface WordCard {
  vi: string
  stage: Stage
}

/** New words come in small groups, so the first ones are asked before the last ones appear. */
export function wordQueue(list: Word[], state: (vi: string) => { seen: boolean; secure: boolean }, rng: Rng = Math.random): WordCard[] {
  const open = list.filter((w) => !state(w.vi).secure)
  const cards: WordCard[] = []
  for (let i = 0; i < open.length; i += 4) {
    const group = open.slice(i, i + 4)
    cards.push(...group.filter((w) => !state(w.vi).seen).map((w): WordCard => ({ vi: w.vi, stage: 'meet' })))
    cards.push(...shuffle(group, rng).map((w): WordCard => ({ vi: w.vi, stage: 'know' })))
    cards.push(...shuffle(group, rng).map((w): WordCard => ({ vi: w.vi, stage: 'write' })))
  }
  // Second recall for all of them, after everything else.
  cards.push(...shuffle(open, rng).map((w): WordCard => ({ vi: w.vi, stage: 'write' })))
  return cards
}

/** After an answer: a missed word comes back soon. */
export function afterAnswer(queue: WordCard[], right: boolean, secure: boolean): WordCard[] {
  const [now, ...rest] = queue
  if (now.stage === 'meet') return rest
  if (right) {
    // Never leave a word behind that still needs a recall.
    if (now.stage === 'write' && !secure && !rest.some((c) => c.vi === now.vi && c.stage === 'write')) return [...rest, now]
    return rest
  }
  const again = [...rest]
  again.splice(Math.min(3, again.length), 0, { vi: now.vi, stage: now.stage })
  return again
}

// ---- Tones

export interface ToneQuestion {
  set: Word[]
  answer: Word
  voice: Voice
}

/** Words that differ only in tone. Sets that appear in several chapters are listed once. */
export const TONE_SETS: Word[][] = CHAPTERS.flatMap((c) => c.tonePairs).filter((s, i, all) => all.findIndex((x) => x[0].vi === s[0].vi) === i)

export function toneQuestions(sets: Word[][], n: number, rng: Rng = Math.random): ToneQuestion[] {
  const all = sets.flatMap((set) => set.map((answer) => ({ set, answer })))
  const out: { set: Word[]; answer: Word }[] = []
  // Every set once before any set comes again.
  while (out.length < n && all.length) for (const q of shuffle(all, rng)) if (out.length < n && !(out.length && out[out.length - 1].answer === q.answer)) out.push(q)
  return out.map((q, i) => ({ ...q, set: shuffle(q.set, rng), voice: i % 2 ? 'f' : 'm' }))
}

/** Sets that hold both tones of a mix-up, reduced to these two. */
export function setsForTones(key: string): Word[][] {
  const two = tonesOf(key)
  const both = TONE_SETS.map((s) => s.filter((w) => two.includes(toneOf(w.vi)))).filter((s) => new Set(s.map((w) => toneOf(w.vi))).size === 2)
  return both.length ? both : TONE_SETS
}
