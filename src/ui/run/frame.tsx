import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { settle } from '../../lib/keyboard'
import { tr } from '../../lib/lang'
import { boxesFor } from '../../lib/place'
import { sound } from '../../lib/sounds'
import { useCols } from '../fit'
import { Boxes, Button, Rich, Sign, Tap } from '../kit'

/** How many are done, or how each of them went the first time. */
export type Done = number | boolean[]

/** How many boxes were full on the page before. Every exercise is a new page, so it cannot know by itself. */
const before = { run: '', filled: 0 }

/** Close, progress, content, and one button at the bottom. Every exercise looks like this. */
export function Frame({ close, done, total, children, foot }: { close: string; done?: Done; total?: number; children: ReactNode; foot?: ReactNode }) {
  const head = useRef<HTMLDivElement>(null)
  const cols = useCols(head)
  const n = Math.min(total ?? 0, 10, cols - 3)
  const count = Array.isArray(done) ? done.length : (done ?? 0)
  const boxes = Array.isArray(done) ? boxesFor(done, total ?? 0, n) : []
  const wrong = Array.isArray(done) ? done.filter((r) => !r).length : 0
  const filled = boxes.length ? boxes.filter(Boolean).length : Math.floor((count / (total ?? 1)) * n + 1e-9)
  const run = `${location.hash} ${total}`
  const [from] = useState(before.run === run ? before.filled : filled)
  useEffect(() => {
    if (total === undefined) return
    if (before.run === run && filled > before.filled) sound.colour()
    Object.assign(before, { run, filled })
  }, [run, filled, total])
  // The next exercise may have no writing line, and then the whole page is free again.
  useLayoutEffect(settle)
  // Whatever is tapped in an exercise, the cursor stays in the writing field.
  useEffect(() => {
    const page = head.current?.closest('.sheet')
    if (!page) return
    const field = () => page.querySelector<HTMLElement>('textarea, .writeline')
    // The button must not even take the focus, or the keyboard of a phone would jump.
    const down = (e: Event) => {
      if (field() && document.activeElement === field() && (e.target as Element).closest('button')) e.preventDefault()
    }
    const click = () => {
      if (document.activeElement !== field() && getSelection()?.isCollapsed !== false) field()?.focus({ preventScroll: true })
    }
    page.addEventListener('mousedown', down)
    page.addEventListener('click', click)
    return () => {
      page.removeEventListener('mousedown', down)
      page.removeEventListener('click', click)
    }
  }, [])
  return (
    <>
      <div ref={head} className="runhead">
        <Tap icon="close" label={tr('Close. Your progress is saved.')} href={close} />
        {total !== undefined && done !== undefined && <Boxes n={n} done={filled} from={from} wrong={boxes.map((b) => b === 'wrong')} label={tr(wrong ? '{0} of {1}, {2} wrong' : '{0} of {1}', count, total, wrong)} />}
      </div>
      {children}
      {foot && <div className="foot">{foot}</div>}
    </>
  )
}

/** Runs on Enter anywhere on the page, unless a control already uses the key. */
export function useEnter(action: (() => void) | undefined) {
  const ref = useRef(action)
  ref.current = action
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      // One press does one thing: whoever checked with it does not also go on.
      if (e.key !== 'Enter' || e.repeat || e.defaultPrevented || !ref.current) return
      if (e.target instanceof HTMLElement && e.target.closest('a, button:not([data-main])')) return
      e.preventDefault()
      ref.current()
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [])
}

/** Number keys pick an option. */
export function useDigits(count: number, choose: (i: number) => void, on: boolean) {
  const ref = useRef(choose)
  ref.current = choose
  useEffect(() => {
    if (!on) return
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.metaKey || e.ctrlKey || e.altKey) return
      const i = Number(e.key) - 1
      if (i >= 0 && i < count) ref.current(i)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [count, on])
}

/** Shown once the answer is there. Nothing moves on by itself: a right answer may have been a guess. */
export function Next({ onClick }: { onClick: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  // Enter should continue, not press the answer again that was just tapped.
  useEffect(() => box.current?.querySelector('button')?.focus({ preventScroll: true }), [])
  return (
    <div ref={box}>
      <Button onClick={onClick}>{tr('Continue')}</Button>
    </div>
  )
}

/** Why it is so, after right and wrong answers alike. */
export const Reason = ({ children, ok = false }: { children: string; ok?: boolean }) => (
  <p className={`text said ${ok ? '' : 'red'}`}>
    <Sign ok={ok} fresh />
    <Rich>{children}</Rich>
  </p>
)
