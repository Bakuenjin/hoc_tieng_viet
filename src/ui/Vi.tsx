import { Fragment, type ReactNode } from 'react'
import type { Voice } from '../content/types'
import { play } from '../lib/audio'
import { toneOf, type Tone } from '../lib/vi'
import { Icon } from './icons'

/** Pitch over time, as spoken in Hanoi. Drawn above every syllable. */
const CURVES: Record<Tone, string> = {
  ngang: 'M2 5H26',
  huyen: 'M2 7C10 8 18 10 26 13',
  sac: 'M2 10C10 10 18 7 26 2',
  hoi: 'M2 6C7 14 13 15 17 13.5S23 11 26 10',
  nga: 'M2 9C6 8.5 9 9.5 11 11M17 8C20 6 23 4 26 1.5',
  nang: 'M3 5C8 6 12 9 13 14M8 14.5H18',
}

export const TONE_NAMES: Record<Tone, string> = { ngang: 'ngang', huyen: 'huyền', sac: 'sắc', hoi: 'hỏi', nga: 'ngã', nang: 'nặng' }

export const ToneCurve = ({ tone, className = '' }: { tone: Tone; className?: string }) => (
  <svg className={`curve ${className}`} viewBox="0 0 28 16" aria-hidden="true">
    <path d={CURVES[tone]} />
  </svg>
)

/** Vietnamese text. With `tones`, each syllable carries its pitch curve. */
export function Vi({ children, tones, className = '' }: { children: string; tones?: boolean; className?: string }) {
  if (!tones)
    return (
      <span lang="vi" className={className}>
        {children}
      </span>
    )
  return (
    <span lang="vi" className={`toned ${className}`} aria-label={children} role="text">
      {children.split(' ').map((s, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="syllable" aria-hidden="true">
            {/\p{L}/u.test(s) && <ToneCurve tone={toneOf(s)} />}
            {s}
          </span>
        </Fragment>
      ))}
    </span>
  )
}

/** English text with **Vietnamese** parts. */
export function Rich({ children }: { children: string }): ReactNode {
  return children.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? (
      <b key={i} lang="vi" className="vi">
        {part}
      </b>
    ) : (
      part
    ),
  )
}

export function Sound({ text, voice, slow, big, label, caption }: { text: string; voice: Voice; slow?: boolean; big?: boolean; label?: string; caption?: string }) {
  const button = (
    <button type="button" className={`sound ${big ? 'big' : ''}`} onClick={() => void play(text, voice, slow)} aria-label={label ?? (slow ? 'Play slowly' : 'Play')} title={label ?? (slow ? 'Slowly' : 'Play')}>
      <Icon name={slow ? 'slow' : 'sound'} size={big ? 28 : 20} />
    </button>
  )
  if (!caption) return button
  return (
    <span className="captioned">
      {button}
      <small aria-hidden="true">{caption}</small>
    </span>
  )
}
