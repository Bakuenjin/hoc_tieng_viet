// Learning and refreshing words: meet, know, write.
import { useEffect, useMemo, useRef, useState } from 'react'
import { display, WORDS, wordVoice } from '../../content/index'
import type { Voice, Word } from '../../content/types'
import { accentOpen, judge } from '../../lib/answer'
import { play, preload } from '../../lib/audio'
import { accentMistakes, toneLine } from '../../lib/correct'
import { small, tr } from '../../lib/lang'
import { isSecure, markSeen, recall, secureWords } from '../../lib/progress'
import { afterAnswer, meaningOptions, spellingOptions, type WordCard } from '../../lib/session'
import { TONE_HOW, TONE_WORD } from '../../lib/spots'
import { current, keepData, update } from '../../lib/store'
import { plain, syllables, toneOf } from '../../lib/vi'
import { Button, Icon, IconButton, Rich, Sign, Staff, type HandWord } from '../kit'
import { typesTelex, ViInput } from '../ViInput'
import { ticked } from './exercises'
import { Desk, helpersOf, Solution, useEcho } from './desk'
import { Frame, Next, Reason, useDigits, useEnter } from './frame'
import { Written } from './written'

const other = (v: Voice): Voice => (v === 'm' ? 'f' : 'm')

interface CardProps {
  word: Word
  close: string
  done: number
  total: number
  onAnswer: (right: boolean) => void
}

export function WordCards({ start, close, onOver }: { start: WordCard[]; close: string; onOver: () => void }) {
  const [queue, setQueue] = useState(start)
  const [turn, setTurn] = useState(0)
  const card = queue[0]

  useEffect(() => {
    queue.slice(0, 5).forEach((c) => {
      preload(c.vi, 'm')
      preload(c.vi, 'f')
    })
  }, [queue])
  useEffect(keepData, [])

  if (!card) return null
  const word = WORDS.get(card.vi)!
  const answer = (right: boolean) => {
    if (card.stage === 'meet') update((p) => markSeen(p, card.vi))
    if (card.stage === 'write') update((p) => recall(p, card.vi, right, new Date()))
    const next = afterAnswer(queue, right, isSecure(current(), card.vi))
    setQueue(next)
    setTurn(turn + 1)
    if (!next.length) onOver()
  }
  const total = Math.max(start.length, queue.length)
  const props = { word, close, done: total - queue.length, total, onAnswer: answer }
  if (card.stage === 'meet') return <Meet key={turn} {...props} />
  if (card.stage === 'know') return <Know key={turn} {...props} />
  return <Write key={turn} {...props} />
}

const Big = ({ word }: { word: string }) => {
  const tones = syllables(word).map(toneOf)
  return (
    <>
      <div className="hero">
        <p className="hand-big" lang="vi">
          <span>{word}</span>
        </p>
        {tones.length === 1 && <Staff tone={tones[0]} w={5} h={4} word={word} waits />}
      </div>
      {tones.length === 1 && (
        <p className="small pencil">
          <span lang="vi">{TONE_WORD[tones[0]]}</span>: {small(tr(TONE_HOW[tones[0]]))}
        </p>
      )}
    </>
  )
}

const WordNote = ({ word }: { word: Word }) =>
  word.note ? (
    <p className="text">
      <Rich>{word.note}</Rich>
    </p>
  ) : null

function Meet({ word, close, done, total, onAnswer }: CardProps) {
  const voice = wordVoice(word)
  useEffect(() => void play(word.vi, voice), [word, voice])
  const next = () => onAnswer(true)
  useEnter(next)
  return (
    <Frame close={close} done={done} total={total} foot={<Button onClick={next}>{tr('Got it')}</Button>}>
      <p className="small pencil g1">{tr('New word')}</p>
      <Big word={display(word.vi)} />
      <h1 className="title g1">{word.en}</h1>
      {word.note && (
        <p className="text g1">
          <Rich>{word.note}</Rich>
        </p>
      )}
      <div className="buttons g1">
        <IconButton icon="listen" label={tr('Play, male voice')} caption={tr('Him')} onClick={() => void play(word.vi, 'm')} />
        <IconButton icon="listen" label={tr('Play, female voice')} caption={tr('Her')} onClick={() => void play(word.vi, 'f')} />
        <IconButton icon="slow" label={tr('Play slowly')} caption={tr('Slowly')} onClick={() => void play(word.vi, voice, true)} />
      </div>
    </Frame>
  )
}

