// The building blocks of the exercise book. Rules: design/DESIGN.md
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import icons from '../../design/icons.json'
import type { Voice } from '../content/types'
import { onVoice, play } from '../lib/audio'
import { tr } from '../lib/lang'
import type { Span } from '../lib/scene'
import { nfc, tokens, type Tone } from '../lib/vi'
import { accentLayers } from '../lib/correct'
import { place } from '../lib/place'
import { redPen, type Marked } from '../lib/redpen'
import { moves, sound } from '../lib/sounds'
import { boxes, k, rem, useCols, useFonts, widthOf } from './fit'
import { correctByHand } from './motion'

export type IconName = keyof typeof icons

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path pathLength={1} d={icons[name]} />
  </svg>
)

/** English text with **Vietnamese** parts. */
export const Rich = ({ children }: { children: string }) => (
  <>
    {children.split(/\*\*(.+?)\*\*/g).map((part, i) =>
      i % 2 ? (
        <b key={i} lang="vi" className="vi">
          {part}
        </b>
      ) : (
        part
      ),
    )}
  </>
)

export const Mark = ({ color, children, vi }: { color: 'yellow' | 'pink' | 'blue' | 'green'; children: ReactNode; vi?: boolean }) => (
  <span className={`marker m-${color}`} lang={vi ? 'vi' : undefined}>
    {children}
  </span>
)

/** A text in which a few places are marked, because they decide the sentence. */
export const Weighed = ({ text, spans }: { text: string; spans: Span[] }) => {
  let at = 0
  return (
    <>
      {spans.map(([from, to]) => {
        const before = text.slice(at, from)
        at = to
        return (
          <Fragment key={from}>
            {before}
            <Mark color="pink">{text.slice(from, to)}</Mark>
          </Fragment>
        )
      })}
      {text.slice(at)}
    </>
  )
}

/** Whatever is inside, the next line starts on the grid again. */
export function Snap({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const fit = () => {
      const box = 1.5 * rem()
      if (outer.current && inner.current) outer.current.style.height = `${Math.ceil((inner.current.offsetHeight - 0.5) / box) * box}px`
    }
    const o = new ResizeObserver(fit)
    o.observe(inner.current!)
    fit()
    return () => o.disconnect()
  }, [])
  return (
    <div ref={outer} className={className} style={style}>
      <div ref={inner}>{children}</div>
    </div>
  )
}

// ---- Buttons

interface ButtonProps {
  children: ReactNode
  icon?: IconName
  kind?: 'main' | 'second'
  /** Width in boxes. Left out: the whole line. */
  w?: number
  onClick?: () => void
  href?: string
  disabled?: boolean
}

export function Button({ children, icon, kind = 'main', w, onClick, href, disabled }: ButtonProps) {
  const props = { className: `button ${kind}`, style: { width: w ? k(w) : undefined } }
  const body = (
    <>
      {icon && <Icon name={icon} />}
      <span>{children}</span>
    </>
  )
  return href ? (
    <a {...props} href={href} data-main={kind === 'main' || undefined}>
      {body}
    </a>
  ) : (
    <button type="button" {...props} onClick={onClick} disabled={disabled} data-main={kind === 'main' || undefined}>
      {body}
    </button>
  )
}

