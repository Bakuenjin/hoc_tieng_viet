/** One German sentence for several Vietnamese ones: who is meant only shows in the Vietnamese. */
export const same = (de: string, ...vi: string[]) => Object.fromEntries(vi.map((v) => [v, de]))

// What several chapters say about the family. The same few sentences for thirteen people, so only the people are written out.

/** In English after "your", in Vietnamese, what you call yourself, and in German: who, whom, with whom. */
const PEOPLE: [en: string, vi: string, self: string, who: string, whom: string, withWhom: string][] = [
  ['father', 'bố', 'con', 'dein Vater', 'deinen Vater', 'deinem Vater'],
  ['mother', 'mẹ', 'con', 'deine Mutter', 'deine Mutter', 'deiner Mutter'],
  ['parents', '', 'con', 'deine Eltern', 'deine Eltern', 'deinen Eltern'],
  ['grandfather', 'ông', 'cháu', 'dein Opa', 'deinen Opa', 'deinem Opa'],
  ['grandmother', 'bà', 'cháu', 'deine Oma', 'deine Oma', 'deiner Oma'],
  ['grandparents', '', 'cháu', 'deine Großeltern', 'deine Großeltern', 'deinen Großeltern'],
  ['older brother', 'anh', 'em', 'dein älterer Bruder', 'deinen älteren Bruder', 'deinem älteren Bruder'],
  ['older sister', 'chị', 'em', 'deine ältere Schwester', 'deine ältere Schwester', 'deiner älteren Schwester'],
  ["mother's older sister", 'bác', 'cháu', 'die ältere Schwester deiner Mutter', 'die ältere Schwester deiner Mutter', 'der älteren Schwester deiner Mutter'],
  ["father's younger brother", 'chú', 'cháu', 'der jüngere Bruder deines Vaters', 'den jüngeren Bruder deines Vaters', 'dem jüngeren Bruder deines Vaters'],
  ["father's younger sister", 'cô', 'cháu', 'die jüngere Schwester deines Vaters', 'die jüngere Schwester deines Vaters', 'der jüngeren Schwester deines Vaters'],
  ["mother's younger brother", 'cậu', 'cháu', 'der jüngere Bruder deiner Mutter', 'den jüngeren Bruder deiner Mutter', 'dem jüngeren Bruder deiner Mutter'],
  ["mother's younger sister", 'dì', 'cháu', 'die jüngere Schwester deiner Mutter', 'die jüngere Schwester deiner Mutter', 'der jüngeren Schwester deiner Mutter'],
  ['younger brother', 'em', '', 'dein jüngerer Bruder', 'deinen jüngeren Bruder', 'deinem jüngeren Bruder'],
  ['younger sister', 'em', '', 'deine jüngere Schwester', 'deine jüngere Schwester', 'deiner jüngeren Schwester'],
  ['own child', 'con', '', 'dein eigenes Kind', 'dein eigenes Kind', 'deinem eigenen Kind'],
  ['grandchild', 'cháu', '', 'dein Enkelkind', 'dein Enkelkind', 'deinem Enkelkind'],
  ['niece', 'cháu', '', 'deine Nichte', 'deine Nichte', 'deiner Nichte'],
]
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const MANY = ['parents', 'grandparents']

const family = PEOPLE.flatMap(([en, vi, self, who, whom, withWhom]): [string, string][] => {
  const many = MANY.includes(en)
  return [
    [`To your ${en}, you call yourself **${self}**.`, `Bei ${withWhom} nennst du dich **${self}**.`],
    [`Your ${en} is **${vi}**.`, `${cap(who)} ist **${vi}**.`],
    [`**${vi}** is your ${en}.`, `**${vi}** ist ${who}.`],
    [`You greet your ${en}.`, `Du begrüßt ${whom}.`],
    [`You greet your ${en} around noon.`, `Du begrüßt mittags ${whom}.`],
    [`You ask your ${en}.`, `Du fragst ${whom}.`],
    [`You tell your ${en}.`, `Du sagst es ${withWhom}.`],
    [`You tell your ${en}, politely.`, `Du sagst es ${withWhom}, ganz höflich.`],
    [`You answer your ${en}.`, `Du antwortest ${withWhom}.`],
    [`You are at the table with your ${en}.`, `Du sitzt am Tisch mit ${withWhom}.`],
    [`You are on the phone with your ${en}.`, `Du telefonierst mit ${withWhom}.`],
    [`You offer your ${en} more.`, `Du bietest ${withWhom} mehr an.`],
    [`Your ${en} ask${many ? '' : 's'} how you are.`, `${cap(who)} frag${many ? 'en' : 't'}, wie es dir geht.`],
    [`Your ${en} is well and asks about you.`, `${cap(withWhom)} geht es gut. ${en.endsWith('brother') || en.endsWith('father') ? 'Er' : 'Sie'} fragt nach dir.`],
    [`Your ${en} offers you more food.`, `${cap(who)} bietet dir noch mehr Essen an.`],
    [`To your ${en}`, `Zu ${withWhom}`],
    [`to your ${en}`, `zu ${withWhom}`],
  ]
})

