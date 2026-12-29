import { useMemo, useRef, useState } from 'react'
import { ALL_WORDS, CHAPTERS, ROUNDS, wordVoice } from '../content/index'
import type { Round, Voice, Word } from '../content/types'
import { play } from '../lib/audio'
import { dueWords, isHeld, isSecure, newWordsPaused, pageClosed, secureIn, secureWords, topicForUnused, unusedWords, type Progress } from '../lib/progress'
import { roundOf, TONE_SETS } from '../lib/session'
import { useProgress } from '../lib/store'
import { plain, syllables, toneOf, tokens } from '../lib/vi'
import { boxes, useFonts } from './fit'
import { Back, Button, HandSentence, IconButton, LinkRow, Listen, Note, Rich, Row, Section, Sign, Staff, Tap, TextLink, Title } from './kit'
import { TONE_HOW } from './Tones'
import { useRecorder } from './recorder'
import { TONE_WORD } from '../lib/spots'

/** Tick: known. Cross: known once, but missed since. Nothing: still new. */
const signOf = (p: Progress, vi: string): boolean | undefined => {
  const w = p.words[vi]
  if (!w?.secureOn) return undefined
  return !(w.streak === 0 || (w.held === false && w.streak < 2))
}

function WordRow({ word }: { word: Word }) {
  const p = useProgress()
  useFonts()
  const sign = signOf(p, word.vi)
  // Two-syllable words and long ones leave no room for the tone line.
  const long = word.vi.includes(' ') || boxes(word.vi, 'hand') > 4
  return (
    <li className={`wordrow ${long ? 'long' : ''}`}>
      {sign !== undefined && <Sign ok={sign} />}
      <a href={`#/word/${encodeURIComponent(word.vi)}`}>
        <span className="hand" lang="vi">
          <span>{word.vi}</span>
        </span>
        {!long && <Staff tone={toneOf(word.vi)} />}
        <span className="text">{word.en}</span>
      </a>
    </li>
  )
}

export function WordsIndex() {
  const p = useProgress()
  const [query, setQuery] = useState<string | null>(null)
  const field = useRef<HTMLInputElement>(null)
  const known = secureWords(p).length
  const due = dueWords(p, new Date()).length
  const q = plain(query ?? '')
  const found = q ? ALL_WORDS.filter((w) => plain(w.vi).includes(q) || w.en.toLowerCase().includes((query ?? '').trim().toLowerCase())) : []
  return (
    <>
      <div className="between">
        <h1 className="title">Words</h1>
        <span className="g1">
          <Tap
            icon={query === null ? 'search' : 'close'}
            label={query === null ? 'Search' : 'Close search'}
            onClick={() => {
              setQuery(query === null ? '' : null)
              setTimeout(() => field.current?.focus())
            }}
          />
        </span>
      </div>
      {query !== null ? (
        <>
          <div className="writing g1">
            <input ref={field} className="writeline print" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search words" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          </div>
          <p className="small pencil">English, or Vietnamese without accents</p>
          <ul className="g1">
            {found.map((w) => (
              <WordRow key={w.vi} word={w} />
            ))}
          </ul>
          {q && !found.length && (
            <>
              <p className="text pencil">No words found for “{query}”.</p>
              <p>
                <TextLink onClick={() => setQuery(null)}>Show all pages</TextLink>
              </p>
            </>
          )}
        </>
      ) : (
        <>
          <p className="text g1">{known ? `${known} known${due ? `, ${due} to refresh` : ', all fresh'}` : `${ALL_WORDS.length} words on ${ROUNDS.length} pages`}</p>
          {known > 0 && (
            <div className="g1">
              <Button href="#/run/refresh" icon="repeat" w={9} kind={due ? 'main' : 'second'}>
                {due ? `Refresh ${due} ${due === 1 ? 'word' : 'words'}` : 'Practise anyway'}
              </Button>
            </div>
          )}
          <Section title="Pages">
            <ul>
              {ROUNDS.map((r, i) => {
                const have = secureIn(p, r)
                const all = have === r.words.length
                const shut = !all && pageClosed(p, r)
                const seen = r.words.some((w) => p.words[w.vi]?.seen)
                return (
                  <Row
                    key={r.id}
                    href={`#/words/${r.id}`}
                    name={r.title}
                    state={shut ? 'Clipped shut' : seen ? `${have} of ${r.words.length} known` : `New, ${r.words.length} words`}
                    icon={shut ? 'clip' : 'next'}
                    lead={<span className={`num ${all ? 'full' : shut ? 'shut' : ''}`}>{i + 1}</span>}
                  />
                )
              })}
            </ul>
          </Section>
          <div className="g2">
            <LinkRow icon="family" href="#/family">
              Family tree
            </LinkRow>
          </div>
        </>
      )}
    </>
  )
}