/** Two by two boxes, with a small word below. */
export const IconButton = ({ icon, label, caption, onClick }: { icon: IconName; label: string; caption?: string; onClick: () => void }) => (
  <span className="iconbutton">
    <button type="button" aria-label={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
    {caption && (
      <span className="small pencil" aria-hidden="true">
        {caption}
      </span>
    )}
  </span>
)

export interface Tool {
  icon: IconName
  label: string
  onClick: () => void
}

/** Up to three helpers in one drawn box. */
export const Tools = ({ list }: { list: Tool[] }) => (
  <div className="tools" style={{ width: k(2 * list.length) }}>
    {list.map((t) => (
      <button key={t.icon} type="button" aria-label={t.label} title={t.label} onClick={t.onClick}>
        <Icon name={t.icon} />
      </button>
    ))}
  </div>
)

/** One box, but a larger area to tap. */
export function Tap({ icon, label, onClick, href, margin }: { icon: IconName; label: string; onClick?: () => void; href?: string; margin?: boolean }) {
  const cls = `tap ${margin ? 'margin' : ''}`
  return href ? (
    <a className={cls} href={href} aria-label={label} title={label}>
      <Icon name={icon} />
    </a>
  ) : (
    <button type="button" className={cls} aria-label={label} title={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}

export const Listen = ({ text, voice, slow, margin }: { text: string; voice: Voice; slow?: boolean; margin?: boolean }) => (
  <Tap icon={slow ? 'slow' : 'listen'} label={slow ? tr('Play slowly') : tr('Play: {0}', text)} margin={margin} onClick={() => void play(text, voice, slow)} />
)

/** An icon and an underlined line of text. */
export const LinkRow = ({ icon, children, onClick, href }: { icon: IconName; children: ReactNode; onClick?: () => void; href?: string }) =>
  href ? (
    <a className="linkrow" href={href}>
      <Icon name={icon} />
      <span className="text link">{children}</span>
    </a>
  ) : (
    <button type="button" className="linkrow" onClick={onClick}>
      <Icon name={icon} />
      <span className="text link">{children}</span>
    </button>
  )

export const TextLink = ({ children, onClick, small }: { children: ReactNode; onClick: () => void; small?: boolean }) => (
  <button type="button" className={`textlink ${small ? 'small' : 'text'}`} onClick={onClick}>
    <span className="link">{children}</span>
  </button>
)

/** Choices are boxes to tick. */
export const Check = ({ on, children, onClick, radio, w }: { on: boolean; children: ReactNode; onClick: () => void; radio?: boolean; w?: number }) => (
  <button type="button" className="check" role={radio ? 'radio' : 'checkbox'} aria-checked={on} onClick={onClick} style={{ width: w ? k(w) : undefined }}>
    <span className="tickbox">{on && <Icon name="right" />}</span>
    <span className="text">{children}</span>
  </button>
)

// ---- Page parts

export const Back = ({ href, children }: { href: string; children: string }) => (
  <a className="back" href={href} aria-label={tr('Back to {0}', children)}>
    <Icon name="back" />
    <span className="small pencil">{children}</span>
  </a>
)

export const Title = ({ children, sub, as: Tag = 'h1' }: { children: ReactNode; sub?: ReactNode; as?: 'h1' | 'h2' }) => (
  <>
    <Tag className="title">{children}</Tag>
    {sub && <p className="text g1">{sub}</p>}
  </>
)

/** A heading with a line across the page. */
export const Section = ({ title, children, sub }: { title: string; children?: ReactNode; sub?: string }) => (
  <section className="g2">
    <h2 className="head ruled">
      <span>{title}</span>
    </h2>
    {sub && <p className="small pencil">{sub}</p>}
    {children}
  </section>
)

export const Sign = ({ ok, fresh }: { ok: boolean; /** Drawn just now, not long ago. */ fresh?: boolean }) => (
  <span className={`margin sign ${ok ? '' : 'red'} ${fresh ? 'fresh' : ''}`} role="img" aria-label={tr(ok ? 'Right' : 'Wrong')}>
    <Icon name={ok ? 'right' : 'wrong'} />
  </span>
)

/** The last answers, one box each. */
export const Marks = ({ results, n = 5 }: { results: boolean[]; n?: number }) => (
  <span className="marks" style={{ width: k(n) }}>
    {results.slice(-n).map((r, i) => (
      <span key={i} className={r ? '' : 'red'}>
        <Icon name={r ? 'right' : 'wrong'} />
      </span>
    ))}
  </span>
)

/** To and fro with the pencil across one box. */
const HATCH = 'M1 15L8 3L4 22L14 3L9 22L19 3L15 22L24 6L21 22'

/** Coloured-in boxes, in red where the first answer was wrong. Whatever comes after `from` is coloured in before your eyes. */
export function Boxes({ done, n, label, wrong, from }: { done: number; n: number; label: string; wrong?: boolean[]; from?: number }) {
  const [old] = useState(from ?? done)
  return (
    <span className="boxes" role="img" aria-label={label} style={{ width: `calc(${n} * var(--k) + 1px)` }}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={i >= done ? '' : `on ${wrong?.[i] ? 'wrong' : ''} ${i >= old ? 'fresh' : ''}`}>
          {i < done && i >= old && (
            <svg className="hatch" viewBox="0 0 24 24">
              <path pathLength={1} d={HATCH} />
            </svg>
          )}
        </i>
      ))}
    </span>
  )
}

