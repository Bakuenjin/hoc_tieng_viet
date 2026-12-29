import { cap, ELDERS, otherSelf, say, SELVES, whySelf } from './people'
import { withReplies } from './replies'
import { withTwists } from './twists'
import type { Chapter, Item } from './types'

// ---- Round 1: I + chào + you + ạ

const greetings: Item[] = [
  ...ELDERS.filter((p) => p.round === 1).map((p): Item => ({
    vi: `${cap(p.self)} chào ${p.vi} ạ.`,
    en: say('Hello', p.name),
    voice: p.self === 'em' ? 'f' : p.voice === 'm' ? 'f' : 'm',
    ask: `You greet ${p.en}.`,
    gap: { at: 0, options: SELVES, why: whySelf(p) },
    wrong: { vi: `${cap(otherSelf(p.self))} chào ${p.vi} ạ.`, at: 0, why: whySelf(p) },
    who: p.who,
  })),
  ...[
    ['anh Nam', 'Nam, a man slightly older than you', 'm'],
    ['anh Minh', 'Minh, a man slightly older than you', 'f'],
    ['chị Lan', 'Lan, a woman slightly older than you', 'm'],
    ['chị Hoa', 'Hoa, a woman slightly older than you', 'f'],
  ].map(([vi, en, voice]): Item => ({
    vi: `Em chào ${vi} ạ.`,
    en: `Hello, ${vi.split(' ')[1]}.`,
    voice: voice as 'm' | 'f',
    ask: `You greet ${en}.`,
    gap: { at: 0, options: SELVES, why: `To someone you call **${vi.split(' ')[0]}**, you are **em**.` },
  })),
  { vi: 'Chào em.', en: 'Hello.', voice: 'm', ask: 'You greet your younger brother.', who: 'an older sibling to a younger one' },
  { vi: 'Chào con.', en: 'Hello.', voice: 'f', ask: 'You greet your own child.', who: 'a parent to their child' },
  { vi: 'Chào cháu.', en: 'Hello.', voice: 'm', ask: 'You greet your grandchild.', who: 'a grandparent to their grandchild' },
]

// ---- Round 2: có ... không

const YESNO = 'A yes/no question ends with **không**. **có** can stand before the word, but does not have to.'

const howAreYou: Item[] = [
  ...ELDERS.map((p): Item => ({
    vi: `${cap(p.vi)} có khỏe không ạ?`,
    en: say('How are you', p.name, '?'),
    voice: p.voice === 'm' ? 'f' : 'm',
    ask: `You ask ${p.en}.`,
    alt: p.self === 'em' ? [`${p.vi} có khỏe không?`] : undefined,
    gap: { at: p.vi.split(' ').length + 2, options: ['không', 'cũng', 'còn'], why: YESNO },
    from: { vi: `${cap(p.vi)} khỏe.`, task: 'Turn it into a polite question.' },
  })),
  ...(
    [
      ['em', 'your younger sister', 'f'],
      ['con', 'your own child', 'm'],
      ['cháu', 'your grandchild', 'f'],
    ] as const
  ).map(([vi, en, voice]): Item => ({
    vi: `${cap(vi)} có khỏe không?`,
    en: 'How are you?',
    voice,
    ask: `You ask ${en}.`,
    from: { vi: `${cap(vi)} khỏe.`, task: 'Turn it into a question.' },
  })),
  ...ELDERS.map((p): Item => ({
    vi: `${cap(p.self)} khỏe ạ, cảm ơn ${p.vi}.`,
    en: "I'm well, thank you.",
    voice: p.voice,
    ask: `${cap(p.en)} ${p.vi.includes(' ') ? 'ask' : 'asks'} how you are.`,
    gap: { at: 0, options: SELVES, why: whySelf(p) },
    wrong: { vi: `${cap(otherSelf(p.self))} khỏe ạ, cảm ơn ${p.vi}.`, at: 0, why: whySelf(p) },
  })),
  ...ELDERS.map((p): Item => ({
    vi: `${cap(p.self)} khỏe ạ, còn ${p.vi}?`,
    en: "I'm well, and you?",
    voice: p.voice === 'm' ? 'f' : 'm',
    ask: `${cap(p.en)} ${p.vi.includes(' ') ? 'ask' : 'asks'} how you are. You answer and ask back.`,
    gap: { at: 3, options: ['còn', 'cũng', 'có'], why: '**còn** + person means "and what about ...?"' },
  })),
  ...(
    [
      ['con', 'Your mother is well and asks about you.', 'm'],
      ['cháu', "Your father's younger sister is well and asks about you.", 'f'],
      ['em', 'Your older brother is well and asks about you.', 'f'],
    ] as const
  ).map(([self, ask, voice]): Item => ({
    vi: `${cap(self)} cũng khỏe ạ.`,
    en: "I'm well too.",
    voice,
    ask,
    gap: { at: 1, options: ['cũng', 'còn', 'có'], why: '**cũng** means "also" and stands before the quality.' },
  })),
  ...(
    [
      ['bố', 'Dad', 'm'],
      ['mẹ', 'Mum', 'f'],
      ['ông', 'Grandpa', 'f'],
      ['bà', 'Grandma', 'm'],
    ] as const
  ).map(([vi, en, voice]): Item => ({
    vi: `${cap(vi)} không khỏe.`,
    en: `${en} is not well.`,
    voice,
    ask: `You tell your sister how ${en} is.`,
    gap: { at: 1, options: ['không', 'cũng', 'còn'], why: '**không** before the quality means "not".' },
    from: { vi: `${cap(vi)} khỏe.`, task: 'Make it negative.' },
  })),
]