/** Shown when too many words wait for their first sentence. */
export function LimitNote({ here }: { here: boolean }) {
  const p = useProgress()
  const topic = topicForUnused(p)
  return (
    <Note clip turn={-0.8}>
      <h2>{here ? 'This page is clipped shut' : 'The next page is clipped shut'}</h2>
      <p>
        {unusedWords(p).length} of your words have never been in a sentence. New ones come after some “{topic.pattern.title}”. Everything else stays open.
      </p>
      <a className="notebutton" href={`#/run/grammar/${topic.id}/mix`}>
        Do the grammar
      </a>
    </Note>
  )
}

export function PackPage({ round }: { round: Round }) {
  const p = useProgress()
  const have = secureIn(p, round)
  const all = have === round.words.length
  const seen = round.words.some((w) => p.words[w.vi]?.seen)
  const shut = !all && pageClosed(p, round)
  return (
    <>
      <Back href="#/words">Words, page {ROUNDS.indexOf(round) + 1}</Back>
      <Title>{round.title}</Title>
      <ul className="g1">
        {round.words.map((w) => (
          <WordRow key={w.vi} word={w} />
        ))}
      </ul>
      {shut ? (
        <LimitNote here />
      ) : (
        <>
          <div className="g1">
            <Button href={`#/run/words/${round.id}`} icon={all ? 'repeat' : 'words'} kind={all ? 'second' : 'main'} w={9}>
              {all ? 'Write them again' : seen ? `Learn the other ${round.words.length - have}` : `Learn ${round.words.length} words`}
            </Button>
          </div>
          <div className="g1">
            <LinkRow icon="grammar" href={`#/grammar/${round.id}`}>
              {round.pattern.title}
            </LinkRow>
          </div>
          {all && newWordsPaused(p) && <LimitNote here={false} />}
        </>
      )}
    </>
  )
}

/** Two short sentences with the word, the simplest first. */
function sentencesWith(vi: string) {
  return ROUNDS.flatMap((r) => r.pattern.items)
    .filter((i) => tokens(i.vi).includes(vi))
    .sort((a, b) => a.vi.length - b.vi.length)
    .filter((_, i, all) => i === 0 || i === Math.floor(all.length / 3))
    .slice(0, 2)
}

export function WordPage({ word }: { word: Word }) {
  const p = useProgress()
  const round = roundOf(word.vi)
  const [voice, setVoice] = useState<Voice>(wordVoice(word))
  const recorder = useRecorder()
  const examples = useMemo(() => sentencesWith(word.vi), [word])
  const close = TONE_SETS.find((s) => s.some((w) => w.vi === word.vi))?.filter((w) => w.vi !== word.vi)
  const tones = syllables(word.vi).map(toneOf)
  return (
    <>
      <Back href={`#/words/${round.id}`}>{round.title}</Back>
      <div className="hero g1">
        <p className="hand-big" lang="vi">
          <span>{word.vi}</span>
        </p>
        {tones.length === 1 && (
          <div>
            <Staff tone={tones[0]} w={5} h={4} />
          </div>
        )}
      </div>
      {tones.length === 1 && (
        <p className="small pencil">
          <span lang="vi">{TONE_WORD[tones[0]]}</span>: {TONE_HOW[tones[0]].toLowerCase()}
        </p>
      )}
      <h1 className="title">{word.en}</h1>
      {word.note && (
        <p className="text g1">
          <Rich>{word.note}</Rich>
        </p>
      )}
      <div className="buttons g1">
        <IconButton
          icon="listen"
          label="Listen, a different voice each time"
          caption="Listen"
          onClick={() => {
            void play(word.vi, voice)
            setVoice(voice === 'm' ? 'f' : 'm')
          }}
        />
        <IconButton icon="slow" label="Play slowly" caption="Slowly" onClick={() => void play(word.vi, wordVoice(word), true)} />
        {recorder.supported && <IconButton icon={recorder.active === 0 ? 'stop' : 'record'} label={recorder.active === 0 ? 'Stop recording' : 'Record yourself'} caption={recorder.active === 0 ? 'Stop' : 'Record'} onClick={() => void recorder.toggle(0)} />}
      </div>
      {recorder.takes[0] && (
        <p className="g1">
          <TextLink onClick={() => recorder.listen(0)}>Play mine</TextLink>
        </p>
      )}
      <Section title="In a sentence">
        {examples.map((s) => (
          <div key={s.vi} className="said g1">
            <Listen text={s.vi} voice={s.voice} margin />
            <HandSentence text={s.vi} />
            <p className="small pencil">{s.en}</p>
          </div>
        ))}
      </Section>
      {close && close.length > 0 && (
        <Note turn={-1.2}>
          <b className="strong">Sounds close</b>
          {close.map((w, i) => (
            <span key={w.vi}>
              {i > 0 && ', '}
              <b lang="vi" className="vi">
                {w.vi}
              </b>{' '}
              {w.en}
            </span>
          ))}
        </Note>
      )}
      <p className="small pencil g1">{isHeld(p, word.vi) ? 'You still knew this on another day.' : isSecure(p, word.vi) ? 'Learned. It comes back for a check.' : 'Not learned yet.'}</p>
    </>
  )
}

export const chapterOf = (round: Round) => CHAPTERS.find((c) => c.rounds.includes(round))!