/** The one big moment: a chapter is done. Every print is a little different, like a real one. */
export function Stamp({ note }: { note: string }) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  const [seed] = useState(() => Math.floor(Math.random() * 99))
  const [turn] = useState(() => -9 + Math.random() * 5 - 2.5)
  const pressed = useRef(false)
  useLayoutEffect(() => {
    if (pressed.current) return
    pressed.current = true
    if (moves()) {
      const at = (d: number) => `rotate(${turn + d}deg)`
      ref.current!.animate(
        [
          { opacity: 0, transform: `translateY(-26px) scale(1.55) ${at(5)}`, easing: 'cubic-bezier(.6,0,1,.6)' },
          { opacity: 0.9, transform: `translateY(0) scale(.975) ${at(0)}`, offset: 0.72, easing: 'ease-out' },
          { opacity: 1, transform: `translateY(0) scale(1) ${at(0)}` },
        ],
        { delay: 400, duration: 210, fill: 'backwards' },
      )
      ref.current!.parentElement!.animate([{ transform: 'none' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { delay: 551, duration: 110, easing: 'ease-out' })
    }
    sound.stamp(moves() ? 551 : 0)
  }, [turn])
  return (
    <div ref={ref} className="stamp" style={{ transform: `rotate(${turn}deg)` }}>
      <svg viewBox="0 0 168 100" role="img" aria-label={tr('Đạt: passed')}>
        <defs>
          <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed={seed} result="fine" />
            <feColorMatrix in="fine" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.55" result="holes" />
            <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed={seed + 7} result="big" />
            <feColorMatrix in="big" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 2.55" result="weak" />
            <feComposite in="SourceGraphic" in2="holes" operator="in" result="a" />
            <feComposite in="a" in2="weak" operator="in" result="b" />
            <feDisplacementMap in="b" in2="fine" scale="1.6" />
          </filter>
        </defs>
        <g filter={`url(#${id})`}>
          <rect x="4" y="4" width="160" height="92" rx="12" strokeWidth="5" />
          <rect x="12" y="12" width="144" height="76" rx="7" strokeWidth="1.6" />
          <text x="86" y="54" fontSize="38" letterSpacing="4">
            ĐẠT
          </text>
          <text x="84" y="80" fontSize="8.5" letterSpacing="1">
            {note}
          </text>
        </g>
      </svg>
    </div>
  )
}

/** A row in a list: name, state, arrow. The whole row can be tapped. */
export function Row({ href, name, state, sign, lead, icon = 'next', vi }: { href: string; name: string; state: string; sign?: boolean; lead?: ReactNode; icon?: IconName; vi?: boolean }) {
  return (
    <li className="row">
      {sign !== undefined && <Sign ok={sign} />}
      <a href={href} className={lead ? 'withlead' : ''}>
        {lead}
        <span>
          <span className="head" lang={vi ? 'vi' : undefined}>
            {name}
          </span>
          <span className="small pencil">{state}</span>
        </span>
        <Icon name={icon} />
      </a>
    </li>
  )
}

export const Patch = ({ icon, color }: { icon: IconName; color: 'yellow' | 'pink' | 'blue' | 'green' }) => (
  <span className={`patch m-${color}`} aria-hidden="true">
    <Icon name={icon} />
  </span>
)

// ---- Stuck in

export function Note({ children, clip, turn = 1.2 }: { children: ReactNode; clip?: boolean; turn?: number }) {
  return (
    <Snap className="g1">
      <div className="notepad">
        <aside className={`note ${clip ? 'clipped' : 'taped'}`} style={{ transform: `rotate(${turn}deg)` }}>
          {clip && (
            <span className="clip">
              <Icon name="clip" />
            </span>
          )}
          {children}
        </aside>
      </div>
    </Snap>
  )
}

export const Label = () => (
  <span className="label" lang="vi" aria-label="Tiếng Việt">
    <span aria-hidden="true">Tiếng Việt</span>
  </span>
)

/** A question before something that cannot be undone. The safe answer is the main button. */
export function Dialog({ title, text, keep, drop, onKeep, onDrop }: { title: string; text: string; keep: string; drop: string; onKeep: () => void; onDrop: () => void }) {
  const box = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    box.current?.showModal()
  }, [])
  return (
    <dialog ref={box} className="card" onCancel={onKeep} aria-label={title}>
      <h2>{title}</h2>
      <p>{text}</p>
      <div>
        <button type="button" className="keep" onClick={onKeep} autoFocus>
          {keep}
        </button>
        <button type="button" className="drop" onClick={onDrop}>
          {drop}
        </button>
      </div>
    </dialog>
  )
}

