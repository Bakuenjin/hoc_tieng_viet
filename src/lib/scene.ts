// Which words of a situation decide the sentence: who the other person is, and who the learner is. They are marked, so nobody reads over them.

/** From and to, in letters. */
export type Span = [from: number, to: number]

const KIN = 'mothers?-in-law|fathers?-in-law|parents-in-law|grandmother|grandfather|grandparents|grandma|grandpa|grandchild|grandson|granddaughter|mother|father|parents|mum|dad|brothers?|sisters?|sons?|daughters?|child|children|kids|baby|wife|husband|aunt|uncle|niece|nephew|cousin|teacher|boss|class|pupils?|students?|friends?|girlfriend|boyfriend|colleagues?|neighbours?|family'
const STRANGER = 'man|woman|lady|gentleman|girl|boy|friend|colleague|neighbour|guest|waiter|waitress|student|pupil|visitor|seller|shop assistant|customer|patient|cousin|couple|child|kid'
const VERWANDT = 'Schwiegermutter|Schwiegervater|Schwiegereltern|Großeltern|Oma|Opa|Mutter|Vater|Eltern|Mama|Papa|Bruder|Brüder|Schwester|Schwestern|Sohn|Tochter|Kind|Kinder|Enkelkind|Enkel|Enkelin|Baby|Frau|Mann|Tante|Onkel|Nichte|Neffe|Lehrer|Lehrerin|Chef|Chefin|Klasse|Freund|Freundin|Freunde|Kollege|Kollegen|Kollegin|Nachbar|Nachbarn|Nachbarin'
const SAID = 'anh|chị|em|cô|chú|bác|ông|bà|cháu|con|cậu|dì|bạn'
/** No letter of the word goes on. \b does not know the letters of Vietnamese and German. */
const END = '(?![\\p{L}-])'
const re = (source: string, flags = 'u') => new RegExp(source, flags)

/** Older, younger, or what one says to this person: nothing tells more. */
const AGE = [
  re(`(?:(?:a little|a bit|much|a few years|some years) )?(?:older|younger) than (?:you|your ${KIN.replace(/\|/g, '|your ')})${END}`),
  re(`(?:about |almost )?(?:as old as (?:you|your (?:${KIN}))|(?:of )?your (?:own )?age)${END}`),
  re(`(?:[Yy]ou (?:both |all )?call (?:(?:him|her|them|the \\p{L}+) )?|calls? you )(?:${SAID})${END}`),
  re(`(?:(?:etwas|ein bisschen|ein wenig|viel) )?(?:älter|jünger)(?: ist)? als (?:du|dein\\p{L}* (?:${VERWANDT}))${END}`),
  re('(?:den|die|der|das) du \\p{L}+ nennst'),
]
const NEAR = `[Yy]our (?:own )?(?:(?:mother|father|wife|husband|son|daughter|friend)[’']s )?(?:(?:older|younger|little|big|youngest|oldest|best|new|old) )*(?:${KIN})`
const NAH = `(?:[Dd]ein\\p{L}* (?:eigen\\p{L}* )?|(?:[Dd]er|[Dd]ie|[Dd]en|[Dd]em) (?=(?:älter|jünger)\\p{L}* \\p{L}+ dein))(?:(?:älter|jünger|klein|groß|best|neu|alt)\\p{L}* )*(?:${VERWANDT})(?: dein\\p{L}* (?:${VERWANDT})s?)?`
const PERSON = re(`(?:${NEAR}|${NAH}|[Aa]n? (?:elderly|older|old|younger|young|little) (?:${STRANGER})|[Aa] friend|[Tt]he (?:elderly|older|old|young|little) (?:${STRANGER}|one)|[Ee]inen? (?:älter|jünger|alt|jung)\\p{L}* \\p{L}+|[Ee]inen Freund|[Ee]ine Freundin|(?<= )(?:Mum|Dad|Grandma|Grandpa|Mama|Papa|Oma|Opa))${END}`, 'gu')
/** Whoever stands behind one of these is spoken to. */
const SPOKEN_TO = /(?:\b(?:ask|tell|greet|answer|phone|promise|offer|show|help|thank|invite|bring|to|with)|begrüßt(?: mittags)?|fragst|antwortest|sagst(?: es)?|erzählst|bietest|[Zz]u|mit) $/u
const SELF = re(`(?<=You are (?:both )?)(?:a|an|the)(?: (?:older|younger|young|little))? (?:woman|man|boy|girl|mother|father|grandmother|grandfather|teacher|doctor|nurse|child)${END}|(?<=Du bist )(?:eine?|der|die)(?: (?:älter|jünger|klein)\\p{L}*)? (?:Frau|Mann|Junge|Mädchen|Mutter|Vater|Oma|Opa|Lehrer|Lehrerin|Kind)${END}`)

/** With the full stop or comma behind it, which would stand alone on the colour otherwise. */
const span = (text: string, at: number, length: number): Span => [at, at + length + (/[.,?!]/.test(text[at + length] ?? '') ? 1 : 0)]

/** At most two places: the other person, and the learner if that matters, or a second person. */
export function decisive(text: string): Span[] {
  const age = AGE.map((r) => text.match(r)).filter((m) => m !== null).sort((a, b) => a.index! - b.index!)
  const people = [...text.matchAll(PERSON)]
  const other = age[0] ?? people.find((m) => SPOKEN_TO.test(text.slice(0, m.index))) ?? people[0]
  // Someone else's brother or sister has a word of their own. With an age, everything is said.
  const second = text.match(SELF) ?? (age.length ? age[1] : people.find((m) => m !== other && /[’']s |dein\p{L}* (?:Vaters|Mutter)$/u.test(m[0])))
  return [other, second]
    .filter((m) => m != null)
    .map((m) => span(text, m.index!, m[0].length))
    .sort((a, b) => a[0] - b[0])
    .filter(([from], i, all) => !i || from >= all[i - 1][1])
}

const TASK = /(?:^|(?<=[.!?] ))(?:Turn it into an?|Make it|Ask for the|Ask for|Ask|Say that|Say|Kindly tell|Tell|Start with|Join|Mach daraus eine?|Sag, dass|Sag|Frag nach|Frag) (?=[^.!?]+[.!?]?$)/u

/** What an instruction is about: everything after "Turn it into a". */
export function point(task: string): Span[] {
  const m = task.match(TASK)
  return m ? [[m.index! + m[0].length, task.length]] : []
}
