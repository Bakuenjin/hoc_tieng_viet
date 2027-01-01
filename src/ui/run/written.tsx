// What the learner wrote, on the lines it was written on. The red pen writes into the free row above, so nothing has to move for it.
import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { redPen } from '../../lib/redpen'
import { above, type Box } from '../../lib/place'
import { sound } from '../../lib/sounds'
import { breaksIn, rem, useCols, useFonts, widthOf } from '../fit'
import { PenMark, RedAccents, type HandWord } from '../kit'
import { correctByHand } from '../motion'

/** `lines`: so many are there at least, as while writing. `right`: two lines are drawn under it once the pen is done. */
export function Written({ words, lines, right }: { words: HandWord[]; lines: number; right: boolean }) {
  const ready = useFonts()
  const ref = useRef<HTMLParagraphElement>(null)
  const cols = useCols(ref)
  const done = useRef(false)
  const late = redPen(words).total

  // The lines break where they broke while writing. Counted are the learner's own words.
  const own = words.filter((w) => w.mark !== 'added').map((w) => w.text)
  const text = own.join(' ')
  const [breaks, setBreaks] = useState<number[] | null>(null)
  useLayoutEffect(() => setBreaks(breaksIn(ref.current!, text.split(' ').length === own.length ? own : [])), [text, cols, ready])

  // The red words stand over the gap or the word they belong to. Where that is depends on the typeface and the width.
  useLayoutEffect(() => {
    if (!breaks) return
    const p = ref.current!
    const o = p.getBoundingClientRect()
    const row = 4.5 * rem()
    const nodes = [...p.querySelectorAll<HTMLElement>(':scope > .w, :scope > .over')]
    const boxes = nodes.map((n, i): Box => {
      const r = n.getBoundingClientRect()
      // A forgotten last word belongs in front of the full stop or question mark, not behind it.
      const stop = words[i + 1]?.mark === 'added' && !words[i + 2] && words[i].mark !== 'struck' ? words[i].text.match(/[.?!]+$/)?.[0] : undefined
      return { left: r.left - o.left, width: r.width - (stop ? (widthOf(stop, 'hand') * rem()) / 16 : 0), row: Math.round((r.top - o.top) / row) }
    })
    p.style.setProperty('--used', String(Math.max(0, ...boxes.filter((_, i) => words[i].mark !== 'added').map((b) => b.row)) + 1))
    above(words, boxes, o.width, 0.5 * rem()).forEach((a) => {
      const node = nodes[a.at]
      node.style.left = `${a.left}px`
      node.style.setProperty('--row', String(a.row))
      node.style.setProperty('--hook', `${a.hook - a.left}px`)
      const arc = p.querySelector('.arc')
      if (!arc || !a.arc) return
      const { from, to } = a.arc
      const d = to - from
      arc.setAttribute('transform', `translate(0 ${a.row * row})`)
      arc.querySelector('path')!.setAttribute('d', `M${from} 2C${from + d * 0.06} -14 ${from + d * 0.45} -24 ${to} -15`)
    })
    if (done.current) return
    done.current = true
    correctByHand(p, redPen(words).strokes)
    if (right) sound.right(late)
  }, [words, cols, right, late, breaks])

  const height = { '--lines': lines, '--late': `${late}ms` } as CSSProperties
  return (
    <div className="writing lines" style={height}>
      <p ref={ref} className={`hand written ${right ? 'double fresh' : ''} ${breaks?.length ? 'broken' : ''}`} lang="vi">
        {words.map((w, i) =>
          w.mark === 'added' ? (
            <span key={i} className={`over ${instead(words, i) ? '' : 'hooked'}`}>
              <svg className="hook" viewBox="0 0 12 9" aria-hidden="true">
                <path pathLength={1} d="M1 .5C3 3 5 6 6 8.5C7 6 9 3 11 .5" />
              </svg>
              <span>{w.text}</span>
            </span>
          ) : (
            <Fragment key={i}>
              {breaks?.includes(ownAt(words, i)) ? <br /> : ownAt(words, i) > 0 && ' '}
              <span className={`w ${w.mark ?? ''}`}>
                {w.right ? <RedAccents given={w.text} right={w.right} /> : <span>{w.text}</span>}
                <PenMark mark={w.mark} />
              </span>
            </Fragment>
          ),
        )}
        {words.some((w) => w.moved) && (
          <svg className="trail" aria-hidden="true">
            <g className="arc">
              <path pathLength={1} />
            </g>
          </svg>
        )}
      </p>
    </div>
  )
}

/** Which of the learner's own words this is. */
const ownAt = (words: HandWord[], i: number) => words.slice(0, i).filter((w) => w.mark !== 'added').length

/** Written over a word that was crossed out, not into a gap. */
const instead = (words: HandWord[], i: number) => !words[i].moved && words[i - 1]?.mark === 'struck'