export const Message = ({ children }: { children: ReactNode }) => (
  <Snap className="g1">
    <p className="message taped" role="status">
      {children}
    </p>
  </Snap>
)

// ---- Vietnamese by hand

const CURVE: Record<Tone, string> = {
  ngang: 'M4 26H92',
  huyen: 'M4 40C34 44 64 54 92 66',
  sac: 'M4 44C34 44 66 30 92 8',
  hoi: 'M4 38C20 74 42 74 58 66S82 54 92 52',
  nga: 'M4 42C16 40 28 44 38 50M52 34C66 26 80 16 92 6',
  nang: 'M4 40C22 44 36 56 42 74',
}

/** The tone on four lines, low to high, like notes. With `word`, the curve is drawn while the voice says it. `waits`: the voice comes by itself, so the curve lets it go first. */
export function Staff({ tone, w = 2, h = 1, word, waits }: { tone: Tone; w?: number; h?: number; word?: string; waits?: boolean }) {
  const curve = useRef<SVGPathElement>(null)
  useEffect(() => {
    if (!word) return
    return onVoice(word, (start, ms) => {
      if (moves()) curve.current?.animate([{ clipPath: 'inset(-30% 100% -30% -5%)', opacity: 1 }, { clipPath: 'inset(-30% -5% -30% -5%)', opacity: 1 }], { delay: start, duration: ms, fill: 'backwards' })
      curve.current?.classList.remove('waits')
    })
  }, [word])
  return (
    <svg className="staff" viewBox="0 0 96 80" preserveAspectRatio="none" style={{ width: k(w), height: k(h) }} aria-hidden="true">
      <path className="lines" d="M0 20H96M0 40H96M0 60H96M0 79.5H96" />
      <path ref={curve} className={waits ? 'waits' : undefined} d={CURVE[tone]} />
    </svg>
  )
}

/** The words of a sentence as they are written, with learned two-syllable words kept together. */
export function wordsOf(sentence: string): { shown: string; token: string }[] {
  const raw = sentence.split(' ')
  let i = 0
  return tokens(sentence).map((token) => {
    const n = token.split(' ').length
    const shown = raw.slice(i, i + n).join(' ')
    i += n
    return { shown, token }
  })
}

/** `right` is the same word with the right accents, set with the red pen. */
export type HandWord = Marked

/** Which letters have a wrong accent, and how they are drawn. */
const wrongAccents = (given: string, right: string) => {
  const want = [...nfc(right)]
  return [...nfc(given)].map((c, i) => (c.toLowerCase() === (want[i] ?? c).toLowerCase() ? null : accentLayers(c, want[i])))
}

/** The letters stay as they were written. The right accent is set in red, the wrong one turns pale. */
export function RedAccents({ given, right }: { given: string; right: string }) {
  const base = useRef<HTMLSpanElement>(null)
  const ready = useFonts()
  const wrong = wrongAccents(given, right)
  const letters = [...nfc(given)].map((c, i) => wrong[i]?.body ?? c)
  const text = letters.join('')
  const [left, setLeft] = useState<number[]>([])
  useLayoutEffect(() => {
    const node = base.current!.firstChild!
    const start = base.current!.getBoundingClientRect().left
    const spot = document.createRange()
    setLeft(
      letters.map((_, i) => {
        spot.setStart(node, i)
        spot.setEnd(node, i + 1)
        return spot.getBoundingClientRect().left - start
      }),
    )
  }, [text, ready])
  return (
    <span className="accents">
      {wrong.map(
        (w, i) =>
          w && (
            <span key={i} className={`accent ${w.body === w.body.toLowerCase() ? '' : 'capital'}`} style={{ left: left[i] }} aria-hidden="true">
              {w.layers.map((l, n) => (
                <i key={n} className={l.as} data-part={l.part} style={l.lift ? { top: `${-l.lift}em` } : undefined}>
                  {l.text}
                </i>
              ))}
            </span>
          ),
      )}
      <span ref={base} className="letters">
        {text}
      </span>
    </span>
  )
}

/** The ring grows with what stands above the letters, and a little for a dot below or a horn at the end, so it never runs through an accent. Measured over all words of the course. */
const ringSize = ({ text, right = text }: HandWord) =>
  ({
    '--up': `${Math.max(0, ...wrongAccents(text, right).map((w) => (w ? w.peak - 0.9 : 0))) * 2.2}rem`,
    '--roomy': [text, right].some((w) => /\u0323|\u031b[\u0300-\u0309]?$/.test(w.normalize('NFD'))) ? 1 : 0,
  }) as CSSProperties

