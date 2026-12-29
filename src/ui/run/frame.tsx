import { useEffect, useRef, type ReactNode } from 'react'
import { useCols } from '../fit'
import { Boxes, Tap } from '../kit'

/** Close, progress, content, and one button at the bottom. Every exercise looks like this. */
export function Frame({ close, done, total, children, foot }: { close: string; done?: number; total?: number; children: ReactNode; foot?: ReactNode }) {
  const head = useRef<HTMLDivElement>(null)
  const cols = useCols(head)
  const n = Math.min(total ?? 0, 10, cols - 3)
  return (
    <>
      <div ref={head} className="runhead">
        <Tap icon="close" label="Close. Your progress is saved." href={close} />
        {total !== undefined && done !== undefined && <Boxes n={n} done={Math.floor((done / total) * n + 1e-9)} label={`${done} of ${total}`} />}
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
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return
      const i = Number(e.key) - 1
      if (i >= 0 && i < count) ref.current(i)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [count, on])
}

const PAUSE = 1300

/** Words and tones only, after a right answer: on once the sound is over, but never too fast to read. */
export function useOnward(right: boolean, sound: React.RefObject<Promise<void> | null>, next: () => void) {
  const ref = useRef(next)
  ref.current = next
  useEffect(() => {
    if (!right) return
    let here = true
    void Promise.all([sound.current, new Promise((r) => setTimeout(r, PAUSE))]).then(() => here && ref.current())
    return () => {
      here = false
    }
  }, [right, sound])
}
