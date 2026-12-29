import { useEffect, useMemo, useRef, useState } from 'react'
import { roundOf, afterAnswer, meaningOptions, spellingOptions, wordQueue, type Card } from '../lib/session'
import { CHAPTERS, vocabularyUpTo, wordVoice, WORDS } from '../content/index'
import type { Chapter, Round, Voice, Word } from '../content/types'
import { judge } from '../lib/answer'
import { play, preload } from '../lib/audio'
import { isSecure, markSeen, recall, wordsSecure } from '../lib/progress'
import { current, keepData, update, useProgress } from '../lib/store'
import { Frame, Main, NextLink, useDigits, useEnter } from './Frame'
import { Rich, Sound, Vi } from './Vi'

const other = (v: Voice): Voice => (v === 'm' ? 'f' : 'm')

export function LearnWords({ chapter, round }: { chapter: Chapter; round: Round }) {
  const p = useProgress()
  const [start] = useState(() => {
    const open = wordQueue(round.words, (vi) => ({ seen: !!current().words[vi]?.seen, secure: isSecure(current(), vi) }))
    // Everything secure already: this is a voluntary extra round.
    return open.length ? open : round.words.map((w): Card => ({ vi: w.vi, stage: 'write' }))
  })
  const [over, setOver] = useState(false)
  if (over)
    return (
      <Frame title={round.title} foot={<NextLink chapter={chapter} />}>
        <div className="result">
          <h1>{wordsSecure(p, round)} of {round.words.length} words are in</h1>
          <p>You recalled each of them twice without a hint. Tomorrow a short review shows which ones really stick.</p>
          <ul className="wordrow">
            {round.words.map((w) => (
              <li key={w.vi}><Vi tones>{w.vi}</Vi></li>
            ))}
          </ul>
        </div>
      </Frame>
    )
  return <WordCards title={round.title} start={start} onOver={() => setOver(true)} />
}

/** Runs a queue of word cards. Also used by the review. */
export function WordCards({ title, start, onOver }: { title: string; start: Card[]; onOver: () => void }) {
  const [queue, setQueue] = useState(start)
  const [turn, setTurn] = useState(0)
  const [total] = useState(start.length)
  const card = queue[0]

  useEffect(() => {
    queue.slice(0, 5).forEach((c) => {
      const w = WORDS.get(c.vi)!
      preload(w.vi, wordVoice(w))
      preload(w.vi, other(wordVoice(w)))
    })
  }, [queue])
  useEffect(keepData, [])

  const answer = (right: boolean) => {
    if (card.stage === 'meet') update((p) => markSeen(p, card.vi))
    if (card.stage === 'write') update((p) => recall(p, card.vi, right, new Date()))
    const next = afterAnswer(queue, right, isSecure(current(), card.vi))
    setQueue(next)
    setTurn(turn + 1)
    if (!next.length) onOver()
  }

  if (!card) return null
  const word = WORDS.get(card.vi)!
  const done = Math.max(0, 1 - queue.length / Math.max(total, queue.length))
  const props = { word, title, done, onAnswer: answer }
  if (card.stage === 'meet') return <Meet key={turn} {...props} />
  if (card.stage === 'know') return <Know key={turn} {...props} />
  return <Write key={turn} {...props} />
}

interface CardProps {
  word: Word
  title: string
  done: number
  onAnswer: (right: boolean) => void
}

function Meet({ word, title, done, onAnswer }: CardProps) {
  const voice = wordVoice(word)
  useEffect(() => void play(word.vi, voice), [word, voice])
  const next = () => onAnswer(true)
  useEnter(next)
  return (
    <Frame title={title} done={done} foot={<Main onClick={next}>Got it</Main>}>
      <p className="kicker">New word</p>
      <p className="big"><Vi tones>{word.vi}</Vi></p>
      <div className="sounds">
        <Sound big text={word.vi} voice="m" caption="Him" label="Play, male voice" />
        <Sound big text={word.vi} voice="f" caption="Her" label="Play, female voice" />
        <Sound big slow text={word.vi} voice={voice} caption="Slowly" />
      </div>
      <p className="meaning">{word.en}</p>
      {word.note && <p className="note"><Rich>{word.note}</Rich></p>}
    </Frame>
  )
}