/** What the red pen does to one written word. */
export const PenMark = ({ word, word: { mark } }: { word: HandWord }) =>
  mark === 'struck' ? (
    <svg className="pen" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
      <path pathLength={1} d="M0 6C30 1 60 9 100 3" />
    </svg>
  ) : mark === 'ring' ? (
    <svg className="pen ringed" viewBox="0 0 100 60" preserveAspectRatio="none" style={ringSize(word)} aria-hidden="true">
      <path pathLength={1} d="M44 6C12 2-4 30 10 48S86 62 96 34S66 2 26 12" />
    </svg>
  ) : null

/** Handwriting. Every line starts on a box, and all words keep the same space. `fresh`: the red pen corrects it now. */
export function Hand({ words, double, pencil, fresh, late }: { words: HandWord[]; double?: 'still' | 'fresh'; pencil?: boolean; fresh?: boolean; /** The lines below wait so many ms. */ late?: number }) {
  useFonts()
  const ref = useRef<HTMLParagraphElement>(null)
  const cols = useCols(ref)
  const space = widthOf(' ', 'hand')
  const drawn = useRef(false)
  useLayoutEffect(() => {
    if (!fresh || drawn.current) return
    drawn.current = true
    correctByHand(ref.current!, redPen(words).strokes)
  }, [fresh, words])
  // The gap is three boxes wide, or two when that saves a line.
  const gap = words.findIndex((w) => w.mark === 'gap')
  const size = (n: number) => words.map((w, i) => (i === gap ? n * 24 : widthOf(w.text, 'hand')))
  const lines = (n: number) => place(size(n), space, cols).at(-1)?.row ?? 0
  const box = gap >= 0 && lines(2) < lines(3) ? 2 : 3
  const widths = size(box)
  const spots = place(widths, space, cols)
  return (
    <p ref={ref} className={`hand ${double ? `double ${double}` : ''} ${pencil ? 'pencil' : ''}`} style={late ? ({ '--late': `${late}ms` } as CSSProperties) : undefined} lang="vi">
      {words.map((w, i) => {
        const cls = `w ${w.mark ?? ''} ${i === gap && spots[i].row > 0 ? 'low' : ''}`
        const body = (
          <>
            {w.right ? <RedAccents given={w.text} right={w.right} /> : <span>{w.text}</span>}
            <PenMark word={w} />
          </>
        )
        return (
          <Fragment key={i}>
            {i > 0 && ' '}
            <span className={cls} style={i === gap ? { width: k(box) } : undefined}>
              {body}
            </span>
          </Fragment>
        )
      })}
    </p>
  )
}

/** Slips lying in the sentence. What can be tapped or moved is a slip, what is finished is handwriting. */
export const Laid = ({ words, line }: { words: { text: string; label: string; onTap: () => void }[]; line?: boolean }) => (
  <div className={`laid ${line ? 'online' : ''}`}>
    {words.map((w, i) => (
      <button key={i} type="button" className={`slip ${i % 2 ? 'right' : 'left'}`} lang="vi" aria-label={w.label} onClick={w.onTap}>
        {w.text}
      </button>
    ))}
  </div>
)

export const HandSentence = ({ text, double, pencil, late }: { text: string; double?: 'still' | 'fresh'; pencil?: boolean; late?: number }) => <Hand words={wordsOf(text).map((w) => ({ text: w.shown }))} double={double} pencil={pencil} late={late} />

/** A drawn box around handwriting. Three rows high, as wide as the word needs. */
export function HandBox({ text, label, hot, w, state, onClick }: { text: string; label?: string; hot?: boolean; w?: number; state?: 'ok' | 'no' | 'off'; onClick?: () => void }) {
  useFonts()
  const n = w ?? Math.max(2, boxes(text, 'hand', 10), label ? boxes(label, 'small', 4) : 0)
  const body = (
    <>
      <span className={`handbox ${hot ? 'hot' : ''} ${state ?? ''}`}>
        <span className="hand" lang="vi">
          {text}
        </span>
      </span>
      {label !== undefined && <span className="small pencil">{label || ' '}</span>}
    </>
  )
  return onClick ? (
    <button type="button" className="slot" style={{ width: k(n) }} onClick={onClick} disabled={!!state}>
      {body}
    </button>
  ) : (
    <span className="slot" style={{ width: k(n) }}>
      {body}
    </span>
  )
}
