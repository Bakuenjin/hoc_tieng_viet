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

/** One missing word. `at` counts words, see tokens(). */
export interface Gap {
  at: number
  options: string[]
  why: string
  /** Only the situation tells the answer, not the meaning. */
  by?: 'ask'
}

/** The same sentence with one mistake in it. */
export interface Mistake {
  vi: string
  at: number
  /** Where one could just as well say that the mistake is. With two swapped words, both are right. */
  also?: number[]
  why: string
  by?: 'ask'
}

/** One sentence the learner can be asked to build, hear, complete or repair. */
export interface Item extends Sentence {
  /** The situation, in English. */
  ask: string
  /** Other accepted sentences. */
  alt?: string[]
  /** The word this sentence is about. */
  gap?: Gap
  /** Other words that can be asked for. */
  gaps?: Gap[]
  wrong?: Mistake
  wrongs?: Mistake[]
  /** The sentence to start from in a transformation. */
  from?: { vi: string; task: string }
  /** Who says this to whom? Used when the sentence is only heard. */
  who?: string
  /** What was said before, and two answers that do not fit it. */
  reply?: Reply
  /** Other English in the lesson that this sentence could mean as well. It is never offered as a wrong choice. */
  alsoMeans?: string[]
  /** The number, price or time in it, in digits: '25000', '7:30'. */
  digits?: string
}

export interface Reply {
  to: Sentence
  not: string[]
  why: string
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

/** One exchange: they say something, then it is your turn. */
export interface Turn {
  they?: Line
  you: Item
}

/** A conversation in which the learner speaks one side. */
export interface Talk {
  title: string
  intro: string
  turns: Turn[]
  /** The last word is theirs. */
  end?: Line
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
  talk?: Talk
  finals: Item[]
  task: string
}
