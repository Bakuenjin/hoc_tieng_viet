import { useState } from 'react'
import { ALL_WORDS, CHAPTERS, ROUNDS } from '../content/index'
import { finished, finishedRounds, grammarOpen, learned, openRounds, stepsOf, textOpen } from '../lib/path'
import { mood, secureWords } from '../lib/progress'
import { useProgress } from '../lib/store'
import { plain } from '../lib/vi'
import { Back, LinkRow, Patch, Row, TextLink, Title } from './kit'
import { WordRow } from './Words'

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`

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
      <h1 className="title">Look up</h1>
      <div className="writing g1">
        <input className="writeline print" type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search your words" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      </div>
      <p className="small pencil">Your words, in English or Vietnamese</p>
      {q ? (
        <>
          <ul className="g1">
            {found.map((w) => (
              <WordRow key={w.vi} word={w} />
            ))}
          </ul>
          {!found.length && <p className="text pencil">“{query}” is not in your words yet.</p>}
          <p className="g1">
            <TextLink onClick={() => setQuery('')}>Clear</TextLink>
          </p>
        </>
      ) : (
        <>
          <ul className="g1">
            <Row href="#/look/words" name="My words" state={`${secureWords(p).length} learned`} lead={<Patch icon="words" color="yellow" />} />
            <Row href="#/look/grammar" name="My grammar" state={topics ? `${many(topics, 'topic', 'topics')} finished` : 'After your first words'} lead={<Patch icon="grammar" color="pink" />} />
            <Row href="#/look/texts" name="My texts" state={texts ? many(texts, 'text', 'texts') : 'After three lessons'} lead={<Patch icon="reading" color="green" />} />
            <Row href="#/tones" name="Six tones" state="And letters that surprise" lead={<Patch icon="tones" color="blue" />} />
            <Row href="#/family" name="Family tree" state="Who is called what" lead={<Patch icon="family" color="blue" />} />
          </ul>
          <div className="g2 narrow">
            <LinkRow icon="settings" href="#/settings">
              Settings
            </LinkRow>
          </div>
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
        To your path
      </LinkRow>
    </div>
  </>
)

export function MyWords() {
  const p = useProgress()
  const rounds = openRounds(p).filter((r) => r.words.some((w) => p.words[w.vi]?.seen))
  return (
    <>
      <Back href="#/look">Look up</Back>
      <h1 className="title">My words</h1>
      <ul>
        {rounds.map((r) => {
          const have = learned(p, r)
          return <Row key={r.id} href={`#/words/${r.id}`} name={r.title} state={`${have} of ${r.words.length} learned`} lead={<span className={`num ${have === r.words.length ? 'full' : ''}`}>{ROUNDS.indexOf(r) + 1}</span>} />
        })}
      </ul>
      {!rounds.length && <Empty>Your first words are waiting on the path.</Empty>}
    </>
  )
}

export function MyGrammar() {
  const p = useProgress()
  const rounds = ROUNDS.filter((r) => grammarOpen(p, r))
  return (
    <>
      <Back href="#/look">Look up</Back>
      <h1 className="title">My grammar</h1>
      <ul>
        {rounds.map((r) => {
          const m = mood(p, r.id)
          return <Row key={r.id} href={`#/grammar/${r.id}`} name={r.pattern.title} state={{ new: 'Open', started: 'Started', works: 'Finished', shaky: 'Finished, but a bit shaky' }[m]} sign={m === 'works' ? true : m === 'shaky' ? false : undefined} />
        })}
      </ul>
      {!rounds.length && <Empty>The first topic opens after your first words.</Empty>}
    </>
  )
}

export function MyTexts() {
  const p = useProgress()
  const texts = CHAPTERS.filter((c) => textOpen(p, c))
  return (
    <>
      <Back href="#/look">Look up</Back>
      <Title>My texts</Title>
      <ul>
        {texts.map((c) => {
          const read = finished(p, stepsOf(c).find((s) => s.kind === 'text')!)
          return <Row key={c.id} href={`#/reading/${c.id}`} name={c.story.title} state={read ? 'Read and understood' : 'Not read yet'} sign={read || undefined} />
        })}
      </ul>
      {!texts.length && <Empty>The first text opens after three lessons.</Empty>}
    </>
  )
}
