import { useEffect, useRef, type ReactNode } from 'react'
import type { Chapter } from '../content/types'
import { nextStep } from '../lib/progress'
import { useProgress } from '../lib/store'
import { Icon } from './icons'

/** Full-screen lesson: close button, progress, content, one action at the bottom. */
export function Frame({ title, done, children, foot, tone }: { title: string; done?: number; children: ReactNode; foot?: ReactNode; tone?: 'right' | 'wrong' }) {
  return (
    <div className="lesson">
      <header className="bar">
        <a href="#/" className="iconbutton" aria-label="Close" title="Close. Your progress is saved.">
          <Icon name="close" />
        </a>
        {done === undefined ? <h1 className="bartitle">{title}</h1> : <div className="progress" role="progressbar" aria-label={title} aria-valuenow={Math.round(done * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ transform: `scaleX(${done})` }} /></div>}
      </header>
      <div className="stage">{children}</div>
      {foot && <footer className={`foot ${tone ?? ''}`} aria-live="polite">{foot}</footer>}
    </div>
  )
}

/** Runs on Enter anywhere on the page, unless a control already uses the key. */
export function useEnter(action: (() => void) | undefined) {
  const ref = useRef(action)
  ref.current = action
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat || !ref.current) return
      if (e.target instanceof HTMLElement && e.target.closest('a, button:not([data-main]), textarea')) return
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

export const Main = ({ onClick, children, disabled }: { onClick: () => void; children: ReactNode; disabled?: boolean }) => (
  <button type="button" data-main className="button main" onClick={onClick} disabled={disabled}>
    {children}
  </button>
)

/** Leads straight to the next open step, so nobody has to look for it. */
export function NextLink({ chapter }: { chapter: Chapter }) {
  const p = useProgress()
  const next = nextStep(p, chapter)
  const go = () => {
    location.hash = next ? next.path : '#/'
  }
  useEnter(go)
  return (
    <div className="actions">
      <Main onClick={go}>{next ? `Next: ${next.title}` : 'Back to the overview'}</Main>
      {next && <a className="textlink" href="#/">Overview</a>}
    </div>
  )
}
