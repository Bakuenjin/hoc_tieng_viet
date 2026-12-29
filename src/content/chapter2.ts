import { cap, ELDERS, otherSelf, say, SELVES, whySelf } from './people'
import { withReplies } from './replies'
import { withTwists } from './twists'
import type { Chapter, Item, Voice } from './types'

const flip = (v: Voice): Voice => (v === 'm' ? 'f' : 'm')

// ---- Round 1: I + mời + you + verb

const invite = (act: string, en: string, who: (p: (typeof ELDERS)[number]) => boolean): Item[] =>
  ELDERS.filter(who).map((p) => ({
    vi: `${cap(p.self)} mời ${p.vi} ${act} ạ.`,
    en: say(en, p.name),
    voice: act === 'ăn cơm' ? p.voice : flip(p.voice),
    ask: `You are at the table with ${p.en}.`,
    gap: { at: 0, options: SELVES, why: whySelf(p) },
    wrong: { vi: `${cap(otherSelf(p.self))} mời ${p.vi} ${act} ạ.`, at: 0, why: whySelf(p) },
    who: p.who,
  }))

const invitations: Item[] = [
  ...invite('ăn cơm', 'Please enjoy the meal', () => true),
  ...invite('uống nước', 'Please have some water', () => true),
  ...invite('uống bia', 'Please have a beer', (p) => !!p.beer),
  {
    vi: 'Cháu mời mọi người ăn cơm ạ.',
    en: 'Please enjoy the meal, everyone.',
    voice: 'm',
    ask: "You are the youngest at your grandparents' table and invite everyone at once.",
    gap: { at: 2, options: ['mọi người', 'các', 'ai'], why: '**mọi người** means everyone.' },
  },
  { vi: 'Anh mời em uống bia.', en: 'Let me get you a beer.', voice: 'm', ask: 'You are the older man and talk to someone you call em.' },
  { vi: 'Chị mời em uống nước.', en: 'Please have some water.', voice: 'f', ask: 'You are the older woman and talk to someone you call em.' },
  {
    vi: 'Cháu mời các bác ăn cơm ạ.',
    en: 'Please enjoy the meal.',
    voice: 'f',
    ask: 'You are at the table with several people you call bác.',
    gap: { at: 2, options: ['các', 'có', 'còn'], why: '**các** makes it several people.' },
  },
]

// ---- Round 2: thing + quality (+ quá)

const NO_LA = 'No **là** before a quality. **ngon** follows directly.'
const THINGS = [
  ['Món', 'dish', 'm'],
  ['Cơm', 'rice', 'f'],
  ['Bia', 'beer', 'm'],
] as const

