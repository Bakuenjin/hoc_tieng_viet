// Every sentence can be asked in several ways. If the gap were always the same word, nobody would have to think.
// This file adds more gaps and more mistakes to the sentences of a lesson, made from the sentences themselves.
import { tokens } from '../lib/vi'
import { cap, ELDERS, NAMES, otherSelf, proper, SELVES, whySelf, type Person } from './people'
import type { Gap, Item, Mistake } from './types'

type Twists = { gaps: (Gap | false | undefined)[]; wrongs: (Mistake | false | undefined)[] }

// ---- Changing a sentence. Full stops and commas keep their place.

function pieces(vi: string): { words: string[]; stops: string[] } {
  const raw = vi.split(' ')
  let i = 0
  const words = tokens(vi)
  const stops = words.map((w) => {
    i += w.split(' ').length
    return raw[i - 1].match(/[.,?!]+$/)?.[0] ?? ''
  })
  return { words, stops }
}
const write = (words: string[], stops: string[]) => cap(words.map((w, i) => proper(w) + (stops[i] ?? '')).join(' '))

export const put = (vi: string, at: number, word: string) => {
  const { words, stops } = pieces(vi)
  return write(words.with(at, word), stops)
}
export const move = (vi: string, from: number, to: number) => {
  const { words, stops } = pieces(vi)
  const rest = words.toSpliced(from, 1)
  return write(rest.toSpliced(to, 0, words[from]), stops)
}
export const swap = (vi: string, a: number, b: number) => {
  const { words, stops } = pieces(vi)
  return write(words.with(a, words[b]).with(b, words[a]), stops)
}
export const insert = (vi: string, at: number, word: string) => {
  const { words, stops } = pieces(vi)
  return write(words.toSpliced(at, 0, word), stops.toSpliced(at, 0, ''))
}

// ---- People

const WHO: Record<string, string> = {
  bố: 'your father',
  mẹ: 'your mother',
  ông: 'your grandfather',
  bà: 'your grandmother',
  anh: 'an older brother',
  chị: 'an older sister',
  em: 'someone younger than you',
  bác: 'an older brother or sister of your parents',
  chú: "your father's younger brother",
  cô: "your father's younger sister",
  cậu: "your mother's younger brother",
  dì: "your mother's younger sister",
  con: 'your own child',
  cháu: 'a grandchild, niece or nephew',
}
/** Who gets mixed up with whom. In the first lesson, aunts and uncles are not known yet. */
const LIKE: Record<string, [string, string]> = {
  bố: ['ông', 'chú'],
  mẹ: ['bà', 'cô'],
  ông: ['bố', 'bác'],
  bà: ['mẹ', 'dì'],
  anh: ['chị', 'em'],
  chị: ['anh', 'em'],
  bác: ['dì', 'chú'],
  chú: ['cậu', 'bác'],
  cô: ['dì', 'bác'],
  cậu: ['chú', 'bác'],
  dì: ['cô', 'bác'],
}
const FIRST: Record<string, [string, string]> = { bố: ['ông', 'anh'], mẹ: ['bà', 'chị'], ông: ['bố', 'anh'], bà: ['mẹ', 'chị'], anh: ['chị', 'em'], chị: ['anh', 'em'] }

/** The relative the situation speaks of. "your mother's younger brother" is not "your mother". */
const personIn = (ask: string): Person | undefined => ELDERS.filter((p) => ask.toLowerCase().includes(p.en)).sort((a, b) => b.en.length - a.en.length)[0]

/** The word for the other person: as a gap, and wrong in two ways. */
function them(i: Item, at: number, like: Record<string, [string, string]> = LIKE): Twists {
  const p = personIn(i.ask)
  const word = tokens(i.vi)[at]
  if (!p || p.vi !== word || !like[word]) return { gaps: [], wrongs: [] }
  const why = `${cap(p.en)} is **${word}**.`
  return { gaps: [{ at, options: [word, ...like[word]], why, by: 'ask' }], wrongs: like[word].map((o) => ({ vi: put(i.vi, at, o), at, why: `${why} **${o}** is ${WHO[o]}.`, by: 'ask' })) }
}

