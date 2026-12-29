import { useEffect, useRef, useState } from 'react'
import { play, preload } from '../../lib/audio'
import type { ToneQuestion } from '../../lib/session'
import { TONE_WORD } from '../../lib/spots'
import { update } from '../../lib/store'
import { studyTone } from '../../lib/study'
import { toneOf } from '../../lib/vi'
import { Button, IconButton, Sign, Staff } from '../kit'
import { Frame, useDigits, useEnter, useOnward } from './frame'

export function ToneQuiz({ list, close, onOver }: { list: ToneQuestion[]; close: string; onOver: (right: number) => void }) {
  const [i, setI] = useState(0)
  const [right, setRight] = useState(0)
  useEffect(() => list.slice(i, i + 3).forEach((q) => q.set.forEach((w) => preload(w.vi, q.voice))), [list, i])
  const q = list[i]
  if (!q) return null
  return (
    <Listening
      key={i}
      q={q}
      close={close}
      done={i}
      total={list.length}
      onDone={(given) => {
        update((p) => studyTone(p, q, given, new Date()))
        const now = right + (given === q.answer.vi ? 1 : 0)
        setRight(now)
        setI(i + 1)
        scrollTo(0, 0)
        if (i + 1 === list.length) onOver(now)
      }}
    />
  )
}

function Listening({ q, close, done, total, onDone }: { q: ToneQuestion; close: string; done: number; total: number; onDone: (given: string) => void }) {
  const [given, setGiven] = useState<string | null>(null)
  const sound = useRef<Promise<void> | null>(null)
  const right = given === q.answer.vi
  useEffect(() => void play(q.answer.vi, q.voice), [q])
  const choose = (vi: string) => {
    // Afterwards, the boxes play their own word, so they can be compared.
    if (given !== null) return void play(vi, q.voice)
    setGiven(vi)
    sound.current = play(q.answer.vi, q.voice)
  }
  useDigits(q.set.length, (i) => choose(q.set[i].vi), given === null)
  const next = () => onDone(given!)
  useEnter(given === null ? undefined : next)
  useOnward(right, sound, next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Button onClick={next}>Continue</Button>}>
      <p className="small pencil g1">Listen</p>
      <h1 className="ask">Which word is it?</h1>
      <div className="buttons g1">
        <IconButton icon="listen" label="Play again" caption="Again" onClick={() => void play(q.answer.vi, q.voice)} />
        <IconButton icon="slow" label="Play slowly" caption="Slowly" onClick={() => void play(q.answer.vi, q.voice, true)} />
      </div>
      <div className="toneboxes g1">
        {q.set.map((w) => (
          <button key={w.vi} type="button" className={`tonebox labelled ${given === null ? '' : w === q.answer ? 'ok' : w.vi === given ? 'no' : 'off'}`} onClick={() => choose(w.vi)} aria-label={given === null ? w.vi : `Play ${w.vi}`}>
            <span className="hand" lang="vi">
              <span>{w.vi}</span>
            </span>
            <span className="staffs">
              <Staff tone={toneOf(w.vi)} />
            </span>
            <span className="small pencil">{w.en.split(',')[0]}</span>
          </button>
        ))}
      </div>
      {given !== null && !right && (
        <p className="text red said g1">
          <Sign ok={false} />
          That was{' '}
          <span lang="vi" className="strong">
            {TONE_WORD[toneOf(q.answer.vi)]}
          </span>
          , not{' '}
          <span lang="vi" className="strong">
            {TONE_WORD[toneOf(given)]}
          </span>
          . Tap the boxes to compare.
        </p>
      )}
    </Frame>
  )
}
