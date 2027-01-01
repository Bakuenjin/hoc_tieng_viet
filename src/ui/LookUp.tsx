import { useState } from 'react'
import { ALL_WORDS, CHAPTERS, ROUNDS } from '../content/index'
import { NO_AUTOFILL } from '../lib/autofill'
import { tr } from '../lib/lang'
import { finished, finishedRounds, grammarOpen, learned, openRounds, stepsOf, textOpen } from '../lib/path'
import { mood, secureWords } from '../lib/progress'
import { useProgress } from '../lib/store'
import { plain } from '../lib/vi'
import { Back, LinkRow, Patch, Row, TextLink, Title } from './kit'
import { WordRow } from './Words'

/** Everything the learner has already met. Nothing that still lies ahead. */
export function LookUp() {
  const p = useProgress()
  const [query, setQuery] = useState('')
  const q = plain(query)
  const met = ALL_WORDS.filter((w) => p.words[w.vi]?.seen)
  const found = q ? met.filter((w) => plain(w.vi).includes(q) || w.en.toLowerCase().includes(query.trim().toLowerCase())) : []
  const texts = CHAPTERS.filter((c) => textOpen(p, c)).length
  const topics = finishedRounds(p).length
  return (
    <>
      <h1 className="title">{tr('Look up')}</h1>
      <div className="writing g1">
        <input className="writeline" type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={tr('Search your words')} autoCapitalize="off" autoCorrect="off" {...NO_AUTOFILL} spellCheck={false} />
      </div>
      <p className="small pencil">{tr('Your words, in English or Vietnamese')}</p>
      {q ? (
        <>
          <ul className="g1">
            {found.map((w) => (
              <WordRow key={w.vi} word={w} />
            ))}
          </ul>
          {!found.length && <p className="text pencil">{tr('“{0}” is not in your words yet.', query)}</p>}
          <p className="g1">
            <TextLink onClick={() => setQuery('')}>{tr('Clear')}</TextLink>
          </p>
        </>
      ) : (
        <>
          <ul className="g1">
            <Row href="#/look/words" name={tr('My words')} state={tr('{0} learned', secureWords(p).length)} lead={<Patch icon="words" color="yellow" />} />
            <Row href="#/look/grammar" name={tr('My grammar')} state={tr(topics === 1 ? '{0} topic finished' : topics ? '{0} topics finished' : 'After your first words', topics)} lead={<Patch icon="grammar" color="pink" />} />
            <Row href="#/look/texts" name={tr('My texts')} state={tr(texts === 1 ? '{0} text' : texts ? '{0} texts' : 'After three lessons', texts)} lead={<Patch icon="reading" color="green" />} />
            <Row href="#/tones" name={tr('Six tones')} state={tr('And letters that surprise')} lead={<Patch icon="tones" color="blue" />} />
            <Row href="#/family" name={tr('Family tree')} state={tr('Who is called what')} lead={<Patch icon="family" color="blue" />} />
          </ul>
        </>
      )}
    </>
  )
}

const Empty = ({ children }: { children: string }) => (
  <>
    <p className="text pencil g1">{children}</p>
    <div className="g1">
      <LinkRow icon="next" href="#/">
        {tr('To your path')}
      </LinkRow>
    </div>
  </>
)

export function MyWords() {
  const p = useProgress()
  const rounds = openRounds(p).filter((r) => r.words.some((w) => p.words[w.vi]?.seen))
  return (
    <>
      <Back href="#/look">{tr('Look up')}</Back>
      <h1 className="title">{tr('My words')}</h1>
      <ul>
        {rounds.map((r) => {
          const have = learned(p, r)
          return <Row key={r.id} href={`#/words/${r.id}`} name={r.title} state={tr('{0} of {1} learned', have, r.words.length)} lead={<span className={`num ${have === r.words.length ? 'full' : ''}`}>{ROUNDS.indexOf(r) + 1}</span>} />
        })}
      </ul>
      {!rounds.length && <Empty>{tr('Your first words are waiting on the path.')}</Empty>}
    </>
  )
}

const MOODS = { new: 'Open', started: 'Started', works: 'Finished', shaky: 'Finished, but a bit shaky' } as const

export function MyGrammar() {
  const p = useProgress()
  const rounds = ROUNDS.filter((r) => grammarOpen(p, r))
  return (
    <>
      <Back href="#/look">{tr('Look up')}</Back>
      <h1 className="title">{tr('My grammar')}</h1>
      <ul>
        {rounds.map((r) => {
          const m = mood(p, r.id)
          return <Row key={r.id} href={`#/grammar/${r.id}`} name={r.pattern.title} state={tr(MOODS[m])} sign={m === 'works' ? true : m === 'shaky' ? false : undefined} />
        })}
      </ul>
      {!rounds.length && <Empty>{tr('The first topic opens after your first words.')}</Empty>}
    </>
  )
}

export function MyTexts() {
  const p = useProgress()
  const texts = CHAPTERS.filter((c) => textOpen(p, c))
  return (
    <>
      <Back href="#/look">{tr('Look up')}</Back>
      <Title>{tr('My texts')}</Title>
      <ul>
        {texts.map((c) => {
          const read = finished(p, stepsOf(c).find((s) => s.kind === 'text')!)
          return <Row key={c.id} href={`#/reading/${c.id}`} name={c.story.title} state={tr(read ? 'Read and understood' : 'Not read yet')} sign={read || undefined} />
        })}
      </ul>
      {!texts.length && <Empty>{tr('The first text opens after three lessons.')}</Empty>}
    </>
  )
}