/** The word for yourself. */
function self(i: Item, at: number): Twists {
  const p = personIn(i.ask)
  const word = tokens(i.vi)[at]
  if (!p || p.self !== word) return { gaps: [], wrongs: [] }
  return { gaps: [{ at, options: SELVES, why: whySelf(p), by: 'ask' }], wrongs: [{ vi: put(i.vi, at, otherSelf(word)), at, why: whySelf(p), by: 'ask' }] }
}

/** Someone who is no relative: the situation describes them, and one word fits. */
const described = (i: Item, at: number, others: [string, string], why: string): Twists => ({
  gaps: [{ at, options: [tokens(i.vi)[at], ...others], why, by: 'ask' }],
  wrongs: others.map((o) => ({ vi: put(i.vi, at, o), at, why, by: 'ask' })),
})

const both = (...all: Twists[]): Twists => ({ gaps: all.flatMap((a) => a.gaps), wrongs: all.flatMap((a) => a.wrongs) })

// ---- Mistakes that work in many sentences

/** "ạ" slips one word forward. */
const early = (i: Item, n: number): Mistake => ({ vi: move(i.vi, n - 1, n - 2), at: n - 2, also: [n - 1], why: '**ạ** comes at the very end.' })
/** "ạ" in the middle of the sentence. */
const stray = (i: Item, n: number, to: number): Mistake => ({ vi: move(i.vi, n - 1, to), at: to, why: '**ạ** comes at the very end.' })
const YESNO = 'A yes/no question ends with **không**, only **ạ** can follow.'
const NO_LA = 'No **là** before a quality. It follows directly.'
const EAT = 'You **ăn** rice and dishes, and you **uống** water and beer.'
const YOUNG: [RegExp, string, string][] = [
  [/younger brother/, 'em', 'Your younger brother is **em**.'],
  [/younger sister/, 'em', 'Your younger sister is **em**.'],
  [/own child/, 'con', 'Your own child is **con**.'],
  [/grandchild/, 'cháu', 'Your grandchild is **cháu**.'],
  [/niece/, 'cháu', 'Your niece is **cháu**.'],
]
/** Someone younger who is spoken to. */
function younger(i: Item, at: number): Twists {
  const word = tokens(i.vi)[at]
  const y = YOUNG.find(([who, w]) => w === word && who.test(i.ask))
  if (!y || personIn(i.ask)) return { gaps: [], wrongs: [] }
  return described(i, at, word === 'em' ? ['anh', 'chị'] : word === 'con' ? ['cháu', 'em'] : ['con', 'em'], y[2])
}

// ---- The lessons

const KIN: Record<string, [string, string]> = { vợ: ['chồng', 'mẹ'], chồng: ['vợ', 'bố'], bố: ['mẹ', 'chồng'], mẹ: ['bố', 'vợ'], anh: ['em', 'con'], chị: ['em', 'con'], em: ['anh', 'con'], con: ['em', 'anh'] }