const describing: Item[] = [
  ...THINGS.flatMap(([thing, en, voice]): Item[] => [
    {
      vi: `${thing} này ngon quá!`,
      en: `This ${en} is so good!`,
      voice,
      ask: `You like the ${en}.`,
      gap: { at: 3, options: ['quá', 'thêm', 'cũng'], why: '**quá** comes last and makes it an exclamation.' },
      wrong: { vi: `${thing} này là ngon quá!`, at: 2, why: NO_LA },
    },
    {
      vi: `${thing} này có ngon không?`,
      en: `Is this ${en} good?`,
      voice: flip(voice),
      ask: `You ask a friend about the ${en}.`,
      from: { vi: `${thing} này ngon.`, task: 'Turn it into a question.' },
      gap: { at: 2, options: ['có', 'là', 'quá'], why: 'A yes/no question ends with **không**. **có** can stand before the quality, but does not have to.' },
    },
    {
      vi: `${thing} này không ngon.`,
      en: `This ${en} is not good.`,
      voice,
      ask: `You do not like the ${en}. Only say this quietly.`,
      from: { vi: `${thing} này ngon.`, task: 'Make it negative.' },
    },
  ]),
  ...ELDERS.map((p): Item => ({
    vi: `${cap(p.vi)} có đói không ạ?`,
    en: say('Are you hungry', p.name, '?'),
    voice: flip(p.voice),
    ask: `You ask ${p.en}.`,
    alt: p.self === 'em' ? [`${p.vi} có đói không?`] : undefined,
    from: { vi: `${cap(p.vi)} đói.`, task: 'Turn it into a polite question.' },
  })),
  { vi: 'Em có đói không?', en: 'Are you hungry?', voice: 'm', ask: 'You ask your younger sister.' },
  { vi: 'Con có đói không?', en: 'Are you hungry?', voice: 'f', ask: 'You ask your own child.' },
  { vi: 'Cháu có đói không?', en: 'Are you hungry?', voice: 'm', ask: 'You ask your grandchild.' },
  ...(
    [
      ['con', 'your mother', 'm'],
      ['cháu', 'your grandmother', 'f'],
      ['em', 'your older sister', 'm'],
    ] as const
  ).flatMap(([self, to, voice]): Item[] => [
    {
      vi: `${cap(self)} đói quá!`,
      en: "I'm so hungry!",
      voice,
      ask: `You tell ${to}.`,
      gap: { at: 0, options: SELVES, why: `To ${to}, you call yourself **${self}**.` },
      wrong: { vi: `${cap(self)} là đói quá!`, at: 1, why: 'No **là** before a quality. **đói** follows directly.' },
    },
    { vi: `${cap(self)} no quá!`, en: "I'm so full!", voice: flip(voice), ask: `You tell ${to}.` },
    {
      vi: `${cap(self)} không đói ạ.`,
      en: "I'm not hungry.",
      voice,
      ask: `You tell ${to}, politely.`,
      from: { vi: `${cap(self)} đói.`, task: 'Make it negative and polite.' },
    },
  ]),
  ...(
    [
      ['Cháu ăn thêm cơm không?', 'Would you like some more rice?', 'You offer your grandchild more.', 'f'],
      ['Con ăn thêm cơm không?', 'Would you like some more rice?', 'You offer your own child more.', 'm'],
      ['Em ăn thêm món này không?', 'Would you like some more of this dish?', 'You offer your younger brother more.', 'f'],
      ['Em uống thêm bia không?', 'Would you like another beer?', 'You offer someone you call em more.', 'm'],
      ['Cháu uống thêm nước không?', 'Would you like some more water?', 'You offer your niece more.', 'm'],
    ] as const
  ).map(([vi, en, ask, voice]): Item => ({
    vi,
    en,
    ask,
    voice,
    alt: [vi.replace(' ', ' có ')],
    gap: { at: 2, options: ['thêm', 'quá', 'này'], why: '**thêm** follows the verb and means "more".' },
  })),
]

// ---- Round 3: chưa and rồi

const YET = 'In a question, **chưa** comes last (only **ạ** can follow).'
const NOT_YET = 'For "not yet", **chưa** stands before the verb.'

const THIRD = [
  ['Ông bà', 'Grandma and Grandpa', 'have', 'f'],
  ['Cậu Minh', 'Uncle Minh', 'has', 'm'],
  ['Dì Hoa', 'Aunt Hoa', 'has', 'f'],
  ['Anh Nam', 'Nam', 'has', 'm'],
  ['Bố', 'Dad', 'has', 'f'],
] as const

