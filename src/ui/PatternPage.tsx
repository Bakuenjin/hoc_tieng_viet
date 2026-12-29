import { useState } from 'react'
import type { Chapter, Note, Round } from '../content/types'
import { finishPattern, RULES } from '../lib/progress'
import { patternSession, type Exercise } from '../lib/session'
import { current, update, useProgress } from '../lib/store'
import { ExerciseRun } from './ExerciseView'
import { Frame, Main, NextLink, useEnter } from './Frame'
import { Rich, Sound, Vi } from './Vi'

export const NoteBox = ({ note }: { note: Note }) => (
  <section className="notebox">
    <h2>{note.title}</h2>
    {note.body.map((b) => <p key={b}><Rich>{b}</Rich></p>)}
  </section>
)

export function PatternPage({ chapter, round }: { chapter: Chapter; round: Round }) {
  const [phase, setPhase] = useState<'read' | 'practice' | 'result'>('read')
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [score, setScore] = useState({ right: 0, total: 0 })
  const { pattern } = round

  const start = () => {
    setExercises(patternSession(round, current().patterns[round.id]?.seen ?? []))
    setPhase('practice')
  }
  const over = (first: boolean[]) => {
    const right = first.filter(Boolean).length
    setScore({ right, total: first.length })
    update((p) => finishPattern(p, round.id, right, first.length, exercises.flatMap((e) => (e.type === 'family' ? [] : [e.item.vi]))))
    setPhase('result')
  }

  if (phase === 'practice') return <ExerciseRun title={pattern.title} exercises={exercises} repeat onOver={over} />
  if (phase === 'result') return <PatternResult chapter={chapter} title={pattern.title} {...score} onAgain={start} />
  return <PatternRead round={round} onStart={start} />
}

function PatternRead({ round, onStart }: { round: Round; onStart: () => void }) {
  const { pattern, note } = round
  useEnter(onStart)
  return (
    <Frame title="Grammar" foot={<Main onClick={onStart}>Practise with new sentences</Main>}>
      <div className="reading">
        {note && <NoteBox note={note} />}
        <h1>{pattern.title}</h1>
        <ul className="rules">{pattern.rules.map((r) => <li key={r}><Rich>{r}</Rich></li>)}</ul>
        {pattern.notes.map((n) => <p key={n}><Rich>{n}</Rich></p>)}
        <ul className="examples">
          {pattern.examples.map((e) => (
            <li key={e.vi}>
              <Sound text={e.vi} voice={e.voice} />
              <div>
                <small>{e.to}</small>
                <p className="sentence small"><Vi tones>{e.vi}</Vi></p>
                <p className="english">{e.en}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  )
}

function PatternResult({ chapter, title, right, total, onAgain }: { chapter: Chapter; title: string; right: number; total: number; onAgain: () => void }) {
  const p = useProgress()
  const passed = right / total >= RULES.patternPass - 1e-9
  const already = chapter.rounds.some((r) => r.pattern.title === title && p.patterns[r.id]?.passed)
  useEnter(passed ? undefined : onAgain)
  return (
    <Frame title={title} foot={passed ? <NextLink chapter={chapter} /> : <div className="actions"><Main onClick={onAgain}>Try new sentences</Main><a className="textlink" href="#/">Overview</a></div>}>
      <div className="result">
        <h1>{right} of {total} right the first time</h1>
        <p>{passed ? `"${title}" works in sentences you had not seen before.` : already ? 'You passed this before, so nothing closes. Another round will freshen it up.' : `${Math.ceil(total * RULES.patternPass)} are enough to go on. The next round brings other sentences.`}</p>
      </div>
    </Frame>
  )
}