function Know({ word, title, done, onAnswer }: CardProps) {
  const voice = other(wordVoice(word))
  const options = useMemo(() => meaningOptions(word, roundOf(word.vi).words), [word])
  const [given, setGiven] = useState<number | null>(null)
  const right = given !== null && options[given] === word.en
  useEffect(() => void play(word.vi, voice), [word, voice])
  const choose = (i: number) => given === null && setGiven(i)
  useDigits(options.length, choose, given === null)
  const next = given === null ? undefined : () => onAnswer(right)
  useEnter(next)
  useAuto(right, next)
  return (
    <Frame title={title} done={done} tone={given === null ? undefined : right ? 'right' : 'wrong'} foot={given === null ? undefined : <Verdict right={right} next={next!}>{!right && <>It means <strong>{word.en}</strong>.</>}</Verdict>}>
      <p className="kicker">What does it mean?</p>
      <p className="big"><Vi tones>{word.vi}</Vi></p>
      <div className="sounds"><Sound big text={word.vi} voice={voice} /></div>
      <div className="options">
        {options.map((o, i) => (
          <button key={o} type="button" className={`option ${given === null ? '' : o === word.en ? 'right' : i === given ? 'wrong' : 'off'}`} onClick={() => choose(i)} disabled={given !== null}>
            {o}
          </button>
        ))}
      </div>
    </Frame>
  )
}

/** Letters first, then the accent. Works without a Vietnamese keyboard and still trains the tone. */
function Write({ word, title, done, onAnswer }: CardProps) {
  const voice = wordVoice(word)
  const [text, setText] = useState('')
  const [phase, setPhase] = useState<'type' | 'accent' | 'done'>('type')
  const [result, setResult] = useState<{ right: boolean; given: string }>({ right: false, given: '' })
  const input = useRef<HTMLInputElement>(null)
  const options = useMemo(() => {
    const known = vocabularyUpTo(CHAPTERS[CHAPTERS.length - 1].rounds.at(-1)!).map((w) => w.vi)
    return spellingOptions(word.vi, known)
  }, [word])

  useEffect(() => input.current?.focus({ preventScroll: true }), [])

  const finish = (right: boolean, given: string) => {
    setResult({ right, given })
    setPhase('done')
    void play(word.vi, voice)
  }
  const check = () => {
    if (!text.trim()) return
    const v = judge(text, [word.vi])
    if (v === 'plain') setPhase('accent')
    else finish(v === 'right', text)
  }
  const choose = (i: number) => finish(options[i] === word.vi, options[i])
  useDigits(options.length, choose, phase === 'accent')
  const next = phase === 'done' ? () => onAnswer(result.right) : undefined
  useEnter(phase === 'type' ? check : next)
  useAuto(phase === 'done' && result.right, next)

  const foot =
    phase === 'done' ? (
      <Verdict right={result.right} next={next!}>
        {!result.right && result.given && <>You answered <Vi className="vi">{result.given}</Vi>.</>}
      </Verdict>
    ) : phase === 'type' ? (
      <div className="actions">
        <Main onClick={check} disabled={!text.trim()}>Check</Main>
        <button type="button" className="textlink" onClick={() => finish(false, '')}>I don't know</button>
      </div>
    ) : undefined

  return (
    <Frame title={title} done={done} tone={phase === 'done' ? (result.right ? 'right' : 'wrong') : undefined} foot={foot}>
      <p className="kicker">Say it in Vietnamese</p>
      <p className="meaning large">{word.en}</p>
      {phase === 'type' && (
        <>
          <input ref={input} className="field" value={text} onChange={(e) => setText(e.target.value)} lang="vi" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="go" aria-label="Your answer in Vietnamese" />
          <p className="hint">Plain letters are enough. You pick the accent afterwards.</p>
        </>
      )}
      {phase === 'accent' && (
        <>
          <p className="hint">Right letters. Which one is it?</p>
          <div className="options two">
            {options.map((o, i) => (
              <button key={o} type="button" className="option vi" onClick={() => choose(i)}>
                <Vi tones>{o}</Vi>
              </button>
            ))}
          </div>
        </>
      )}
      {phase === 'done' && (
        <>
          <p className="big"><Vi tones>{word.vi}</Vi></p>
          <div className="sounds">
            <Sound big text={word.vi} voice={voice} />
            <Sound big slow text={word.vi} voice={voice} />
          </div>
          {word.note && <p className="note"><Rich>{word.note}</Rich></p>}
        </>
      )}
    </Frame>
  )
}

/** Moves on by itself after a right answer. */
export function useAuto(on: boolean, next: (() => void) | undefined, ms = 1300) {
  const ref = useRef(next)
  ref.current = next
  useEffect(() => {
    if (!on) return
    const t = setTimeout(() => ref.current?.(), ms)
    return () => clearTimeout(t)
  }, [on, ms])
}

export const Verdict = ({ right, next, children, label = 'Continue' }: { right: boolean; next: () => void; children?: React.ReactNode; label?: string }) => (
  <div className="verdict">
    <div>
      <strong className="mark">{right ? 'Right' : 'Not quite'}</strong>
      {children && <div className="why">{children}</div>}
    </div>
    <Main onClick={next}>{label}</Main>
  </div>
)