const yetOrAlready: Item[] = [
  ...ELDERS.map((p): Item => ({
    vi: `${cap(p.vi)} ăn cơm chưa ạ?`,
    en: say('Have you eaten yet', p.name, '?'),
    voice: flip(p.voice),
    ask: `You greet ${p.en} around noon.`,
    alt: p.self === 'em' ? [`${p.vi} ăn cơm chưa?`] : undefined,
    gap: { at: p.vi.split(' ').length + 2, options: ['chưa', 'rồi', 'quá'], why: YET },
  })),
  { vi: 'Em ăn cơm chưa?', en: 'Have you eaten yet?', voice: 'm', ask: 'You ask your younger sister.' },
  { vi: 'Con ăn cơm chưa?', en: 'Have you eaten yet?', voice: 'f', ask: 'You ask your own child.' },
  ...(
    [
      ['Mẹ', 'Mum', 'm'],
      ['Bố', 'Dad', 'f'],
    ] as const
  ).map(([vi, en, voice]): Item => ({
    vi: `${vi} nấu cơm chưa ạ?`,
    en: `Have you cooked yet, ${en}?`,
    voice,
    ask: `You come home and ask ${en}.`,
    from: { vi: `${vi} nấu cơm rồi.`, task: 'Ask politely whether it has happened yet.' },
  })),
  ...(
    [
      ['Mẹ', 'your mother', 'm'],
      ['Chị', 'your older sister', 'm'],
      ['Anh', 'your older brother', 'f'],
      ['Bác', "your mother's older sister", 'f'],
    ] as const
  ).map(([vi, to, voice]): Item => ({
    vi: `${vi} về nhà chưa ạ?`,
    en: 'Are you home yet?',
    voice,
    ask: `You are on the phone with ${to}.`,
    alt: ['Chị', 'Anh'].includes(vi) ? [`${vi} về nhà chưa?`] : undefined,
  })),
  ...(
    [
      ['con', 'your mother', 'm'],
      ['cháu', 'your grandfather', 'f'],
      ['em', 'your older brother', 'f'],
    ] as const
  ).flatMap(([self, to, voice]): Item[] => {
    const S = cap(self)
    return [
      {
        vi: `${S} ăn cơm rồi ạ.`,
        en: 'I have already eaten.',
        voice,
        ask: `You answer ${to}.`,
        alt: [`Dạ, ${self} ăn cơm rồi ạ`],
        gap: { at: 3, options: ['rồi', 'chưa', 'quá'], why: '**rồi** after the verb means it has happened.' },
      },
      {
        vi: `${S} chưa ăn cơm ạ.`,
        en: "I haven't eaten yet.",
        voice: flip(voice),
        ask: `You answer ${to}.`,
        alt: [`Dạ, ${self} chưa ăn cơm ạ`],
        from: { vi: `${S} ăn cơm rồi ạ.`, task: 'Say that it has not happened yet.' },
        wrong: { vi: `${S} ăn chưa cơm ạ.`, at: 2, why: NOT_YET },
      },
      {
        vi: `Dạ, ${self} no rồi ạ.`,
        en: "I'm full.",
        voice,
        ask: `${cap(to)} offers you more food. You decline politely.`,
        alt: [`${S} no rồi ạ`],
        gap: { at: 3, options: ['rồi', 'chưa', 'thêm'], why: '**rồi** shows that this has changed: you are full now.' },
      },
      {
        vi: `${S} về nhà rồi ạ.`,
        en: "I'm home now.",
        voice: flip(voice),
        ask: `You are on the phone with ${to}.`,
      },
    ]
  }),
  ...THIRD.flatMap(([vi, en, has, voice]): Item[] => [
    {
      vi: `${vi} đến rồi ạ.`,
      en: `${en} ${has} arrived.`,
      voice,
      ask: 'You stand at the door and tell your parents.',
      gap: { at: vi.split(' ').length + 1, options: ['rồi', 'chưa', 'thêm'], why: '**rồi** after the verb means it has happened.' },
    },
    {
      vi: `${vi} đến chưa ạ?`,
      en: `${cap(has)} ${en} arrived yet?`,
      voice: flip(voice),
      ask: 'You ask your mother.',
      from: { vi: `${vi} đến rồi.`, task: 'Ask politely whether it has happened yet.' },
      gap: { at: vi.split(' ').length + 1, options: ['chưa', 'rồi', 'không'], why: YET },
    },
    {
      vi: `${vi} chưa đến ạ.`,
      en: `${en} ${has} not arrived yet.`,
      voice,
      ask: 'You tell your mother.',
      from: { vi: `${vi} đến rồi ạ.`, task: 'Say that it has not happened yet.' },
    },
  ]),
]

// ---- Chapter