// ---- Round 3: A là B

const KIN = [
  ['vợ', 'wife', 'm'],
  ['chồng', 'husband', 'f'],
  ['bố', 'father', 'f'],
  ['mẹ', 'mother', 'm'],
  ['anh trai', 'older brother', 'f'],
  ['chị gái', 'older sister', 'm'],
  ['em trai', 'younger brother', 'm'],
  ['em gái', 'younger sister', 'f'],
  ['con trai', 'son', 'm'],
  ['con gái', 'daughter', 'f'],
] as const

const LISTENERS = [
  ['cháu', 'someone you call bác'],
  ['cháu', 'someone you call chú'],
  ['em', 'someone you call anh'],
  ['em', 'someone you call chị'],
] as const

const RELATIVES = [
  ['chú Nam', "Nam, your father's younger brother"],
  ['cô Lan', "Lan, your father's younger sister"],
  ['cậu Minh', "Minh, your mother's younger brother"],
  ['dì Hoa', "Hoa, your mother's younger sister"],
  ['bác Hùng', "Hùng, your father's older brother"],
] as const

const MY = 'For "my", use the word you call yourself with this listener.'

const introductions: Item[] = [
  ...KIN.flatMap(([kin, en, voice], i) =>
    (['cháu', 'em'] as const).map((self): Item => {
      const to = LISTENERS[(self === 'cháu' ? 0 : 2) + (i % 2)][1]
      return {
        vi: `Đây là ${kin} ${self} ạ.`,
        en: `This is my ${en}.`,
        voice,
        ask: `You talk to ${to}.`,
        alt: [`Đây là ${kin} của ${self} ạ`],
        gap: {
          at: 2 + kin.split(' ').length,
          options: SELVES,
          why: `${MY} With ${to.replace(/(\S+)$/, '**$1**')}, that is **${self}**.`,
        },
      }
    }),
  ),
  ...(
    [
      ['vợ', 'wife', 'anh', 'm'],
      ['con gái', 'daughter', 'anh', 'm'],
      ['chồng', 'husband', 'chị', 'f'],
      ['con trai', 'son', 'chị', 'f'],
    ] as const
  ).map(([kin, en, self, voice]): Item => ({
    vi: `Đây là ${kin} ${self}.`,
    en: `This is my ${en}.`,
    voice,
    ask: `You are the ${self === 'anh' ? 'older man' : 'older woman'} and talk to someone you call em.`,
    alt: [`Đây là ${kin} của ${self}`, `Đây là ${kin} ${self} ạ`],
  })),
  ...RELATIVES.map(([vi, who], i): Item => ({
    vi: `Đây không phải là ${vi}.`,
    en: `This is not ${vi}.`,
    voice: i % 2 ? 'f' : 'm',
    ask: `You look at a photo. It is not ${who}.`,
    from: { vi: `Đây là ${vi}.`, task: 'Make it negative.' },
    gap: { at: 2, options: ['phải', 'có', 'gì'], why: 'The negative of **là** is **không phải là**.' },
  })),
  ...RELATIVES.map(([vi, who], i): Item => ({
    vi: `Đây có phải là ${vi} không ạ?`,
    en: `Is this ${vi}?`,
    voice: i % 2 ? 'm' : 'f',
    ask: `You look at a photo with your parents and think it is ${who}.`,
    from: { vi: `Đây là ${vi}.`, task: 'Turn it into a polite question.' },
    gap: { at: 2, options: ['phải', 'cũng', 'gì'], why: 'The question form of **là** is **có phải là ... không**.' },
  })),
  ...(
    [
      ['Tom', 'cháu', 'bác', 'm'],
      ['Lan', 'cháu', 'chú', 'f'],
      ['Nam', 'em', 'chị', 'm'],
      ['Hoa', 'em', 'anh', 'f'],
    ] as const
  ).map(([name, self, to, voice]): Item => ({
    vi: `${cap(self)} tên là ${name} ạ.`,
    en: `My name is ${name}.`,
    voice,
    ask: `Someone you call ${to} asks your name. You are ${name}.`,
    gap: { at: 0, options: SELVES, why: `With someone you call **${to}**, you are **${self}**.` },
  })),
  ...(
    [
      ['anh', 'a man slightly older than you', 'f'],
      ['chị', 'a woman slightly older than you', 'm'],
      ['chú', 'a man a little younger than your parents', 'f'],
      ['cô', 'a woman a little younger than your parents', 'm'],
    ] as const
  ).map(([vi, who, voice]): Item => ({
    vi: `${cap(vi)} tên là gì ạ?`,
    en: 'What is your name?',
    voice,
    ask: `You ask ${who}.`,
    gap: { at: 3, options: ['gì', 'ai', 'đây'], why: '**gì** asks for a thing or a name, **ai** asks for a person.' },
  })),
  {
    vi: 'Đây là ai ạ?',
    en: 'Who is this?',
    voice: 'm',
    ask: 'You show your parents a photo.',
    gap: { at: 2, options: ['ai', 'gì', 'tên'], why: '**ai** asks for a person.' },
  },
  ...(
    [
      ['Bà', 'Grandma', 'f'],
      ['Bố', 'Dad', 'm'],
    ] as const
  ).map(([vi, en, voice]): Item => ({
    vi: `${vi} khỏe.`,
    en: `${en} is well.`,
    voice,
    ask: `You tell your sister how ${en} is.`,
    wrong: { vi: `${vi} là khỏe.`, at: 1, why: '**là** only stands before nouns. Words like **khỏe** follow directly.' },
  })),
]

