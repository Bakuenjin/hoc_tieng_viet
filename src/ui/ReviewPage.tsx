import { useMemo, useState } from 'react'
import { CHAPTERS } from '../content/index'
import { dueWords, isHeld, weakestWords } from '../lib/progress'
import { reviewSentences, type Card } from '../lib/session'
import { current, useProgress } from '../lib/store'
import { ExerciseRun } from './ExerciseView'
import { Frame, Main, useEnter } from './Frame'
import { WordCards } from './WordSession'

const MOST = 25

export function ReviewPage() {
  const [part, setPart] = useState(0)
  return <Review key={part} onMore={() => setPart(part + 1)} />
}

function Review({ onMore }: { onMore: () => void }) {
  const [start] = useState(() => {
    const due = dueWords(current(), new Date())
    const words = due.length ? due.slice(0, MOST) : weakestWords(current(), 10)
    return words.map((vi): Card => ({ vi, stage: 'write' }))
  })
  const sentences = useMemo(() => reviewSentences(CHAPTERS.flatMap((c) => c.rounds).filter((r) => current().patterns[r.id]?.passed), 3), [])
  const [phase, setPhase] = useState<'words' | 'sentences' | 'end'>(start.length ? 'words' : 'end')
  if (phase === 'words') return <WordCards title="Review" start={start} onOver={() => setPhase(sentences.length ? 'sentences' : 'end')} />
  if (phase === 'sentences') return <ExerciseRun title="Review" exercises={sentences} repeat onOver={() => setPhase('end')} />
  return <End words={start.map((c) => c.vi)} onMore={onMore} />
}

function End({ words, onMore }: { words: string[]; onMore: () => void }) {
  const p = useProgress()
  const left = dueWords(p, new Date()).length
  const home = () => {
    location.hash = '#/'
  }
  useEnter(left ? onMore : home)
  const held = words.filter((w) => isHeld(p, w)).length
  return (
    <Frame title="Review" foot={left ? <div className="actions"><Main onClick={onMore}>Review the other {left}</Main><a className="textlink" href="#/">Overview</a></div> : <Main onClick={home}>Back to the overview</Main>}>
      <div className="result">
        <h1>{words.length ? 'Reviewed' : 'Nothing to review yet'}</h1>
        <p>{words.length ? `${held} of these ${words.length} words have now lasted at least a day.` : 'Learn your first words, then they show up here the next day.'}</p>
      </div>
    </Frame>
  )
}