export const SHARED: Record<string, string> = {
  ...Object.fromEntries(family),
  '**anh** is an older brother.': '**anh** ist ein älterer Bruder.',
  '**chị** is an older sister.': '**chị** ist eine ältere Schwester.',
  '**em** is someone younger than you.': '**em** ist jemand, der jünger ist als du.',
  '**bác** is an older brother or sister of your parents.': '**bác** ist ein älterer Bruder oder eine ältere Schwester deiner Eltern.',
  'You answer and ask back.': 'Du antwortest und fragst zurück.',
  'You decline politely.': 'Du lehnst höflich ab.',

  'a child to their father': 'ein Kind mit seinem Vater',
  'a child to their mother': 'ein Kind mit seiner Mutter',
  'a child to their parents': 'ein Kind mit seinen Eltern',
  'a grandchild to their grandfather': 'ein Enkelkind mit seinem Opa',
  'a grandchild to their grandmother': 'ein Enkelkind mit seiner Oma',
  'a grandchild to their grandparents': 'ein Enkelkind mit seinen Großeltern',
  'a younger sibling to their older brother': 'jemand mit seinem älteren Bruder',
  'a younger sibling to their older sister': 'jemand mit seiner älteren Schwester',
  "someone to their mother's older sister": 'jemand mit der älteren Schwester seiner Mutter',
  "someone to their father's younger brother": 'jemand mit dem jüngeren Bruder seines Vaters',
  "someone to their father's younger sister": 'jemand mit der jüngeren Schwester seines Vaters',
  "someone to their mother's younger brother": 'jemand mit dem jüngeren Bruder seiner Mutter',
  "someone to their mother's younger sister": 'jemand mit der jüngeren Schwester seiner Mutter',

  '**ạ** comes at the very end.': '**ạ** steht ganz am Ende.',
  'A yes/no question ends with **không**, only **ạ** can follow.': 'Eine Ja-Nein-Frage endet mit **không**, danach kann nur noch **ạ** kommen.',
  '**không** before the quality means "not".': 'Steht **không** davor, heißt es „nicht“.',
  'Turn it into a polite question.': 'Mach daraus eine höfliche Frage.',
  'Turn it into a question.': 'Mach daraus eine Frage.',
  'Make it negative.': 'Sag, dass es nicht so ist.',
  'The older man is **anh**.': 'Der ältere Mann ist **anh**.',
  'The older woman is **chị**.': 'Die ältere Frau ist **chị**.',
  'You are the older man and talk to someone you call em.': 'Du bist der ältere Mann und redest mit jemandem, den du em nennst.',
  'You are the older woman and talk to someone you call em.': 'Du bist die ältere Frau und redest mit jemandem, den du em nennst.',
  'You were called **con**, so you answer as **con**.': 'Du wurdest **con** genannt, also antwortest du als **con**.',
  'You were called **em**, so you answer as **em**.': 'Du wurdest **em** genannt, also antwortest du als **em**.',
  'You were called **cháu**, so you answer as **cháu**.': 'Du wurdest **cháu** genannt, also antwortest du als **cháu**.',
  'to someone you call anh': 'zu jemandem, den du anh nennst',
  'to someone you call em': 'zu jemandem, den du em nennst',
  'To someone you call anh': 'Zu jemandem, den du anh nennst',
  'To someone you call bác': 'Zu jemandem, den du bác nennst',
  'to anyone': 'zu jedem',
  'to your bác': 'zu deinem bác',
  'you': 'du',
  'them': 'wen',
  'person': 'wer',
  'quality': 'wie',
}
