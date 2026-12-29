// One suggestion for today, and why. Everything else stays open.
import { CHAPTERS, ROUNDS, WORDS } from '../content/index'
import { chapterWorks, dueWords, isSecure, mood, newWordsPaused, readable, RULES, secureIn, topicForUnused, unusedWords, wordsForTopic, type Progress } from './progress'
import { explainSpot, openSpots, TONE_WORD, tonesOf } from './spots'

export type Area = 'words' | 'grammar' | 'tones' | 'reading'

export interface Tip {
  area: Area
  title: string
  why: string
  /** Starts right away. */
  go: string
  action: string
  /** The page behind it. */
  page: string
}

export function recommend(p: Progress, now: Date): Tip {
  const first = ROUNDS[0]
  const started = Object.values(p.words).some((w) => w.seen)
  if (!started)
    return { area: 'words', title: 'Your first words', why: `Eleven words for saying hello in a family. The first grammar page uses all of them.`, go: `#/run/words/${first.id}`, action: 'Start', page: `#/words/${first.id}` }

  const due = dueWords(p, now)
  if (due.length >= 5)
    return { area: 'words', title: `Refresh ${due.length} words`, why: 'You learned them a while ago. A few minutes now, and they stay.', go: '#/run/refresh', action: 'Refresh', page: '#/words' }

  const [spot] = openSpots(p)
  if (spot) {
    const tones = spot.key.startsWith('tone:')
    const title = tones ? tonesOf(spot.key).map((t) => TONE_WORD[t]).join(' or ') : spot.key.startsWith('order:') ? `Word order: ${spot.spot.good}` : `${spot.spot.bad} or ${spot.spot.good}`
    return { area: tones ? 'tones' : 'grammar', title, why: `${explainSpot(spot.key, spot.spot)}.`, go: `#/run/fix/${encodeURIComponent(spot.key)}`, action: 'Practise', page: spot.spot.topic ? `#/grammar/${spot.spot.topic}` : '#/tones' }
  }

  if (newWordsPaused(p)) {
    const r = topicForUnused(p)
    return { area: 'grammar', title: r.pattern.title, why: `${unusedWords(p).length} of your words have never been in a sentence. This page uses many of them.`, go: `#/run/grammar/${r.id}/mix`, action: 'Practise', page: `#/grammar/${r.id}` }
  }

  const page = ROUNDS.find((r) => r.words.some((w) => p.words[w.vi]?.seen) && secureIn(p, r) < r.words.length)
  if (page && secureIn(p, page) / page.words.length < 0.8)
    return { area: 'words', title: page.title, why: `${secureIn(p, page)} of ${page.words.length} words are in. Finish the page while they are fresh.`, go: `#/run/words/${page.id}`, action: 'Continue', page: `#/words/${page.id}` }

  const ready = ROUNDS.find((r) => mood(p, r.id) !== 'works' && wordsForTopic(p, r).known / wordsForTopic(p, r).all >= 0.8)
  if (ready) {
    const state = mood(p, ready.id)
    return { area: 'grammar', title: ready.pattern.title, why: state === 'new' ? 'You know the words for it. Now put them into sentences.' : 'You started this page, and it does not work reliably yet.', go: `#/run/grammar/${ready.id}/mix`, action: 'Practise', page: `#/grammar/${ready.id}` }
  }

  const text = CHAPTERS.find((c) => readable(p, c) >= RULES.readable && !p.stories[c.id]?.questions)
  if (text) return { area: 'reading', title: text.story.title, why: 'You know almost every word in this text.', go: `#/run/story/${text.id}/listen`, action: 'Listen first', page: `#/reading/${text.id}` }

  const test = CHAPTERS.find((c) => chapterWorks(p, c) && !p.tests[c.id]?.passed)
  if (test) return { area: 'grammar', title: 'Seven new sentences', why: `You know everything from "${test.title}". See whether it works in sentences you have never seen.`, go: `#/run/test/${test.id}`, action: 'Try it', page: '#/grammar' }

  const next = ROUNDS.find((r) => !r.words.some((w) => p.words[w.vi]?.seen))
  if (next) return { area: 'words', title: next.title, why: `${next.words.length} new words. Everything you started so far works.`, go: `#/run/words/${next.id}`, action: 'Start', page: `#/words/${next.id}` }

  if (due.length) return { area: 'words', title: `Refresh ${due.length} ${due.length === 1 ? 'word' : 'words'}`, why: 'Not much today.', go: '#/run/refresh', action: 'Refresh', page: '#/words' }
  return { area: 'tones', title: 'Train your ears', why: 'Everything is fresh. Tones never have enough practice.', go: '#/run/tones/mix', action: 'Listen', page: '#/tones' }
}

/** One line about each area for the start page. */
export function areaStatus(p: Progress, now: Date): Record<Area, string> {
  const known = [...WORDS.keys()].filter((v) => isSecure(p, v)).length
  const due = dueWords(p, now).length
  const works = ROUNDS.filter((r) => mood(p, r.id) === 'works').length
  const shaky = ROUNDS.filter((r) => mood(p, r.id) === 'shaky').length
  const tone = openSpots(p).find((s) => s.key.startsWith('tone:'))
  const heard = Object.values(p.tones).reduce((n, t) => n + (t?.total ?? 0), 0)
  const best = Math.max(...CHAPTERS.map((c) => readable(p, c)))
  return {
    words: known ? `${known} known${due ? `, ${due} to refresh` : ''}` : `${WORDS.size} words on ${ROUNDS.length} pages`,
    grammar: shaky ? `${works} of ${ROUNDS.length} work, ${shaky} ${shaky === 1 ? 'needs' : 'need'} care` : works ? `${works} of ${ROUNDS.length} topics work` : `${ROUNDS.length} topics`,
    tones: tone ? `${tonesOf(tone.key).map((t) => TONE_WORD[t]).join(' and ')} get mixed up` : heard ? 'No pair stands out' : 'Six tones, one page',
    reading: `${CHAPTERS.length} texts, ${Math.round(best * 100)} % known words`,
  }
}
