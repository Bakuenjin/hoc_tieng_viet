// The conversation of a chapter. The other side is played, the learner says the rest.
import { useMemo, useState } from 'react'
import { display } from '../../content/index'
import type { Chapter, Line } from '../../content/types'
import { finishPart } from '../../lib/progress'
import { tr } from '../../lib/lang'
import { talkSession } from '../../lib/session'
import { update } from '../../lib/store'
import { Button, Listen, Rich, Title } from '../kit'
import { ExerciseView } from './exercises'
import { Frame, useEnter } from './frame'
import { usePlayAll } from './story'

/** Everything that is said, in order. */
export const saidIn = (c: Chapter): Line[] => {
  const { turns, end } = c.talk!
  return [...turns.flatMap((x) => [...(x.they ? [x.they] : []), { who: 'You', vi: x.you.vi, en: x.you.en, voice: x.you.voice }]), ...(end ? [end] : [])]
}

export function TalkRun({ chapter }: { chapter: Chapter }) {
  const talk = chapter.talk!
  const list = useMemo(() => talkSession(chapter), [chapter])
  const [on, setOn] = useState(false)
  const [results, setResults] = useState<boolean[]>([])
  const at = results.length
  useEnter(on ? undefined : () => setOn(true))
  if (!on)
    return (
      <Frame close="#/" foot={<Button onClick={() => setOn(true)}>{tr('Start')}</Button>}>
        <p className="small pencil g1">{tr('Now you talk')}</p>
        <Title sub={<Rich>{talk.intro}</Rich>}>{talk.title}</Title>
        <p className="text g1">{tr('They talk, you answer. {0} lines are yours.', list.length)}</p>
      </Frame>
    )
  if (at < list.length)
    return (
      <ExerciseView
        key={at}
        exercise={list[at]}
        they={talk.turns[at].they}
        close="#/"
        done={results}
        total={list.length}
        onDone={(a) => {
          setResults([...results, a.right])
          scrollTo(0, 0)
        }}
      />
    )
  return <Whole chapter={chapter} right={results.filter(Boolean).length} of={list.length} />
}

/** At the end, the whole conversation can be heard in one go. */
function Whole({ chapter, right, of }: { chapter: Chapter; right: number; of: number }) {
  const lines = useMemo(() => saidIn(chapter), [chapter])
  const player = usePlayAll(lines)
  const on = player.at >= 0
  const over = () => {
    update((p) => finishPart(p, chapter.id, 'talk'))
    location.hash = '#/'
  }
  useEnter(over)
  return (
    <Frame
      close="#/"
      foot={
        <div className="pair">
          <Button w={7} icon="right" onClick={over}>
            {tr('Done')}
          </Button>
          <Button kind="second" w={5} icon={on ? 'stop' : 'listen'} onClick={() => (on ? player.halt() : void player.start())}>
            {tr(on ? 'Stop' : 'Listen')}
          </Button>
        </div>
      }
    >
      <p className="small pencil g1">{chapter.talk!.title}</p>
      <h1 className="ask">
        {right === of ? tr('You said everything right.') : tr('{0} of {1} lines right', right, of)}
      </h1>
      {lines.map((l, i) => (
        <div key={i} className={`line ${i === player.at ? 'playing' : ''}`}>
          <Listen text={l.vi} voice={l.voice} margin />
          <p className="small pencil">{l.who === 'You' ? tr('You') : display(l.who)}</p>
          <p className="speech" lang="vi">
            {l.vi}
          </p>
          <p className="small pencil">{l.en}</p>
        </div>
      ))}
    </Frame>
  )
}
