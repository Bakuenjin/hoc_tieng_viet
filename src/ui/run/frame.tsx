import { useEffect, useRef, type ReactNode } from 'react'
import { boxesFor } from '../../lib/place'
import { useCols } from '../fit'
import { Boxes, Button, Rich, Sign, Tap } from '../kit'

/** How many are done, or how each of them went the first time. */
export type Done = number | boolean[]

/** Close, progress, content, and one button at the bottom. Every exercise looks like this. */
export function Frame({ close, done, total, children, foot }: { close: string; done?: Done; total?: number; children: ReactNode; foot?: ReactNode }) {
  const head = useRef<HTMLDivElement>(null)
  const cols = useCols(head)
  const n = Math.min(total ?? 0, 10, cols - 3)
  const count = Array.isArray(done) ? done.length : (done ?? 0)
  const boxes = Array.isArray(done) ? boxesFor(done, total ?? 0, n) : []
  const wrong = Array.isArray(done) ? done.filter((r) => !r).length : 0
  return (
    <>
      <div ref={head} className="runhead">
        <Tap icon="close" label="Close. Your progress is saved." href={close} />
        {total !== undefined && done !== undefined && <Boxes n={n} done={boxes.length ? boxes.filter(Boolean).length : Math.floor((count / total) * n + 1e-9)} wrong={boxes.map((b) => b === 'wrong')} label={`${count} of ${total}${wrong ? `, ${wrong} wrong` : ''}`} />}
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
      if (e.key !== 'Enter' || e.repeat || !ref.current) return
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
      <Button onClick={onClick}>Continue</Button>
    </div>
  )
}

/** Why it is so, after right and wrong answers alike. */
export const Reason = ({ children, ok = false }: { children: string; ok?: boolean }) => (
  <p className={`text said ${ok ? '' : 'red'}`}>
    <Sign ok={ok} />
    <Rich>{children}</Rich>
  </p>
)
