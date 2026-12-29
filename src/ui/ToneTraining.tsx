import { useEffect, useMemo, useState } from 'react'
import type { Chapter, Voice, Word } from '../content/types'
import { play, preload } from '../lib/audio'
import { hearTone } from '../lib/progress'
import { pick, shuffle } from '../lib/random'
import { update } from '../lib/store'
import { toneOf } from '../lib/vi'
import { Frame, Main, NextLink, useDigits, useEnter } from './Frame'
import { Sound, TONE_NAMES, Vi } from './Vi'

interface Question {
  set: Word[]
  answer: Word
  voice: Voice
}

function questions(chapter: Chapter): Question[] {
  const all = chapter.tonePairs.flatMap((set) => set.map((answer) => ({ set, answer })))
  // Every set at least once, twelve in total.
  const once = chapter.tonePairs.map((set) => ({ set, answer: pick(set, 1)[0] }))
  const rest = pick(all.filter((q) => !once.some((o) => o.answer === q.answer)), 12 - once.length)
  return shuffle([...once, ...rest]).map((q, i) => ({ ...q, voice: i % 2 ? 'f' : 'm' }))
}

export function ToneTraining({ chapter }: { chapter: Chapter }) {
  const [round, setRound] = useState(0)
  const list = useMemo(() => questions(chapter), [chapter, round])
  const [i, setI] = useState(0)
  const [right, setRight] = useState(0)
  useEffect(() => list.slice(i, i + 3).forEach((q) => preload(q.answer.vi, q.voice)), [list, i])

  if (i >= list.length)
    return (
      <Frame title="Tones" foot={<NextLink chapter={chapter} />}>
        <div className="result">
          <h1>{right} of {list.length} heard correctly</h1>
          <p>There is no pass mark here. Ears need time, so come back to this whenever you like.</p>
          <button type="button" className="textlink" onClick={() => (setRound(round + 1), setI(0), setRight(0))}>Listen to another {list.length}</button>
        </div>
      </Frame>
    )
  const q = list[i]
  return (
    <Listen
      key={`${round}-${i}`}
      q={q}
      done={i / list.length}
      onDone={(ok) => {
        update((p) => hearTone(p, toneOf(q.answer.vi), ok))
        if (ok) setRight(right + 1)
        if (i + 1 === list.length) update((p) => ({ ...p, tonesDone: { ...p.tonesDone, [chapter.id]: true } }))
        setI(i + 1)
      }}
    />
  )
}

function Listen({ q, done, onDone }: { q: Question; done: number; onDone: (right: boolean) => void }) {
  const [given, setGiven] = useState<Word | null>(null)
  useEffect(() => void play(q.answer.vi, q.voice), [q])
  const right = given === q.answer
  const choose = (k: number) => {
    if (given) return
    setGiven(q.set[k])
    if (q.set[k] !== q.answer) void play(q.answer.vi, q.voice, true)
  }
  useDigits(q.set.length, choose, !given)
  useEnter(given ? () => onDone(right) : undefined)
  return (
    <Frame
      title="Tones"
      done={done}
      tone={given ? (right ? 'right' : 'wrong') : undefined}
      foot={
        given && (
          <div className="verdict">
            <div>
              <strong className="mark">{right ? 'Right' : 'Not quite'}</strong>
              <div className="why">It was <b lang="vi" className="vi">{q.answer.vi}</b>, tone {TONE_NAMES[toneOf(q.answer.vi)]}.{!right && ' Tap the words to compare them.'}</div>
            </div>
            <Main onClick={() => onDone(right)}>Continue</Main>
          </div>
        )
      }
    >
      <p className="kicker">Which word do you hear?</p>
      <div className="sounds">
        <Sound big text={q.answer.vi} voice={q.voice} />
        <Sound big slow text={q.answer.vi} voice={q.voice} />
      </div>
      <div className="options two">
        {q.set.map((w, k) => (
          <button key={w.vi} type="button" className={`option vi stacked ${!given ? '' : w === q.answer ? 'right' : w === given ? 'wrong' : ''}`} onClick={() => (given ? void play(w.vi, q.voice) : choose(k))}>
            <Vi tones>{w.vi}</Vi>
            <small>{w.en}</small>
          </button>
        ))}
      </div>
    </Frame>
  )
}
