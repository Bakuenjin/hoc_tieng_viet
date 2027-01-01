import { useMemo, useState } from 'react'
import { display, ROUNDS, wordVoice } from '../content/index'
import type { Round, Voice, Word } from '../content/types'
import { play } from '../lib/audio'
import { readable, small, tr } from '../lib/lang'
import { learned } from '../lib/path'
import { isHeld, isSecure, topic, type Progress } from '../lib/progress'
import { roundOf, TONE_SETS } from '../lib/session'
import { TONE_HOW, TONE_WORD } from '../lib/spots'
import { useProgress } from '../lib/store'
import { syllables, toneOf, tokens } from '../lib/vi'
import { boxes, useFonts } from './fit'
import { Back, Button, HandSentence, IconButton, LinkRow, Listen, Note, Rich, Section, Sign, Staff, TextLink, Title } from './kit'
import { useRecorder } from './recorder'

/** Tick: known. Cross: known once, but missed since. Nothing: still new. */
const signOf = (p: Progress, vi: string): boolean | undefined => {
  const w = p.words[vi]
  if (!w?.secureOn) return undefined
  return !(w.streak === 0 || (w.held === false && w.streak < 2))
}

export function WordRow({ word }: { word: Word }) {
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
          <span>{display(word.vi)}</span>
        </span>
        {!long && <Staff tone={toneOf(word.vi)} />}
        <span className="text">{word.en}</span>
      </a>
    </li>
  )
}

/** The words of one lesson. */
export function PackPage({ round }: { round: Round }) {
  const p = useProgress()
  const have = learned(p, round)
  const all = have === round.words.length
  const seen = round.words.some((w) => p.words[w.vi]?.seen)
  const done = topic(p, round.id).passed && all
  return (
    <>
      <Back href={done ? '#/look/words' : '#/'}>{tr(done ? 'My words' : 'Your path')}</Back>
      <Title>{round.title}</Title>
      <ul className="g1">
        {round.words.map((w) => (
          <WordRow key={w.vi} word={w} />
        ))}
      </ul>
      <div className="g1">
        {all && !done ? (
          <Button href={`#/grammar/${round.id}`} icon="grammar">
            {tr('Now the grammar')}
          </Button>
        ) : (
          <Button href={`#/run/words/${round.id}`} icon={all ? 'repeat' : 'words'} kind={all ? 'second' : 'main'}>
            {all ? tr('Write them again') : seen ? tr('Learn the other {0}', round.words.length - have) : tr('Learn {0} words', round.words.length)}
          </Button>
        )}
      </div>
      {done && (
        <div className="g1">
          <LinkRow icon="grammar" href={`#/grammar/${round.id}`}>
            {round.pattern.title}
          </LinkRow>
        </div>
      )}
    </>
  )
}

/** Two short sentences with the word, the simplest first. */
function sentencesWith(vi: string) {
  return ROUNDS.filter((r) => readable(r.id))
    .flatMap((r) => r.pattern.items)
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
          <span>{display(word.vi)}</span>
        </p>
        {tones.length === 1 && (
          <div>
            <Staff tone={tones[0]} w={5} h={4} word={word.vi} />
          </div>
        )}
      </div>
      {tones.length === 1 && (
        <p className="small pencil">
          <span lang="vi">{TONE_WORD[tones[0]]}</span>: {small(tr(TONE_HOW[tones[0]]))}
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
          label={tr('Listen, a different voice each time')}
          caption={tr('Listen')}
          onClick={() => {
            void play(word.vi, voice)
            setVoice(voice === 'm' ? 'f' : 'm')
          }}
        />
        <IconButton icon="slow" label={tr('Play slowly')} caption={tr('Slowly')} onClick={() => void play(word.vi, wordVoice(word), true)} />
        {recorder.supported && <IconButton icon={recorder.active === 0 ? 'stop' : 'record'} label={tr(recorder.active === 0 ? 'Stop recording' : 'Record yourself')} caption={tr(recorder.active === 0 ? 'Stop' : 'Record')} onClick={() => void recorder.toggle(0)} />}
      </div>
      {recorder.takes[0] && (
        <p className="g1">
          <TextLink onClick={() => recorder.listen(0)}>{tr('Play mine')}</TextLink>
        </p>
      )}
      <Section title={tr('In a sentence')}>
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
          <b className="strong">{tr('Sounds close')}</b>
          {close.map((w, i) => (
            <span key={w.vi}>
              {i > 0 && ', '}
              <b lang="vi" className="vi">
                {display(w.vi)}
              </b>{' '}
              {w.en}
            </span>
          ))}
        </Note>
      )}
      <p className="small pencil g1">{tr(isHeld(p, word.vi) ? 'You still knew this on another day.' : isSecure(p, word.vi) ? 'Learned. It comes back for a check.' : 'Not learned yet.')}</p>
    </>
  )
}

