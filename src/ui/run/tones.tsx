import { useEffect, useState } from 'react'
import { play, preload } from '../../lib/audio'
import { tr } from '../../lib/lang'
import type { ToneQuestion } from '../../lib/session'
import { TONE_WORD } from '../../lib/spots'
import { sound } from '../../lib/sounds'
import { update } from '../../lib/store'
import { studyTone } from '../../lib/study'
import { toneOf } from '../../lib/vi'
import { IconButton, Staff } from '../kit'
import { Frame, Next, Reason, useDigits, useEnter, type Done } from './frame'

export function ToneQuiz({ list, close, onOver }: { list: ToneQuestion[]; close: string; onOver: (right: number) => void }) {
  const [i, setI] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  useEffect(() => list.slice(i, i + 3).forEach((q) => q.set.forEach((w) => preload(w.vi, q.voice))), [list, i])
  const q = list[i]
  if (!q) return null
  return (
    <Listening
      key={i}
      q={q}
      close={close}
      done={results}
      total={list.length}
      onDone={(given) => {
        update((p) => studyTone(p, q, given, new Date()))
        const now = [...results, given === q.answer.vi]
        setResults(now)
        setI(i + 1)
        scrollTo(0, 0)
        if (i + 1 === list.length) onOver(now.filter(Boolean).length)
      }}
    />
  )
}

function Listening({ q, close, done, total, onDone }: { q: ToneQuestion; close: string; done: Done; total: number; onDone: (given: string) => void }) {
  const [given, setGiven] = useState<string | null>(null)
  const right = given === q.answer.vi
  useEffect(() => void play(q.answer.vi, q.voice), [q])
  const choose = (vi: string) => {
    // Afterwards, the boxes play their own word, so they can be compared.
    if (given !== null) return void play(vi, q.voice)
    setGiven(vi)
    if (vi === q.answer.vi) sound.right()
    else sound.wrong()
    void play(q.answer.vi, q.voice)
  }
  useDigits(q.set.length, (i) => choose(q.set[i].vi), given === null)
  const next = () => onDone(given!)
  useEnter(given === null ? undefined : next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Next onClick={next} />}>
      <h1 className="ask g1">{tr('Which word do you hear?')}</h1>
      <div className="buttons g1">
        <IconButton icon="listen" label={tr('Play again')} caption={tr('Again')} onClick={() => void play(q.answer.vi, q.voice)} />
        <IconButton icon="slow" label={tr('Play slowly')} caption={tr('Slowly')} onClick={() => void play(q.answer.vi, q.voice, true)} />
      </div>
      <div className="toneboxes g1">
        {q.set.map((w) => (
          <button key={w.vi} type="button" className={`tonebox labelled ${given === null ? '' : w === q.answer ? 'ok' : w.vi === given ? 'no' : 'off'}`} onClick={() => choose(w.vi)} aria-label={given === null ? w.vi : tr('Play {0}', w.vi)}>
            <span className="hand" lang="vi">
              <span>{w.vi}</span>
            </span>
            <span className="staffs">
              <Staff tone={toneOf(w.vi)} word={given === null ? undefined : w.vi} />
            </span>
            <span className="small pencil">{w.en.split(',')[0]}</span>
          </button>
        ))}
      </div>
      {given !== null && (
        <div className="g1">
          <Reason ok={right}>{tr(right ? 'That was **{0}**. Tap the boxes to compare.' : 'That was **{0}**, not **{1}**. Tap the boxes to compare.', TONE_WORD[toneOf(q.answer.vi)], TONE_WORD[toneOf(given)])}</Reason>
        </div>
      )}
    </Frame>
  )
}
