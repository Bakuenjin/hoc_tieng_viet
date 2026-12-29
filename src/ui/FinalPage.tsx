import { useState } from 'react'
import { CHAPTERS } from '../content/index'
import type { Chapter } from '../content/types'
import { chapterGate, finishFinal, patternsPassed, RULES } from '../lib/progress'
import { finalSession, type Exercise } from '../lib/session'
import { current, update, useProgress } from '../lib/store'
import { ExerciseRun } from './ExerciseView'
import { Frame, Main, useEnter } from './Frame'
import { Icon } from './icons'
import { Sound, Vi } from './Vi'

export function FinalPage({ chapter }: { chapter: Chapter }) {
  const [phase, setPhase] = useState<'intro' | 'run' | 'result'>('intro')
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [answers, setAnswers] = useState<boolean[]>([])
  const start = () => {
    setExercises(finalSession(chapter, current().finals[chapter.id]?.seen ?? [], RULES.finalSize))
    setPhase('run')
  }
  if (phase === 'intro') return <Intro chapter={chapter} onStart={start} />
  if (phase === 'run')
    return (
      <ExerciseRun
        title="Final check"
        exercises={exercises}
        repeat={false}
        onOver={(a) => {
          setAnswers(a)
          update((p) => finishFinal(p, chapter, a.filter(Boolean).length, exercises.flatMap((e) => (e.type === 'build' ? [e.item.vi] : [])), new Date()))
          setPhase('result')
        }}
      />
    )
  return <Result chapter={chapter} exercises={exercises} answers={answers} onAgain={start} />
}

function Intro({ chapter, onStart }: { chapter: Chapter; onStart: () => void }) {
  const p = useProgress()
  useEnter(onStart)
  return (
    <Frame title="Final check" foot={<Main onClick={onStart}>Start</Main>}>
      <div className="result">
        <h1>Seven sentences you have not seen</h1>
        <p>They use only words and grammar from this chapter. {RULES.finalPass} of {RULES.finalSize} is a pass, and you can repeat it as often as you like.</p>
        {!patternsPassed(p, chapter) && <p>You have not finished the chapter yet. If you pass anyway, it counts as done and its words go into your review.</p>}
      </div>
    </Frame>
  )
}

function Result({ chapter, exercises, answers, onAgain }: { chapter: Chapter; exercises: Exercise[]; answers: boolean[]; onAgain: () => void }) {
  const p = useProgress()
  const right = answers.filter(Boolean).length
  const passed = right >= RULES.finalPass
  const index = CHAPTERS.indexOf(chapter)
  const next = CHAPTERS[index + 1]
  const gate = next && chapterGate(p, index + 1)
  const home = () => {
    location.hash = '#/'
  }
  useEnter(passed ? home : onAgain)
  return (
    <Frame title="Final check" foot={passed ? <Main onClick={home}>Back to the overview</Main> : <div className="actions"><Main onClick={onAgain}>Try again</Main><a className="textlink" href="#/">Overview</a></div>}>
      <div className="result wide">
        <h1>{right} of {answers.length}{passed ? ': you can do this' : ''}</h1>
        {passed ? (
          next && <p>{gate!.open ? `Chapter ${index + 2}, "${next.title}", is open.` : `${gate!.reason}. Come back tomorrow for a short review.`}</p>
        ) : (
          <p>{RULES.finalPass} are enough. Look at the ones you missed, then try again with other sentences.</p>
        )}
        <ul className="checklist">
          {exercises.map((e, i) => e.type === 'build' && (
            <li key={i} className={answers[i] ? 'ok' : 'no'}>
              <span className="mark"><Icon name={answers[i] ? 'check' : 'close'} size={18} /></span>
              <div>
                <p className="sentence small"><Vi>{e.item.vi}</Vi></p>
                <p className="english">{e.item.ask}: {e.item.en}</p>
              </div>
              <Sound text={e.item.vi} voice={e.item.voice} />
            </li>
          ))}
        </ul>
        {passed && (
          <label className="task">
            <input type="checkbox" checked={!!p.tasks[chapter.id]} onChange={(e) => update((q) => ({ ...q, tasks: { ...q.tasks, [chapter.id]: e.target.checked } }))} />
            <span><strong>Now for real</strong>{chapter.task}</span>
          </label>
        )}
      </div>
    </Frame>
  )
}