export const chapter2: Chapter = {
  id: 'c2',
  title: 'At the table',
  viTitle: 'Ăn cơm với gia đình',
  goals: [
    'Invite people to eat, as many northern families do before a meal',
    'Say that something is tasty and that you are hungry or full',
    'Accept or politely decline more food',
    'Ask whether something has happened yet, and answer',
  ],
  rounds: [
    {
      id: 'c2r1',
      title: 'Inviting',
      words: [
        { vi: 'mời', en: 'to invite, to offer' },
        { vi: 'ăn', en: 'to eat' },
        { vi: 'cơm', en: 'rice, meal', note: 'Cooked rice. **ăn cơm** means to have a meal.' },
        { vi: 'uống', en: 'to drink' },
        { vi: 'nước', en: 'water' },
        { vi: 'bia', en: 'beer' },
        { vi: 'mọi người', en: 'everyone' },
        { vi: 'các', en: 'plural marker', note: 'Stands before the person: **các bác**, several people you call bác.' },
      ],
      note: {
        title: 'Before the first bite',
        body: [
          'In many northern families, the younger people invite the older ones before anyone starts eating. The oldest person is addressed first.',
          'With many people at the table, **Cháu mời mọi người ăn cơm ạ** covers everyone.',
        ],
      },
      pattern: {
        title: 'Please enjoy the meal',
        lead: 'The younger person invites the older one.',
        frames: [{ en: 'Please enjoy the meal, Mum.', slots: [{ vi: 'Con', label: 'you' }, { vi: 'mời', label: 'invite', hot: true }, { vi: 'mẹ', label: 'them' }, { vi: 'ăn cơm', label: 'action' }] }],
        remember: 'Invite the oldest person first, then the next.',
        notes: ['The same pattern works for offering a drink.'],
        examples: [
          { scene: 'to your parents', vi: 'Con mời bố mẹ ăn cơm ạ.', en: 'Please enjoy the meal, Mum and Dad.', voice: 'm' },
          { scene: 'to your bác', vi: 'Cháu mời bác uống nước ạ.', en: 'Please have some water.', voice: 'f' },
          { scene: 'to the whole table', vi: 'Cháu mời mọi người ăn cơm ạ.', en: 'Please enjoy the meal, everyone.', voice: 'm' },
          { scene: 'to someone you call em', vi: 'Anh mời em uống bia.', en: 'Let me get you a beer.', voice: 'm' },
        ],
        items: withReplies(withTwists('c2r1', invitations)),
      },
    },
    {
      id: 'c2r2',
      title: 'Taste and hunger',
      words: [
        { vi: 'món', en: 'dish, course' },
        { vi: 'này', en: 'this (after a noun)' },
        { vi: 'ngon', en: 'tasty' },
        { vi: 'đói', en: 'hungry' },
        { vi: 'no', en: 'full, no longer hungry' },
        { vi: 'quá', en: 'so, very', note: 'In exclamations, after the quality.' },
        { vi: 'thêm', en: 'more, in addition' },
      ],
      pattern: {
        title: 'Tasty, hungry, full',
        lead: 'The quality follows directly. There is no word for "is".',
        frames: [{ en: 'This dish is so good!', slots: [{ vi: 'Món này', label: 'thing' }, { vi: 'ngon', label: 'quality', hot: true }, { vi: 'quá', label: 'so' }] }, { en: 'Is this dish good?', slots: [{ vi: 'Món này', label: 'thing' }, { vi: 'có', label: '', hot: true }, { vi: 'ngon', label: 'quality' }, { vi: 'không', label: '', hot: true }] }],
        remember: 'No **là** before **ngon**, **đói** or **no**.',
        notes: ['This works like **khỏe** in chapter 1: no **là**.', 'Here too, **có** is often left out: **Món này ngon không?** In offers, that is the usual way: **Cháu ăn thêm cơm không?**'],
        examples: [
          { scene: 'to anyone', vi: 'Món này ngon quá!', en: 'This dish is so good!', voice: 'm' },
          { scene: 'to a friend', vi: 'Món này có ngon không?', en: 'Is this dish good?', voice: 'f' },
          { scene: 'to your mother', vi: 'Con đói quá!', en: "I'm so hungry!", voice: 'm' },
          { scene: 'to your grandchild', vi: 'Cháu ăn thêm cơm không?', en: 'Would you like some more rice?', voice: 'f' },
        ],
        items: withReplies(withTwists('c2r2', describing)),
      },
    },
    {
      id: 'c2r3',
      title: 'Already or not yet',
      words: [
        { vi: 'rồi', en: 'already' },
        { vi: 'chưa', en: 'not yet', note: 'At the end of a question it means "yet?"' },
        { vi: 'nấu', en: 'to cook' },
        { vi: 'đến', en: 'to arrive, to come' },
        { vi: 'về', en: 'to go back' },
        { vi: 'nhà', en: 'house, home', note: '**về nhà** means to go home.' },
        { vi: 'dạ', en: 'polite opener', note: 'Starts an answer to someone older.' },
      ],
      pattern: {
        title: 'Not yet, already',
        lead: '**chưa** stands before the verb, **rồi** after it.',
        frames: [{ en: "I haven't eaten yet.", slots: [{ vi: 'Con', label: 'person' }, { vi: 'chưa', label: 'not yet', hot: true }, { vi: 'ăn', label: 'verb' }] }, { en: 'I have already eaten.', slots: [{ vi: 'Con', label: 'person' }, { vi: 'ăn', label: 'verb' }, { vi: 'rồi', label: 'already', hot: true }] }, { en: 'Have you eaten yet, Mum?', slots: [{ vi: 'Mẹ', label: 'person' }, { vi: 'ăn', label: 'verb' }, { vi: 'chưa', label: 'yet?', hot: true }] }],
        remember: '**chưa** before, **rồi** after the verb. At the end, **chưa** asks "yet?"',
        notes: ['When it is clear anyway, **cơm** is left out: **Con ăn rồi ạ.**', 'Short answers: **Rồi ạ** (yes) and **Chưa ạ** (not yet).', '"Have you eaten yet?" is also a normal way to say hello.'],
        examples: [
          { scene: 'to your father', vi: 'Bố ăn cơm chưa ạ?', en: 'Have you eaten yet, Dad?', voice: 'f' },
          { scene: 'he answers', vi: 'Bố ăn rồi.', en: 'I have.', voice: 'm' },
          { scene: 'to your mother', vi: 'Con chưa ăn ạ.', en: "I haven't eaten yet.", voice: 'm' },
          { scene: 'to someone you call em', vi: 'Em về nhà chưa?', en: 'Are you home yet?', voice: 'm' },
        ],
        items: withReplies(withTwists('c2r3', yetOrAlready)),
      },
    },
  ],
  tonePairs: [
    [{ vi: 'mời', en: 'to invite' }, { vi: 'mới', en: 'new' }],
    [{ vi: 'no', en: 'full' }, { vi: 'nó', en: 'he, she, it (informal)' }],
    [{ vi: 'chưa', en: 'not yet' }, { vi: 'chùa', en: 'pagoda' }, { vi: 'chữa', en: 'to repair' }],
    [{ vi: 'chào', en: 'hello' }, { vi: 'cháo', en: 'rice porridge' }],
    [{ vi: 'cô', en: 'aunt' }, { vi: 'cố', en: 'to try' }, { vi: 'cổ', en: 'neck' }, { vi: 'cỗ', en: 'feast' }],
  ],
  story: {
    title: 'Dinner with the family',
    intro: "Tom and Lan are visiting Lan's parents. Uncle Minh is there too.",
    gloss: [
      { vi: 'nhé', en: 'friendly suggestion at the end' },
      { vi: 'ừ', en: 'yes (casual, to someone younger)' },
      { vi: 'đi', en: 'go ahead' },
    ],
    scenes: [
      {
        lines: [
          { who: 'Tom', vi: 'Con chào bố mẹ ạ!', en: 'Hello, Mum and Dad!', voice: 'm' },
          { who: 'Mẹ', vi: 'Chào các con! Các con ăn cơm chưa?', en: 'Hello, you two! Have you eaten yet?', voice: 'f' },
          { who: 'Lan', vi: 'Chưa ạ. Con đói quá!', en: "Not yet. I'm so hungry!", voice: 'f' },
          { who: 'Mẹ', vi: 'Mẹ nấu cơm rồi. Cậu Minh cũng đến rồi.', en: "I've already cooked. Uncle Minh is here too.", voice: 'f' },
          { who: 'Tom', vi: 'Cháu chào cậu Minh ạ!', en: 'Hello, uncle Minh!', voice: 'm' },
          { who: 'Tom', vi: 'Con mời bố mẹ ăn cơm ạ. Cháu mời cậu ăn cơm ạ.', en: 'Please enjoy the meal, Mum and Dad. Please enjoy the meal, uncle.', voice: 'm' },
          { who: 'Bố', vi: 'Ừ, các con ăn đi.', en: 'Yes, go ahead and eat.', voice: 'm' },
          { who: 'Tom', vi: 'Món này ngon quá!', en: 'This dish is so good!', voice: 'm' },
          { who: 'Mẹ', vi: 'Con ăn thêm nhé?', en: 'Will you have some more?', voice: 'f' },
          { who: 'Tom', vi: 'Dạ, con no rồi ạ. Con cảm ơn mẹ.', en: "I'm full. Thank you, Mum.", voice: 'm' },
          { who: 'Cậu Minh', vi: 'Cháu uống bia không?', en: 'Do you want a beer?', voice: 'm' },
          { who: 'Tom', vi: 'Có ạ! Cháu mời cậu ạ.', en: 'Yes! Cheers, uncle.', voice: 'm' },
        ],
      },
    ],
    part: 'Tom',
    questions: [
      {
        question: 'Tom calls himself **con** once and **cháu** another time. Why?',
        options: ["He talks to Lan's parents, then to Minh", 'He is more polite the second time', 'He talks about someone else'],
        answer: 0,
        why: "He says **con** to Lan's parents, whom he also calls bố mẹ, and **cháu** to her uncle.",
      },
      {
        question: 'Which word shows that Tom is full now, but was not before?',
        options: ['dạ', 'rồi', 'ạ'],
        answer: 1,
        why: '**rồi** marks that something has changed or already happened.',
      },
      {
        question: 'Has Lan eaten before she arrives?',
        options: ['Yes', 'No', 'The text does not say'],
        answer: 1,
        why: 'She answers **Chưa ạ**, not yet.',
      },
      {
        question: 'Who invites whom before the meal?',
        options: ['The parents invite Tom', 'Tom invites the older people', 'Minh invites everyone'],
        answer: 1,
        why: 'The younger person speaks first: **Con mời bố mẹ ăn cơm ạ.**',
      },
    ],
    swap: {
      task: "Now it is not uncle Minh at the table, but Lan's grandmother. Change Tom's lines.",
      items: [
        { vi: 'Cháu chào bà ạ!', en: 'Hello, Grandma!', voice: 'm', ask: 'Tom greets her.' },
        { vi: 'Cháu mời bà ăn cơm ạ.', en: 'Please enjoy the meal, Grandma.', voice: 'm', ask: 'Tom invites her before the meal.' },
        { vi: 'Dạ, cháu no rồi ạ. Cháu cảm ơn bà.', en: "I'm full. Thank you, Grandma.", voice: 'm', ask: 'She offers him more food.', alt: ['Cháu no rồi ạ. Cháu cảm ơn bà'] },
      ],
    },
    tip: {
      title: 'Raising glasses',
      body: ['Louder and very common: **Hai ba dô! Hai ba dô! Hai ba uống!** Two, three, cheers! In the north, **d** sounds like z, so you hear "zo".'],
    },
  },
  talk: {
    title: "Dinner at bác Hoa's",
    intro: "Hoa, your mother's older sister, has invited you to dinner. You call her **bác** and are **cháu**.",
    turns: [
      { you: { vi: 'Cháu chào bác ạ!', en: 'Hello!', voice: 'm', ask: 'She opens the door. You speak first.', alt: ['Cháu chào bác Hoa ạ!'] } },
      {
        they: { who: 'Bác Hoa', vi: 'Chào cháu! Cháu ăn cơm chưa?', en: 'Hello! Have you eaten yet?', voice: 'f' },
        you: { vi: 'Cháu chưa ăn cơm ạ.', en: "I haven't eaten yet.", voice: 'm', ask: 'You have not eaten yet.', alt: ['Dạ, cháu chưa ăn cơm ạ.', 'Cháu chưa ăn ạ.', 'Dạ, cháu chưa ăn ạ.', 'Chưa ạ.', 'Dạ, chưa ạ.'] },
      },
      {
        they: { who: 'Bác Hoa', vi: 'Bác nấu cơm rồi. Cháu có đói không?', en: "I've already cooked. Are you hungry?", voice: 'f' },
        you: { vi: 'Có ạ, cháu đói quá!', en: "Yes, I'm so hungry!", voice: 'm', ask: 'You are very hungry.', alt: ['Dạ có, cháu đói quá!', 'Dạ, cháu đói quá!', 'Có ạ, cháu đói quá ạ!'] },
      },
      { you: { vi: 'Cháu mời bác ăn cơm ạ.', en: 'Please enjoy the meal.', voice: 'm', ask: 'The food is on the table. The younger one speaks first.', alt: ['Cháu mời bác Hoa ăn cơm ạ.'] } },
      {
        they: { who: 'Bác Hoa', vi: 'Món này có ngon không?', en: 'Is this dish good?', voice: 'f' },
        you: { vi: 'Món này ngon quá!', en: 'This dish is so good!', voice: 'm', ask: 'You like it very much.', alt: ['Món này ngon quá ạ!', 'Dạ, món này ngon quá!', 'Dạ, món này ngon quá ạ!'] },
      },
      {
        they: { who: 'Bác Hoa', vi: 'Cháu ăn thêm không?', en: 'Would you like some more?', voice: 'f' },
        you: { vi: 'Dạ, cháu no rồi ạ. Cháu cảm ơn bác.', en: "I'm full. Thank you.", voice: 'm', ask: 'You are full by now.', alt: ['Cháu no rồi ạ. Cháu cảm ơn bác.', 'Dạ, cháu no rồi ạ. Cháu cảm ơn bác ạ.', 'Cháu no rồi ạ. Cháu cảm ơn bác ạ.'] },
      },
    ],
    end: { who: 'Bác Hoa', vi: 'Bác cũng no rồi.', en: "I'm full too.", voice: 'f' },
  },
  finals: [
    { vi: 'Cậu ăn cơm chưa ạ?', en: 'Have you eaten yet?', voice: 'f', ask: "To your mother's younger brother" },
    { vi: 'Cháu mời ông bà uống nước ạ.', en: 'Please have some water.', voice: 'm', ask: 'To your grandparents' },
    { vi: 'Chị có đói không ạ?', en: 'Are you hungry?', voice: 'm', ask: 'To your older sister', alt: ['Chị có đói không'] },
    { vi: 'Anh chưa nấu cơm.', en: "I haven't cooked yet.", voice: 'm', ask: 'You are the older brother and talk to your younger sister' },
    { vi: 'Mọi người đến rồi ạ.', en: 'Everyone has arrived.', voice: 'f', ask: 'To someone you call bác' },
    { vi: 'Bà về nhà rồi ạ.', en: 'Grandma has gone home.', voice: 'm', ask: 'To your parents' },
    {
      vi: 'Dạ, cháu no rồi ạ. Cháu cảm ơn dì.',
      en: "I'm full. Thank you.",
      voice: 'f',
      ask: "Your mother's younger sister offers you more food",
      alt: ['Cháu no rồi ạ. Cháu cảm ơn dì', 'Dạ, cháu no rồi ạ. Cháu cảm ơn dì ạ', 'Cháu no rồi ạ. Cháu cảm ơn dì ạ'],
    },
    { vi: 'Em mời chị uống bia ạ.', en: 'Please have a beer.', voice: 'm', ask: 'To your older sister', alt: ['Em mời chị uống bia'] },
    { vi: 'Ông bà chưa về nhà ạ.', en: 'Grandma and Grandpa have not gone home yet.', voice: 'f', ask: 'To your parents' },
    { vi: 'Con chưa về nhà ạ.', en: "I'm not home yet.", voice: 'm', ask: 'On the phone with your mother', alt: ['Dạ, con chưa về nhà ạ'] },
    { vi: 'Món này cũng ngon quá!', en: 'This dish is so good too!', voice: 'f', ask: 'You try the second dish' },
    { vi: 'Bác Hoa ăn thêm cơm không ạ?', en: 'Would you like some more rice?', voice: 'm', ask: "To Hoa, your mother's older sister", alt: ['Bác ăn thêm cơm không ạ', 'Bác có ăn thêm cơm không ạ', 'Bác Hoa có ăn thêm cơm không ạ'] },
  ],
  task: 'At the next family meal or call, invite everyone to eat, or ask one person whether they have eaten yet.',
}
