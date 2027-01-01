import { PEOPLE, PLACES } from './syllabus'
import type { Text } from '../lib/lang'
import type { Voice } from './types'

/** The people a learner talks to, and what the learner calls themself with each of them. */
export interface Person {
  vi: string
  /** What you call yourself. */
  self: string
  /** "your father" */
  en: string
  /** How English addresses them. Empty where English has no short word. */
  name: string
  /** Who talks to whom, for listening exercises. */
  who: string
  voice: Voice
  round: 1 | 2
  /** Drinks beer in the examples. */
  beer?: boolean
}

export const ELDERS: Person[] = [
  { vi: 'bố', self: 'con', en: 'your father', name: 'Dad', who: 'a child to their father', voice: 'm', round: 1, beer: true },
  { vi: 'mẹ', self: 'con', en: 'your mother', name: 'Mum', who: 'a child to their mother', voice: 'f', round: 1 },
  { vi: 'bố mẹ', self: 'con', en: 'your parents', name: 'Mum and Dad', who: 'a child to their parents', voice: 'f', round: 1 },
  { vi: 'ông', self: 'cháu', en: 'your grandfather', name: 'Grandpa', who: 'a grandchild to their grandfather', voice: 'm', round: 1, beer: true },
  { vi: 'bà', self: 'cháu', en: 'your grandmother', name: 'Grandma', who: 'a grandchild to their grandmother', voice: 'f', round: 1 },
  { vi: 'ông bà', self: 'cháu', en: 'your grandparents', name: 'Grandma and Grandpa', who: 'a grandchild to their grandparents', voice: 'm', round: 1 },
  { vi: 'anh', self: 'em', en: 'your older brother', name: '', who: 'a younger sibling to their older brother', voice: 'm', round: 1, beer: true },
  { vi: 'chị', self: 'em', en: 'your older sister', name: '', who: 'a younger sibling to their older sister', voice: 'f', round: 1 },
  { vi: 'bác', self: 'cháu', en: "your mother's older sister", name: '', who: "someone to their mother's older sister", voice: 'f', round: 2 },
  { vi: 'chú', self: 'cháu', en: "your father's younger brother", name: '', who: "someone to their father's younger brother", voice: 'm', round: 2, beer: true },
  { vi: 'cô', self: 'cháu', en: "your father's younger sister", name: '', who: "someone to their father's younger sister", voice: 'f', round: 2 },
  { vi: 'cậu', self: 'cháu', en: "your mother's younger brother", name: '', who: "someone to their mother's younger brother", voice: 'm', round: 2, beer: true },
  { vi: 'dì', self: 'cháu', en: "your mother's younger sister", name: '', who: "someone to their mother's younger sister", voice: 'f', round: 2 },
]

export const elder = (vi: string) => ELDERS.find((p) => p.vi === vi)!

export const SELVES = ['con', 'cháu', 'em']

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const SHOWN = new Map([...PEOPLE.map((n) => [n, cap(n)] as const), ...PLACES.map((p) => [p.toLowerCase(), p] as const)])

/** "hà nội" → "Hà Nội", "người anh" → "người Anh". Everything else stays as it is. */
export const proper = (word: string) => SHOWN.get(word) ?? word

/** "Hello" + "Dad" → "Hello, Dad." */
export const say = (text: string, name: string, end = '.') => (name ? `${text}, ${name}${end}` : `${text}${end}`)

export const whySelf = (p: Person) => `To ${p.en}, you call yourself **${p.self}**.`

export const otherSelf = (self: string) => (self === 'con' ? 'cháu' : self === 'cháu' ? 'con' : 'cháu')

/** Names used in the course. Shown with a capital letter. */
export const NAMES = [...PEOPLE, ...PLACES.map((p) => p.toLowerCase())]

/** The family tree. Used as a reference page and in exercises. */
export interface TreeNode {
  vi: string
  self: string
  label: Text
  row: 0 | 1 | 2
  side: 'father' | 'mother' | 'own'
}

export const TREE: TreeNode[] = [
  { vi: 'ông', self: 'cháu', label: 'grandfather', row: 0, side: 'own' },
  { vi: 'bà', self: 'cháu', label: 'grandmother', row: 0, side: 'own' },
  { vi: 'bác', self: 'cháu', label: 'older sibling', row: 1, side: 'father' },
  { vi: 'bố', self: 'con', label: 'father', row: 1, side: 'father' },
  { vi: 'chú', self: 'cháu', label: 'younger brother', row: 1, side: 'father' },
  { vi: 'cô', self: 'cháu', label: 'younger sister', row: 1, side: 'father' },
  { vi: 'bác', self: 'cháu', label: 'older sibling', row: 1, side: 'mother' },
  { vi: 'mẹ', self: 'con', label: 'mother', row: 1, side: 'mother' },
  { vi: 'cậu', self: 'cháu', label: 'younger brother', row: 1, side: 'mother' },
  { vi: 'dì', self: 'cháu', label: 'younger sister', row: 1, side: 'mother' },
  { vi: 'anh', self: 'em', label: 'older brother', row: 2, side: 'own' },
  { vi: 'chị', self: 'em', label: 'older sister', row: 2, side: 'own' },
]
