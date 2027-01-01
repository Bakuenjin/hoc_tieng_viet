// What can be done with a text: listen, answer, read aloud, change it. Any order.
import { useEffect, useMemo, useRef, useState } from 'react'
import { display } from '../../content/index'
import type { Chapter, Line } from '../../content/types'
import { play, preload, stop } from '../../lib/audio'
import { tr } from '../../lib/lang'
import { finishPart } from '../../lib/progress'
import { swapSession } from '../../lib/session'
import { current, update } from '../../lib/store'
import { useCols } from '../fit'
import { Boxes, Button, Listen, Message, Note, Rich, Tap, TextLink, Title } from '../kit'
import { useRecorder } from '../recorder'
import { Exercises, Question } from './exercises'
import { Frame, useEnter } from './frame'

export const linesOf = (c: Chapter): Line[] => c.story.scenes.flatMap((s) => s.lines)

/** Plays line after line and says which one is on. */
export function usePlayAll(lines: Line[]) {
  const [at, setAt] = useState(-1)
  const run = useRef(0)
  const halt = () => {
    run.current++
    setAt(-1)
    stop()
  }
  const start = async (done?: () => void) => {
    const mine = ++run.current
    for (let i = 0; i < lines.length; i++) {
      if (run.current !== mine) return
      setAt(i)
      await play(lines[i].vi, lines[i].voice)
      await new Promise((r) => setTimeout(r, 350))
    }
    if (run.current !== mine) return
    setAt(-1)
    done?.()
  }
  useEffect(() => () => void run.current++, [])
  useEffect(() => lines.forEach((l) => preload(l.vi, l.voice)), [lines])
  return { at, start, halt }
}

export function StoryRun({ chapter, part }: { chapter: Chapter; part?: string }) {
  const close = `#/reading/${chapter.id}`
  const over = (name: 'listen' | 'questions' | 'aloud' | 'swap') => () => {
    // With the questions, the text is done. The path shows what comes next.
    const onward = name === 'questions' && !current().stories[chapter.id]?.questions
    update((p) => finishPart(p, chapter.id, name))
    location.hash = onward ? '#/' : close
  }
  if (part === 'questions') return <Questions chapter={chapter} close={close} onOver={over('questions')} />
  if (part === 'aloud') return <Aloud chapter={chapter} close={close} onOver={over('aloud')} />
  if (part === 'swap') return <Swap chapter={chapter} close={close} onOver={over('swap')} />
  return <ListenOnly chapter={chapter} close={close} onOver={over('listen')} />
}

function ListenOnly({ chapter, close, onOver }: { chapter: Chapter; close: string; onOver: () => void }) {
  const { story } = chapter
  const lines = useMemo(() => linesOf(chapter), [chapter])
  const player = usePlayAll(lines)
  const on = player.at >= 0
  useEnter(() => void player.start())
  return (
    <Frame
      close={close}
      done={on ? player.at : 0}
      total={lines.length}
      foot={
        <div className="pair">
          <Button icon={on ? 'stop' : 'listen'} w={7} onClick={() => (on ? player.halt() : void player.start())}>
            {tr(on ? 'Stop' : 'Listen')}
          </Button>
          <Button kind="second" w={5} onClick={onOver}>
            {tr('Show text')}
          </Button>
        </div>
      }
    >
      <p className="small pencil g1">{tr('Listen without the text')}</p>
      <Title sub={story.intro}>{story.title}</Title>
      <p className="ask g1">{on ? lines[player.at].who : '\u00a0'}</p>
    </Frame>
  )
}

function Questions({ chapter, close, onOver }: { chapter: Chapter; close: string; onOver: () => void }) {
  const all = chapter.story.questions
  const [queue, setQueue] = useState(all)
  const [turn, setTurn] = useState(0)
  const q = queue[0]
  return (
    <Question
      key={turn}
      close={close}
      done={all.length - queue.length}
      total={all.length}
      {...q}
      onDone={(right) => {
        const next = right ? queue.slice(1) : [...queue.slice(1), q]
        setTurn(turn + 1)
        scrollTo(0, 0)
        if (next.length) setQueue(next)
        else onOver()
      }}
    />
  )
}

/** Fills one box per second. */
function Seconds({ n }: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const cols = useCols(ref)
  const all = Math.min(7, cols - 6)
  return (
    <span ref={ref}>
      <Boxes n={all} done={Math.min(n, all)} label={tr('{0} seconds', n)} />
    </span>
  )
}

function Aloud({ chapter, close, onOver }: { chapter: Chapter; close: string; onOver: () => void }) {
  const lines = useMemo(() => linesOf(chapter).filter((l) => l.who === chapter.story.part), [chapter])
  const r = useRecorder()
  useEnter(onOver)
  return (
    <Frame close={close} foot={<Button icon="right" onClick={onOver}>{tr('Done')}</Button>}>
      <div className="g1">
        <Title sub={tr(r.supported ? 'Listen, say it, compare.' : 'Listen and read aloud. Recording needs a secure address (https).')}>{tr('You are {0}', display(chapter.story.part.toLowerCase()))}</Title>
      </div>
      {r.blocked && <Message>{tr('The microphone is blocked. Allow it in the browser to hear yourself, or just read aloud.')}</Message>}
      {lines.map((l, i) => (
        <div key={i} className="g1">
          <p className="line-text" lang="vi">
            {l.vi}
          </p>
          <p className="small pencil">{l.en}</p>
          <div className="taps">
            <Listen text={l.vi} voice={l.voice} />
            <Listen text={l.vi} voice={l.voice} slow />
            {r.supported && <Tap icon={r.active === i ? 'stop' : 'record'} label={tr(r.active === i ? 'Stop recording' : 'Record yourself')} onClick={() => void r.toggle(i)} />}
            {r.active === i ? <Seconds n={r.seconds} /> : r.takes[i] && <TextLink onClick={() => r.listen(i)}>{tr('Play mine')}</TextLink>}
          </div>
        </div>
      ))}
      {r.supported && <p className="small pencil g1">{tr('Your recordings stay on this device.')}</p>}
    </Frame>
  )
}

function Swap({ chapter, close, onOver }: { chapter: Chapter; close: string; onOver: () => void }) {
  const [on, setOn] = useState(false)
  const list = useMemo(() => swapSession(chapter), [chapter])
  useEnter(on ? undefined : () => setOn(true))
  if (on) return <Exercises list={list} close={close} repeat count={false} onOver={onOver} />
  return (
    <Frame close={close} foot={<Button onClick={() => setOn(true)}>{tr('Start')}</Button>}>
      <div className="g1">
        <Title sub={<Rich>{chapter.story.swap.task}</Rich>}>{tr('Change the story')}</Title>
      </div>
      <Note>{tr('You write {0} lines. The rest of the story stays.', list.length)}</Note>
    </Frame>
  )
}
