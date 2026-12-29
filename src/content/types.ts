/** m = Hải Đăng, f = Ngọc Huyền. Both are northern voices. */
export type Voice = 'm' | 'f'

export interface Word {
  vi: string
  en: string
  note?: string
  voice?: Voice
}

export interface Sentence {
  vi: string
  en: string
  voice: Voice
}

export interface Example extends Sentence {
  scene: string
}

/** One sentence the learner can be asked to build, hear, complete or repair. */
export interface Item extends Sentence {
  /** The situation, in English. */
  ask: string
  /** Other accepted sentences. */
  alt?: string[]
  /** One missing word. `at` counts words, see tokens(). */
  gap?: { at: number; options: string[]; why: string }
  /** The same sentence with one mistake in it. */
  wrong?: { vi: string; at: number; why: string }
  /** The sentence to start from in a transformation. */
  from?: { vi: string; task: string }
  /** Who says this to whom? Used when the sentence is only heard. */
  who?: string
}

export interface Pick {
  question: string
  options: string[]
  answer: number
  why: string
}

export interface Note {
  title: string
  body: string[]
}

/** One box of a sentence frame. */
export interface Slot {
  vi: string
  label: string
  /** The word this topic is about. */
  hot?: boolean
}

export interface Pattern {
  title: string
  /** The rule in one line. */
  lead: string
  /** The sentence shapes, box by box. */
  frames: { slots: Slot[]; en: string }[]
  /** Stuck in as a note. */
  remember: string
  notes: string[]
  examples: Example[]
  items: Item[]
}

export interface Round {
  id: string
  title: string
  words: Word[]
  note?: Note
  /** Adds questions about the family tree to the practice. */
  family?: boolean
  pattern: Pattern
}

export interface Line extends Sentence {
  who: string
}

export interface Story {
  title: string
  intro: string
  gloss: Word[]
  scenes: { title?: string; lines: Line[] }[]
  /** The part the learner reads aloud. */
  part: string
  questions: Pick[]
  swap: { task: string; items: Item[] }
  tip?: Note
}

export interface Chapter {
  id: string
  title: string
  viTitle: string
  goals: string[]
  toneIntro?: boolean
  rounds: Round[]
  tonePairs: Word[][]
  story: Story
  finals: Item[]
  task: string
}