function Know({ word, close, done, total, onAnswer }: CardProps) {
  const voice = other(wordVoice(word))
  const options = useMemo(() => meaningOptions(word), [word])
  const [given, setGiven] = useState<number | null>(null)
  const right = given !== null && options[given] === word.en
  useEffect(() => void play(word.vi, voice), [word, voice])
  const choose = (i: number) => {
    if (given !== null) return
    setGiven(i)
    ticked(options[i] === word.en)
  }
  useDigits(options.length, choose, given === null)
  const next = () => onAnswer(right)
  useEnter(given === null ? undefined : next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Next onClick={next} />}>
      <p className="small pencil g1">{tr('What does it mean?')}</p>
      <div className="hero">
        <p className="hand-big" lang="vi">
          <span>{display(word.vi)}</span>
        </p>
        <span className="g1">
          <IconButton icon="listen" label={tr('Listen')} onClick={() => void play(word.vi, voice)} />
        </span>
      </div>
      {options.map((o, i) => (
        <button key={o} type="button" className={`choice ${given === null ? '' : o === word.en ? 'ok' : i === given ? 'no' : 'off'}`} onClick={() => choose(i)} disabled={given !== null}>
          <span>{o}</span>
          {given !== null && (o === word.en || i === given) && <Icon name={o === word.en ? 'right' : 'wrong'} />}
        </button>
      ))}
      {given !== null && (
        <div className="g1">
          <Reason ok={right}>{tr('**{0}** means {1}.', display(word.vi), word.en)}</Reason>
          <WordNote word={word} />
        </div>
      )}
    </Frame>
  )
}

/** After so many words, nobody needs to be told how writing works here. */
const HINT_UNTIL = 5

/** Letters first, then the accent. Works without a Vietnamese keyboard and still trains the tone. */
function Write({ word, close, done, total, onAnswer }: CardProps) {
  const voice = wordVoice(word)
  const [text, setText] = useState('')
  const [phase, setPhase] = useState<'type' | 'accent' | 'done'>('type')
  const [result, setResult] = useState({ right: false, given: '' })
  const echo = useEcho({ vi: word.vi, voice })
  const field = useRef<HTMLTextAreaElement>(null)
  const options = useMemo(() => spellingOptions(word.vi), [word])
  const newHere = secureWords(current()).length < HINT_UNTIL

  useEffect(() => field.current?.focus({ preventScroll: true }), [])

  const finish = (right: boolean, given: string) => {
    setResult({ right, given })
    setPhase('done')
    void play(word.vi, voice)
  }
  const check = () => {
    if (!text.trim()) return
    if (accentOpen(text, word.vi)) setPhase('accent')
    else finish(judge(text, [word.vi]) === 'right', text.trim())
  }
  const choose = (i: number) => finish(options[i] === word.vi, options[i])
  useDigits(options.length, choose, phase === 'accent')
  const next = () => onAnswer(result.right)
  // Right letters, wrong accent: the red pen shows where.
  const accents = plain(result.given) === plain(word.vi) ? accentMistakes(result.given, word.vi) : []
  useEnter(phase === 'type' ? check : phase === 'done' ? next : undefined)

  const tones = syllables(word.vi).map(toneOf)
  const words: HandWord[] = phase === 'accent' ? [{ text }] : accents.length ? syllables(result.given).map((t, at) => ({ text: t, right: accents.find((m) => m.at === at)?.right })) : result.given.split(' ').map((t) => ({ text: t, mark: result.right ? undefined : 'struck' }))

  return (
    <Desk
      close={close}
      done={done}
      total={total}
      typed
      scene={<p className="text">{tr('Write it in Vietnamese')}</p>}
      task={<h1 className="head">{word.en}</h1>}
      answer={
        <>
          {phase === 'type' ? (
            <ViInput field={field} value={text} onChange={setText} label={tr('Your answer in Vietnamese')} />
          ) : (
            <div className="said">
              {phase === 'done' && result.given && <Sign ok={result.right} fresh />}
              <Written key={phase} words={result.given || phase === 'accent' ? words : []} lines={1} right={phase === 'done' && result.right} />
            </div>
          )}
          {phase === 'type' && newHere && <p className="small pencil g1">{tr('Plain letters are enough. The accent comes next.')}{typesTelex() && ` ${tr('Telex works too.')}`}</p>}
          {phase === 'accent' && <p className="text g1">{tr('Right letters. Which one is it?')}</p>}
        </>
      }
      helpers={
        phase === 'done' ? (
          helpersOf(echo.sound, echo.record)
        ) : (
          <Button kind="second" onClick={() => finish(false, '')}>
            {tr("I don't know")}
          </Button>
        )
      }
      action={
        phase === 'done' ? (
          <Next onClick={next} />
        ) : (
          <Button onClick={check} disabled={phase === 'accent' || !text.trim()} icon="right">
            {tr('Check')}
          </Button>
        )
      }
      below={
        phase === 'accent' ? (
          <div className="toneboxes low">
            {options.map((o, i) => (
              <button key={o} type="button" className="tonebox" onClick={() => choose(i)}>
                <span className="hand" lang="vi">
                  <span>{o}</span>
                </span>
                <span className="staffs">
                  {syllables(o).map((s, k) => (
                    <Staff key={k} tone={toneOf(s)} />
                  ))}
                </span>
              </button>
            ))}
          </div>
        ) : phase === 'done' ? (
          <>
            <Solution text={display(word.vi)}>{tones.length === 1 && <Staff tone={tones[0]} w={4} h={2} word={word.vi} waits />}</Solution>
            <p className="text because">
              <Rich>{toneLine(word.vi)}</Rich>
            </p>
            <WordNote word={word} />
            {echo.mine}
          </>
        ) : undefined
      }
    />
  )
}