// ---- Chapter

export const chapter1: Chapter = {
  id: 'c1',
  title: 'Meeting the family',
  viTitle: 'Chào cả nhà',
  goals: [
    'Greet everyone in a Vietnamese family with the right words',
    'Ask how someone is, and answer',
    'Say your name and introduce other people',
    'Hear the six tones and tell the first ones apart',
  ],
  toneIntro: true,
  rounds: [
    {
      id: 'c1r1',
      title: 'Hello',
      words: [
        { vi: 'chào', en: 'hello, goodbye', note: 'Also the verb "to greet".' },
        { vi: 'bố', en: 'father', voice: 'm' },
        { vi: 'mẹ', en: 'mother', voice: 'f' },
        { vi: 'con', en: 'child of parents', note: 'This is also what you call yourself with your parents and parents-in-law.' },
        { vi: 'ông', en: 'grandfather', voice: 'm' },
        { vi: 'bà', en: 'grandmother', voice: 'f' },
        { vi: 'cháu', en: 'grandchild, niece, nephew', note: 'This is also what you call yourself with grandparents, uncles and aunts.' },
        { vi: 'anh', en: 'older brother', note: 'Also any man slightly older than you.', voice: 'm' },
        { vi: 'chị', en: 'older sister', note: 'Also any woman slightly older than you.', voice: 'f' },
        { vi: 'em', en: 'younger brother or sister', note: 'Also anyone slightly younger than you.' },
        { vi: 'ạ', en: 'polite ending', note: 'Comes last and makes the whole sentence polite.' },
      ],
      note: {
        title: 'There is no simple "I" and "you"',
        body: [
          'In a family, these words are "I" and "you". Talking to your mother, you are **con** and she is **mẹ**. Talking to your grandmother, you are **cháu** and she is **bà**.',
          'The same goes outside the family. A man slightly older than you is **anh**, and to him you are **em**.',
          'Other courses start with **tôi** (I) and **bạn** (you). Both are correct, but inside a family they sound distant.',
        ],
      },
      pattern: {
        title: 'Greeting someone',
        lead: 'Say who you are, then **chào**, then who they are.',
        frames: [{ en: 'Hello, Mum.', slots: [{ vi: 'Con', label: 'you' }, { vi: 'chào', label: 'greet', hot: true }, { vi: 'mẹ', label: 'them' }, { vi: 'ạ', label: 'polite' }] }],
        remember: 'You come first, they come second: **Con chào mẹ ạ.**',
        notes: ['Going down in age, **chào** + you is enough: **Chào em.** You can still put yourself first: **Anh chào em.** The **ạ** is not needed.'],
        examples: [
          { scene: 'to your parents', vi: 'Con chào bố mẹ ạ.', en: 'Hello, Mum and Dad.', voice: 'm' },
          { scene: 'to your grandparents', vi: 'Cháu chào ông bà ạ.', en: 'Hello, Grandma and Grandpa.', voice: 'f' },
          { scene: 'to your older brother', vi: 'Em chào anh ạ.', en: 'Hello.', voice: 'f' },
          { scene: 'to your younger sister', vi: 'Chào em.', en: 'Hello.', voice: 'm' },
        ],
        items: withReplies(withTwists('c1r1', greetings)),
      },
    },
    {
      id: 'c1r2',
      title: 'How are you?',
      family: true,
      words: [
        { vi: 'bác', en: "either parent's older brother or sister", note: 'For men and women.' },
        { vi: 'chú', en: "father's younger brother", voice: 'm' },
        { vi: 'cô', en: "father's younger sister", voice: 'f' },
        { vi: 'cậu', en: "mother's younger brother", voice: 'm' },
        { vi: 'dì', en: "mother's younger sister", voice: 'f' },
        { vi: 'khỏe', en: 'well, healthy' },
        { vi: 'có', en: 'yes; to have', note: 'Also the first half of a yes/no question.' },
        { vi: 'không', en: 'no, not', note: 'Also the second half of a yes/no question.' },
        { vi: 'cảm ơn', en: 'thank you' },
        { vi: 'còn', en: 'and what about', note: '**Còn cháu?** means "And you?"' },
        { vi: 'cũng', en: 'also, too' },
      ],
      note: {
        title: 'Position counts, not only age',
        body: [
          'With strangers you estimate age. Inside the family, position counts. The children of your parents\' older siblings are **anh** or **chị** to you, even if they are younger.',
          "With your partner's family, you take your partner's position.",
          "You say **con** only to your parents and your partner's parents. To all uncles, aunts and grandparents, you are **cháu**.",
        ],
      },
      pattern: {
        title: 'Yes/no questions',
        lead: '**có** and **không** stand around the quality.',
        frames: [{ en: 'Is Mum well?', slots: [{ vi: 'Mẹ', label: 'person' }, { vi: 'có', label: '', hot: true }, { vi: 'khỏe', label: 'quality' }, { vi: 'không', label: '', hot: true }] }, { en: 'Mum is not well.', slots: [{ vi: 'Mẹ', label: 'person' }, { vi: 'không', label: 'not', hot: true }, { vi: 'khỏe', label: 'quality' }] }],
        remember: '**có** before, **không** after. On its own, **không** in front means "not".',
        notes: ['In everyday questions, **có** is often left out: **Bố khỏe không ạ?** Both are right.', 'There is no word for "am" or "are" here.'],
        examples: [
          { scene: 'to your bác', vi: 'Bác có khỏe không ạ?', en: 'How are you?', voice: 'm' },
          { scene: 'your bác answers', vi: 'Bác khỏe, còn cháu?', en: "I'm well, and you?", voice: 'f' },
          { scene: 'to your bác', vi: 'Cháu cũng khỏe ạ.', en: "I'm well too.", voice: 'm' },
          { scene: 'to your older sister', vi: 'Em không khỏe.', en: "I'm not well.", voice: 'm' },
        ],
        items: withReplies(withTwists('c1r2', howAreYou)),
      },
    },
    {
      id: 'c1r3',
      title: 'This is my family',
      words: [
        { vi: 'đây', en: 'this (is), here' },
        { vi: 'là', en: 'is, am, are', note: 'Only before nouns.' },
        { vi: 'tên', en: 'name' },
        { vi: 'gì', en: 'what' },
        { vi: 'ai', en: 'who' },
        { vi: 'vợ', en: 'wife', voice: 'm' },
        { vi: 'chồng', en: 'husband', voice: 'f' },
        { vi: 'trai', en: 'male', note: '**em trai** is a younger brother, **con trai** is a son.' },
        { vi: 'gái', en: 'female', note: '**chị gái** is an older sister, **con gái** is a daughter.' },
        { vi: 'của', en: 'of, belonging to' },
        { vi: 'phải', en: 'right, correct' },
        { vi: 'vâng', en: 'yes (polite)', note: 'Northern. Use it with people older than you.' },
      ],
      pattern: {
        title: 'A is B',
        lead: '**là** connects two nouns.',
        frames: [{ en: 'This is Nam.', slots: [{ vi: 'Đây', label: 'A' }, { vi: 'là', label: 'is', hot: true }, { vi: 'Nam', label: 'B' }] }, { en: 'This is not Nam.', slots: [{ vi: 'Đây', label: 'A' }, { vi: 'không phải là', label: 'is not', hot: true }, { vi: 'Nam', label: 'B' }] }, { en: 'Is this Nam?', slots: [{ vi: 'Đây', label: 'A' }, { vi: 'có phải là', label: '', hot: true }, { vi: 'Nam', label: 'B' }, { vi: 'không', label: '', hot: true }] }],
        remember: '**là** only stands before nouns, never before words like **khỏe**.',
        notes: [
          'There is no single word for "my". Use whatever you call yourself with this listener. With close family, **của** can be dropped.',
          'After **phải**, **là** is often left out: **Đây không phải chú Nam.**',
          'Use **là** only before nouns. Before words like **khỏe**, leave it out.',
        ],
        examples: [
          { scene: 'to your bác', vi: 'Cháu tên là Tom ạ.', en: 'My name is Tom.', voice: 'm' },
          { scene: 'to your bác', vi: 'Đây là vợ cháu ạ.', en: 'This is my wife.', voice: 'm' },
          { scene: 'to someone you call anh', vi: 'Đây là vợ em ạ.', en: 'This is my wife.', voice: 'm' },
          { scene: 'to someone you call em', vi: 'Đây là vợ anh.', en: 'This is my wife.', voice: 'm' },
          { scene: 'to anyone', vi: 'Đây không phải là chú Nam.', en: 'This is not chú Nam.', voice: 'm' },
          { scene: 'to your parents', vi: 'Đây có phải là cậu Minh không ạ?', en: 'Is this cậu Minh?', voice: 'f' },
        ],
        items: withReplies(withTwists('c1r3', introductions)),
      },
    },
  ],
  tonePairs: [
    [{ vi: 'chào', en: 'hello' }, { vi: 'cháo', en: 'rice porridge' }],
    [{ vi: 'con', en: 'child' }, { vi: 'còn', en: 'and what about' }],
    [{ vi: 'bố', en: 'father' }, { vi: 'bồ', en: 'lover (informal)' }, { vi: 'bổ', en: 'nutritious' }, { vi: 'bộ', en: 'set' }],
    [{ vi: 'cô', en: 'aunt' }, { vi: 'cố', en: 'to try' }, { vi: 'cổ', en: 'neck' }, { vi: 'cỗ', en: 'feast' }],
    [{ vi: 'là', en: 'is' }, { vi: 'lá', en: 'leaf' }, { vi: 'lạ', en: 'strange' }],
  ],
  story: {
    title: 'Tom meets the family',
    intro: "Tom is married to Lan. Today he meets her grandparents and her mother's brother.",
    gloss: [],
    scenes: [
      {
        title: 'On the way: family photos',
        lines: [
          { who: 'Tom', vi: 'Đây là ai?', en: 'Who is this?', voice: 'm' },
          { who: 'Lan', vi: 'Đây là bố mẹ của em.', en: 'These are my parents.', voice: 'f' },
          { who: 'Tom', vi: 'Đây có phải là chú Nam không?', en: 'Is this chú Nam?', voice: 'm' },
          { who: 'Lan', vi: 'Không, đây không phải là chú Nam.', en: "No, this isn't chú Nam.", voice: 'f' },
          { who: 'Lan', vi: 'Đây là cậu Minh, em trai của mẹ.', en: "This is cậu Minh, Mum's younger brother.", voice: 'f' },
        ],
      },
      {
        title: "At Lan's grandparents'",
        lines: [
          { who: 'Lan', vi: 'Cháu chào ông bà ạ!', en: 'Hello, Grandma and Grandpa!', voice: 'f' },
          { who: 'Bà', vi: 'Chào cháu! Cháu có khỏe không?', en: 'Hello! How are you?', voice: 'f' },
          { who: 'Lan', vi: 'Cháu khỏe ạ. Bà có khỏe không ạ?', en: "I'm well. How are you?", voice: 'f' },
          { who: 'Bà', vi: 'Bà khỏe, cảm ơn cháu. Đây có phải là chồng cháu không?', en: "I'm well, thank you. Is this your husband?", voice: 'f' },
          { who: 'Lan', vi: 'Vâng ạ, đây là chồng cháu.', en: 'Yes, this is my husband.', voice: 'f' },
          { who: 'Tom', vi: 'Cháu chào ông bà ạ! Cháu tên là Tom.', en: 'Hello! My name is Tom.', voice: 'm' },
          { who: 'Cậu Minh', vi: 'Chào Tom! Cậu là Minh.', en: "Hello, Tom! I'm Minh.", voice: 'm' },
          { who: 'Tom', vi: 'Cháu chào cậu Minh ạ! Cậu có khỏe không ạ?', en: 'Hello, uncle Minh! How are you?', voice: 'm' },
          { who: 'Cậu Minh', vi: 'Cậu khỏe, còn cháu?', en: "I'm well, and you?", voice: 'm' },
          { who: 'Tom', vi: 'Cháu cũng khỏe ạ, cảm ơn cậu.', en: "I'm well too, thank you.", voice: 'm' },
        ],
      },
    ],
    part: 'Tom',
    questions: [
      {
        question: 'Lan calls herself **em** in the first scene and **cháu** in the second. Why?',
        options: ['She talks to a different person', 'She is more polite outside', 'She talks about someone else'],
        answer: 0,
        why: 'With Tom she is **em**. With her grandparents she is **cháu**.',
      },
      {
        question: "Is Minh older or younger than Lan's mother?",
        options: ['Older', 'Younger', 'The text does not say'],
        answer: 1,
        why: '**cậu** and **em trai của mẹ** both mean a younger brother of the mother.',
      },
      {
        question: 'Who is **chú Nam** to Lan?',
        options: ["Her mother's younger brother", "Her father's younger brother", 'Her older brother'],
        answer: 1,
        why: "**chú** is the father's younger brother.",
      },
      {
        question: 'What does the grandmother want to know about Tom?',
        options: ['His name', 'How he is', "Whether he is Lan's husband"],
        answer: 2,
        why: '**Đây có phải là chồng cháu không?** asks whether this is her husband.',
      },
    ],
    swap: {
      task: "Now Tom does not meet cậu Minh, but Hoa, an older sister of Lan's mother. Change his lines.",
      items: [
        { vi: 'Cháu chào bác Hoa ạ!', en: 'Hello, aunt Hoa!', voice: 'm', ask: 'Tom greets Hoa.', alt: ['Cháu chào bác ạ'] },
        { vi: 'Bác có khỏe không ạ?', en: 'How are you?', voice: 'm', ask: 'Tom asks Hoa how she is.' },
        { vi: 'Cháu cũng khỏe ạ, cảm ơn bác.', en: "I'm well too, thank you.", voice: 'm', ask: 'Hoa is well and asks about Tom.' },
      ],
    },
  },
  talk: {
    title: 'A photo on your phone',
    intro: "You are Tom. An old lady next door to Lan's parents would like to get to know you. You call her **bà** and are **cháu**.",
    turns: [
      { you: { vi: 'Cháu chào bà ạ!', en: 'Hello!', voice: 'm', ask: 'You speak first, because you are younger.' } },
      {
        they: { who: 'Bà', vi: 'Chào cháu! Cháu tên là gì?', en: 'Hello! What is your name?', voice: 'f' },
        you: { vi: 'Cháu tên là Tom ạ.', en: 'My name is Tom.', voice: 'm', ask: 'You tell her your name.', alt: ['Cháu là Tom ạ.', 'Tên cháu là Tom ạ.', 'Tên của cháu là Tom ạ.'] },
      },
      {
        they: { who: 'Bà', vi: 'Cháu có khỏe không?', en: 'How are you?', voice: 'f' },
        you: { vi: 'Cháu khỏe ạ, còn bà?', en: "I'm well, and you?", voice: 'm', ask: 'You are well and want to know how she is.', alt: ['Cháu khỏe ạ, còn bà ạ?'] },
      },
      {
        they: { who: 'Bà', vi: 'Bà cũng khỏe. Đây là ai?', en: "I'm well too. Who is this?", voice: 'f' },
        you: { vi: 'Đây là vợ cháu ạ.', en: 'This is my wife.', voice: 'm', ask: 'She points at a photo of Lan, your wife.', alt: ['Đây là vợ của cháu ạ.'] },
      },
      {
        they: { who: 'Bà', vi: 'Còn đây? Đây có phải là bố cháu không?', en: 'And this? Is this your father?', voice: 'f' },
        you: { vi: 'Không ạ, đây là anh trai cháu.', en: 'No, this is my older brother.', voice: 'm', ask: 'The man in the photo is your older brother.', alt: ['Không ạ, đây là anh trai của cháu.', 'Không ạ, đây là anh trai cháu ạ.', 'Không ạ, đây là anh trai của cháu ạ.'] },
      },
    ],
    end: { who: 'Bà', vi: 'Cảm ơn cháu!', en: 'Thank you!', voice: 'f' },
  },
  finals: [
    { vi: 'Cháu chào dì ạ.', en: 'Hello.', voice: 'm', ask: "To your mother's younger sister" },
    { vi: 'Cháu chào bác Hùng ạ.', en: 'Hello, uncle Hùng.', voice: 'f', ask: "To Hùng, your father's older brother" },
    { vi: 'Anh có khỏe không ạ?', en: 'How are you?', voice: 'f', ask: 'To your older brother', alt: ['Anh có khỏe không'] },
    { vi: 'Dì có khỏe không ạ?', en: 'How are you?', voice: 'm', ask: "To your mother's younger sister" },
    { vi: 'Cháu khỏe ạ, còn cô?', en: "I'm well, and you?", voice: 'm', ask: 'Your father\'s younger sister asks how you are', alt: ['Cháu khỏe ạ, còn cô ạ'] },
    { vi: 'Con không khỏe ạ.', en: "I'm not well.", voice: 'f', ask: 'To your mother', alt: ['Con không khỏe'] },
    { vi: 'Em tên là gì?', en: 'What is your name?', voice: 'f', ask: 'To someone a little younger than you' },
    { vi: 'Đây là mẹ cháu ạ.', en: 'This is my mother.', voice: 'm', ask: 'To someone you call bác', alt: ['Đây là mẹ của cháu ạ'] },
    { vi: 'Đây là em gái của mẹ.', en: "This is Mum's younger sister.", voice: 'f', ask: 'To your brother, looking at a photo', alt: ['Đây là em gái mẹ'] },
    { vi: 'Đây có phải là chú Hùng không ạ?', en: 'Is this chú Hùng?', voice: 'm', ask: 'To your grandparents, looking at a photo' },
    {
      vi: 'Đây không phải là chồng cháu. Đây là anh trai cháu ạ.',
      en: 'This is not my husband. This is my older brother.',
      voice: 'f',
      ask: 'To someone you call bác',
      alt: ['Đây không phải là chồng của cháu. Đây là anh trai của cháu ạ', 'Đây không phải là chồng cháu ạ. Đây là anh trai cháu ạ', 'Đây không phải là chồng cháu ạ. Đây là anh trai cháu'],
    },
    {
      vi: 'Đây không phải là vợ em. Đây là chị gái em ạ.',
      en: 'This is not my wife. This is my older sister.',
      voice: 'm',
      ask: 'To someone you call anh',
      alt: ['Đây không phải là vợ của em. Đây là chị gái của em ạ', 'Đây không phải là vợ em ạ. Đây là chị gái em ạ', 'Đây không phải là vợ em ạ. Đây là chị gái em'],
    },
  ],
  task: 'Show someone a family photo and introduce five people in Vietnamese.',
}

