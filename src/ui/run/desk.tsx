// Every exercise with a writing line looks like this. The task grows from the top down, everything from the line on has its fixed place:
// the answer, one bar with helpers and the button, and below it what one writes with. After the check, the result stands there.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Item } from '../../content/types'
import { play } from '../../lib/audio'
import { tr } from '../../lib/lang'
import { place } from '../../lib/place'
import { rem, useCols, useFonts, widthOf } from '../fit'
import { LinkRow, Sign, Tools, type Tool } from '../kit'
import { useRecorder } from '../recorder'
import { Frame, type Done } from './frame'

/** So many lines are always there, so none has to appear while somebody writes. */
const LINES = 2
/** From so many rows on, the free box between the situation and the sentence goes. */
const LONG = 5

interface Props {
  close: string
  done: Done
  total: number
  /** Who is there, or what to do. */
  scene: ReactNode
  /** The sentence, the word or the sound it is about. */
  task?: ReactNode
  answer: ReactNode
  /** Left of the button. Nothing here jumps when it changes. */
  helpers?: ReactNode
  action: ReactNode
  /** Slips, accents to choose from, or the result. A keyboard lies over this part. */
  below?: ReactNode
  /** Written with a keyboard. lib/keyboard.ts makes room for it, and the result keeps the same places. */
  typed: boolean
}

export function Desk({ close, done, total, scene, task, answer, helpers, action, below, typed }: Props) {
  return (
    <Frame close={close} done={done} total={total}>
      <div className="desk" data-typed={typed || undefined}>
        <Task scene={scene}>{task}</Task>
        <div className="answer">{answer}</div>
        <div className="bar">
          <div className="helpers">{helpers}</div>
          <div className="action">{action}</div>
        </div>
        {below && <div className="below">{below}</div>}
      </div>
    </Frame>
  )
}

function Task({ scene, children }: { scene: ReactNode; children?: ReactNode }) {
  const top = useRef<HTMLDivElement>(null)
  const under = useRef<HTMLDivElement>(null)
  const [long, setLong] = useState(false)
  useLayoutEffect(() => {
    const measure = () => setLong(Math.round((top.current!.offsetHeight + (under.current?.offsetHeight ?? 0)) / (1.5 * rem())) >= LONG)
    const o = new ResizeObserver(measure)
    o.observe(top.current!)
    if (under.current) o.observe(under.current)
    measure()
    return () => o.disconnect()
  }, [])
  return (
    <div className="task">
      <div ref={top}>{scene}</div>
      {children && (
        <div ref={under} className={long ? '' : 'g1'}>
          {children}
        </div>
      )}
    </div>
  )
}

/** Lines that the answer gets from the start. A few sentences need three. */
export function useLines(el: React.RefObject<HTMLElement | null>, words: string[], slips: boolean): number {
  useFonts()
  const cols = useCols(el)
  // A slip has 11 px of paper on both sides and lies 7 px from the next one.
  const widths = words.map((w) => (slips ? widthOf(w, 'head') + 22 : widthOf(w, 'hand')))
  return Math.max(LINES, (place(widths, slips ? 7 : widthOf(' ', 'hand'), cols).at(-1)?.row ?? 0) + 1)
}

/** How many lines the answer has now. Each is two boxes high, with a free one between them. */
export const linesIn = (answer: HTMLElement) => Math.round(((answer.firstElementChild as HTMLElement).offsetHeight / (1.5 * rem()) + 1) / 3)

/** Listen, slowly, and say it yourself. `mine`: to hear what was recorded. */
export function useEcho(item: Pick<Item, 'vi' | 'voice'>): { sound: Tool[]; record: Tool[]; mine: ReactNode } {
  const r = useRecorder()
  const on = r.active === 0
  return {
    sound: [
      { icon: 'listen', label: tr('Listen'), onClick: () => void play(item.vi, item.voice) },
      { icon: 'slow', label: tr('Play slowly'), onClick: () => void play(item.vi, item.voice, true) },
    ],
    record: r.supported ? [{ icon: on ? 'stop' : 'record', label: tr(on ? 'Stop recording' : 'Record yourself'), onClick: () => void r.toggle(0) }] : [],
    mine: r.takes[0] && (
      <div className="g1">
        <LinkRow icon="listen" onClick={() => r.listen(0)}>
          {tr('Play mine')}
        </LinkRow>
      </div>
    ),
  }
}

/** The right answer in print. Handwriting is only what the learner wrote. */
export const Solution = ({ text, en, children }: { text: string; en?: string; children?: ReactNode }) => (
  <>
    <div className="said">
      <Sign ok />
      <p className="head ink" lang="vi">
        {text}
      </p>
      {children}
    </div>
    {en && <p className="small pencil">{en}</p>}
  </>
)

export const helpersOf = (...lists: Tool[][]) => {
  const list = lists.flat()
  return list.length ? <Tools list={list} /> : undefined
}