const LESSONS: Record<string, (i: Item, t: string[], n: number) => Twists> = {
  // Con chào mẹ ạ.
  c1r1: (i, t, n) => {
    if (t[0] === 'chào') return younger(i, 1)
    const named = NAMES.includes(t[3])
    const man = t[2] === 'anh'
    return both(
      named ? described(i, 2, [man ? 'chị' : 'anh', 'em'], `${man ? 'A man' : 'A woman'} slightly older than you is **${t[2]}**.`) : them(i, 2, FIRST),
      { gaps: [], wrongs: [stray(i, n, 1), named && { vi: put(i.vi, 0, 'cháu'), at: 0, why: i.gap!.why, by: 'ask' }, n > 4 && !named && stray(i, n, 2)] },
    )
  },

  // Bố có khỏe không ạ? / Con khỏe ạ, cảm ơn bố. / Con khỏe ạ, còn bố? / Con cũng khỏe ạ.
  c1r2: (i, t, n) => {
    if (t[n - 2] === 'không' && t[n - 1] === 'ạ') return both(them(i, 0), { gaps: [], wrongs: [early(i, n), { vi: put(i.vi, n - 2, 'cũng'), at: n - 2, why: YESNO }] })
    if (t[n - 1] === 'không') return younger(i, 0)
    if (t[3] === 'cảm ơn')
      return both(them(i, 4), { gaps: [{ at: 3, options: ['cảm ơn', 'còn', 'cũng'], why: '**cảm ơn** says thank you.' }], wrongs: [{ vi: put(i.vi, 3, 'cũng'), at: 3, why: '**cũng** means "also". To thank someone, say **cảm ơn**.' }] })
    if (t[3] === 'còn') return both(self(i, 0), them(i, 4), { gaps: [], wrongs: [{ vi: put(i.vi, 3, 'cũng'), at: 3, why: '**còn** + person means "and what about ...?"' }] })
    if (t[1] === 'cũng') return both(self(i, 0), { gaps: [], wrongs: [{ vi: swap(i.vi, 1, 2), at: 2, also: [1], why: '**cũng** stands before the quality.' }] })
    return { gaps: [], wrongs: [] }
  },

  // Đây là vợ cháu ạ. / Đây không phải là chú Nam. / Đây có phải là chú Nam không ạ? / Cháu tên là Tom ạ. / Anh tên là gì ạ?
  c1r3: (i, t, n) => {
    const relative = (at: number) => (t[at] === 'bác' ? described(i, at, ['chú', 'dì'], "Your father's older brother is **bác**.") : them(i, at))
    if (t[1] === 'không')
      return both(relative(4), {
        gaps: [{ at: 3, options: ['là', 'có', 'tên'], why: i.gap!.why }],
        wrongs: [{ vi: swap(i.vi, 1, 2), at: 2, also: [1], why: '**không** comes first: **không phải là**.' }, { vi: put(i.vi, 2, 'có'), at: 2, why: i.gap!.why }],
      })
    if (t[1] === 'có')
      return both(relative(4), {
        gaps: [{ at: n - 2, options: ['không', 'cũng', 'gì'], why: i.gap!.why }],
        wrongs: [early(i, n), { vi: put(i.vi, n - 2, 'gì'), at: n - 2, why: i.gap!.why }, { vi: swap(i.vi, 2, 3), at: 3, also: [2], why: '**phải** stands before **là**: **có phải là ... không**.' }],
      })
    if (t[3] === 'gì') {
      const others: Record<string, [string, string]> = { anh: ['chị', 'em'], chị: ['anh', 'em'], chú: ['cô', 'anh'], cô: ['chú', 'chị'] }
      return both(described(i, 0, others[t[0]], `You call ${i.ask.replace(/^You ask /, '').replace(/\.$/, '')} **${t[0]}**.`), { gaps: [], wrongs: [{ vi: put(i.vi, 3, 'ai'), at: 3, why: i.gap!.why }, early(i, n)] })
    }
    if (t[1] === 'tên')
      return {
        gaps: [{ at: 1, options: ['tên', 'gì', 'ai'], why: '**tên** means name.' }],
        wrongs: [{ vi: put(i.vi, 0, 'con'), at: 0, why: i.gap!.why, by: 'ask' }, { vi: swap(i.vi, 1, 2), at: 2, also: [1], why: '**tên** comes first: **tên là**.' }],
      }
    if (t[2] === 'ai') return { gaps: [], wrongs: [early(i, n)] }
    if (t[0] !== 'đây') return { gaps: [], wrongs: [] }
    const mine = n - (t[n - 1] === 'ạ' ? 2 : 1)
    const kin = t.slice(2, mine).join(' ')
    const grown = t[mine] === 'anh' || t[mine] === 'chị'
    const whose = grown ? (t[mine] === 'anh' ? 'The older man is **anh**.' : 'The older woman is **chị**.') : i.gap!.why
    return both(
      grown ? described(i, mine, [t[mine] === 'anh' ? 'chị' : 'anh', 'em'], whose) : { gaps: [], wrongs: [{ vi: put(i.vi, mine, t[mine] === 'cháu' ? 'con' : 'cháu'), at: mine, why: whose, by: 'ask' }] },
      {
        gaps: [{ at: 2, options: [t[2], ...KIN[t[2]]], why: `${i.en.replace(/^This is my (.*)\.$/, '"My $1"')} is **${kin} ${t[mine]}**.` }],
        wrongs: [
          kin.includes(' ') ? { vi: put(i.vi, 1, 'phải'), at: 1, why: '"This is" is **đây là**.' } : { vi: swap(i.vi, 1, 2), at: 2, also: [1], why: '**là** stands between the two: **đây là** + person.' },
        ],
      },
    )
  },

  // Con mời bố ăn cơm ạ.
  c2r1: (i, t) => {
    const v = t.findIndex((w) => w === 'ăn' || w === 'uống')
    const drink = t[v] === 'uống'
    const one = v === 3 && t[2] !== 'mọi người'
    const what: Record<string, string> = { cơm: '**cơm** is rice, and also the whole meal.', nước: '**nước** is water.', bia: '**bia** is beer.' }
    const grown = t[0] === 'anh' || t[0] === 'chị'
    return both(
      grown ? described(i, 0, [t[0] === 'anh' ? 'chị' : 'anh', 'em'], t[0] === 'anh' ? 'The older man is **anh**.' : 'The older woman is **chị**.') : one ? them(i, 2) : { gaps: [], wrongs: [] },
      {
        gaps: [
          { at: 1, options: ['mời', 'chào', 'cảm ơn'], why: '**mời** invites someone to eat or drink.' },
          { at: v, options: ['ăn', 'uống', 'có'], why: EAT },
          { at: v + 1, options: ['cơm', 'nước', 'bia'], why: what[t[v + 1]] },
        ],
        wrongs: [
          { vi: put(i.vi, v, drink ? 'ăn' : 'uống'), at: v, also: [v + 1], why: EAT },
          { vi: put(i.vi, 1, 'chào'), at: 1, why: '**chào** greets. To invite someone, say **mời**.' },
          one && { vi: swap(i.vi, 2, 3), at: 3, also: [2], why: `First whom you invite, then what they do: **mời ${t[2]} ${t[3]}**.` },
          t[2] === 'các' && { vi: swap(i.vi, 2, 3), at: 3, also: [2], why: '**các** stands before the person.' },
          t.at(-1) === 'ạ' && stray(i, t.length, 2),
        ],
      },
    )
  },

  // Món này ngon quá! / Bố có đói không ạ? / Con không đói ạ. / Cháu ăn thêm cơm không?
  c2r2: (i, t, n) => {
    const HUNGRY = '**đói** is hungry, **no** is full.'
    const THIS = '**này** follows the thing: **món này**.'
    if (t[1] === 'này') {
      const q = t[2] === 'có'
      const not = t[2] === 'không'
      return {
        gaps: [
          { at: 1, options: ['này', 'các', 'cũng'], why: THIS },
          q && { at: 4, options: ['không', 'quá', 'thêm'], why: YESNO },
          not && { at: 2, options: ['không', 'quá', 'thêm'], why: '**không** before the quality means "not".' },
        ],
        wrongs: [
          !q && { vi: swap(i.vi, 0, 1), at: 0, also: [1], why: THIS },
          q && { vi: swap(i.vi, 1, 2), at: 2, also: [1], why: THIS },
          q && { vi: put(i.vi, 4, 'quá'), at: 4, why: YESNO },
          not && { vi: insert(i.vi, 3, 'là'), at: 3, why: NO_LA },
        ],
      }
    }
    const more = t.indexOf('thêm')
    if (more > 0)
      return both(younger(i, 0), {
        gaps: [{ at: 1, options: ['ăn', 'uống', 'mời'], why: EAT }],
        wrongs: [
          { vi: put(i.vi, 1, t[1] === 'ăn' ? 'uống' : 'ăn'), at: 1, also: [3], why: EAT },
          { vi: swap(i.vi, 1, 2), at: 1, also: [2], why: '**thêm** follows the verb.' },
        ],
      })
    const k = t.findIndex((w) => w === 'đói' || w === 'no')
    const feeling: Gap = { at: k, options: ['đói', 'no', 'thêm'], why: HUNGRY }
    const la: Mistake = { vi: insert(i.vi, k, 'là'), at: k, why: NO_LA }
    if (t[k + 1] === 'không') {
      const polite = t[n - 1] === 'ạ'
      return both(polite ? them(i, 0) : younger(i, 0), { gaps: [feeling, { at: k + 1, options: ['không', 'quá', 'thêm'], why: YESNO }], wrongs: [la, polite && early(i, n), { vi: put(i.vi, k + 1, 'thêm'), at: k + 1, why: YESNO }] })
    }
    const not = t[1] === 'không'
    return both(self(i, 0), {
      gaps: [feeling, not ? { at: 1, options: ['không', 'quá', 'thêm'], why: '**không** before the quality means "not".' } : { at: 2, options: ['quá', 'thêm', 'này'], why: '**quá** comes last and makes it an exclamation.' }],
      wrongs: [not && la, not && stray(i, n, 2)],
    })
  },

  // Bố ăn cơm chưa ạ? / Con ăn cơm rồi ạ. / Con chưa ăn cơm ạ. / Dạ, con no rồi ạ. / Mẹ về nhà chưa ạ?
  c2r3: (i, t, n) => {
    const AFTER = '**rồi** stands after the verb.'
    const HOME = '**về** comes first, then **nhà**.'
    if (t[0] === 'dạ')
      return both(self(i, 1), {
        gaps: [{ at: 2, options: ['no', 'đói', 'thêm'], why: '**no** is full, **đói** is hungry.' }],
        wrongs: [{ vi: swap(i.vi, 2, 3), at: 2, also: [3], why: AFTER }, { vi: swap(i.vi, 0, 4), at: 0, also: [4], why: '**dạ** opens a polite answer, **ạ** closes it.' }],
      })
    const v = t.findIndex((w) => ['ăn', 'nấu', 'về', 'đến'].includes(w))
    const verb: Record<string, Gap> = {
      ăn: { at: v, options: ['ăn', 'uống', 'đến'], why: '**ăn cơm** means to have a meal.' },
      nấu: { at: v, options: ['nấu', 'uống', 'đến'], why: '**nấu** means to cook.' },
      về: { at: v, options: ['về', 'nấu', 'ăn'], why: '**về nhà** means to come home.' },
      đến: { at: v, options: ['đến', 'nấu', 'uống'], why: '**đến** means to arrive.' },
    }
    const yet = t.indexOf('chưa')
    const done = t.indexOf('rồi')
    const question = i.vi.endsWith('?')
    const NOT = 'For "not yet", **chưa** stands before the verb.'
    const YET = 'In a question, **chưa** comes last (only **ạ** can follow).'
    return both(question ? (t[n - 1] === 'ạ' ? them(i, 0) : younger(i, 0)) : self(i, 0), {
      gaps: [
        verb[t[v]],
        !i.gap && yet > 0 && { at: yet, options: ['chưa', 'rồi', 'quá'], why: question ? YET : NOT },
        !i.gap && done > 0 && { at: done, options: ['rồi', 'chưa', 'quá'], why: '**rồi** after the verb means it has happened.' },
      ],
      wrongs: [
        question && t[n - 1] === 'ạ' && early(i, n),
        question && { vi: put(i.vi, yet, 'quá'), at: yet, why: YET },
        done > 0 && { vi: move(i.vi, done, v), at: v, ...(done === v + 1 ? { also: [done] } : {}), why: AFTER },
        !question && yet > 0 && !i.wrong && { vi: put(i.vi, yet, 'rồi'), at: yet, why: `${AFTER} "Not yet" is **chưa**.` },
        t[v] === 'về' && { vi: swap(i.vi, v, v + 1), at: v, also: [v + 1], why: HOME },
        t[v] === 'ăn' && { vi: put(i.vi, v, 'uống'), at: v, also: [v + 1], why: EAT },
      ],
    })
  },
}

/** Adds what else can be asked about each sentence. */
export const withTwists = (round: string, items: Item[]): Item[] =>
  items.map((i) => {
    const t = tokens(i.vi)
    const { gaps, wrongs } = LESSONS[round](i, t, t.length)
    const isNew = <T extends object>(x: T | false | undefined): x is T => !!x
    return { ...i, gaps: gaps.filter(isNew).filter((g) => g.at !== i.gap?.at), wrongs: wrongs.filter(isNew).filter((w) => w.vi !== i.wrong?.vi) }
  })
