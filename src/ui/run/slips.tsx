// Building a sentence from slips of paper. A tap sends a slip to the end of the line or back. Held and dragged, it goes wherever it is dropped.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as Down, type ReactNode } from 'react'
import { display } from '../../content/index'
import { cap } from '../../content/people'
import { tr } from '../../lib/lang'
import { slotAt } from '../../lib/place'
import { sound } from '../../lib/sounds'
import { rem } from '../fit'
import { Snap } from '../kit'
import { closeUp, fly, lying, type Lying } from '../motion'

/** This far, and a tap has become a drag. */
const FAR = 6
/** From one line to the next, in rem: two boxes and a free one. */
const PITCH = 4.5
/** This long, in ms, and the slip is lifted even if it has not moved yet. */
const HOLD = 220

interface Drag {
  id: number
  pointer: number
  x: number
  y: number
  slip: HTMLElement
  /** The order before, in case the drag is broken off. */
  before: number[]
  timer: number
  moved: boolean
  /** The slip in the hand. It exists from the moment it is lifted. */
  hand?: { node: HTMLElement; x: number; y: number; angle: number }
}

/** The line with the sentence, and the slips to choose from. They stand in two places of the page, but a slip goes from one to the other. */
export function useSlips({ tiles, chosen, lines, onChange }: { tiles: string[]; chosen: number[]; /** So many are there at least. */ lines: number; onChange: (chosen: number[]) => void }): { line: ReactNode; bank: ReactNode } {
  const line = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const order = useRef(chosen)
  order.current = chosen
  const [held, setHeld] = useState<number | null>(null)
  /** What moves once the page shows the new order. */
  const trip = useRef<{ others: Map<HTMLElement, DOMRect>; id?: number; from?: Lying; dropped?: boolean }>(null)

  const table = () => line.current?.closest<HTMLElement>('.desk')
  const inLine = () => [...line.current!.querySelectorAll<HTMLElement>('.slip')]
  const change = (next: number[], id: number, from?: Lying, dropped?: boolean) => {
    const others = inLine().filter((n) => n.dataset.slip !== String(id))
    trip.current = { others: new Map(others.map((n) => [n, n.getBoundingClientRect()])), id, from, dropped }
    order.current = next
    onChange(next)
  }
  useLayoutEffect(() => {
    const t = trip.current
    if (!t) return
    trip.current = null
    closeUp(t.others)
    const slip = t.from && table()?.querySelector<HTMLElement>(`[data-slip="${t.id}"]:not(:disabled)`)
    if (slip) fly(slip, t.from!, t.dropped)
  }, [chosen, held])

  const toggled = (id: number) => (order.current.includes(id) ? order.current.filter((x) => x !== id) : [...order.current, id])

  function lift(d: Drag) {
    const { rect, angle } = lying(d.slip)
    const node = d.slip.cloneNode(true) as HTMLElement
    const [w, h] = [d.slip.offsetWidth, d.slip.offsetHeight]
    const [x, y] = [rect.left + rect.width / 2, rect.top + rect.height / 2]
    node.className = 'slip inhand'
    node.removeAttribute('data-slip')
    node.setAttribute('aria-hidden', 'true')
    node.style.cssText = `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;rotate:${angle}deg`
    document.body.append(node)
    d.hand = { node, x, y, angle }
    // From here on the table gets the events, also outside of the window, and no slip is clicked.
    try {
      table()!.setPointerCapture(d.pointer)
    } catch {
      // The finger was gone already.
    }
    document.documentElement.classList.add('dragging')
    sound.lift()
    setHeld(d.id)
  }

  /** Where the slip would go: a place in the line, or none. */
  function goal(d: Drag, x: number, y: number): number | null {
    const box = line.current!.getBoundingClientRect()
    const row = PITCH * rem()
    // Half of the slip has to lie above the line.
    if (y < box.top - 3 * rem() || y > box.bottom - 0.75 * rem()) return null
    const others = inLine().filter((n) => n.dataset.slip !== String(d.id))
    // Where they belong, not where they are on their way.
    const spots = others.map((n) => ({ x: box.left + n.offsetLeft - line.current!.offsetLeft + n.offsetWidth / 2, row: Math.round((n.offsetTop - line.current!.offsetTop) / row) }))
    const rows = Math.round(box.height / row)
    return slotAt(spots, x, Math.max(0, Math.min(rows - 1, Math.floor((y - box.top) / row))))
  }

  function follow(d: Drag, e: PointerEvent) {
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y]
    if (!d.moved && Math.hypot(dx, dy) < FAR) return
    d.moved = true
    if (!d.hand) lift(d)
    const { node, x, y } = d.hand!
    node.style.translate = `${dx}px ${dy}px`
    const at = goal(d, x + dx, y + dy)
    const rest = order.current.filter((i) => i !== d.id)
    const next = at === null ? rest : [...rest.slice(0, at), d.id, ...rest.slice(at)]
    if (next.join() !== order.current.join()) change(next, d.id)
  }

  function drop(d: Drag, broken: boolean) {
    clearTimeout(d.timer)
    drag.current = null
    if (!d.hand) return
    const from = { rect: d.hand.node.getBoundingClientRect(), angle: d.hand.angle }
    d.hand.node.remove()
    document.documentElement.classList.remove('dragging')
    // Held for a while but never moved: that was a slow tap.
    change(broken ? d.before : d.moved ? order.current : toggled(d.id), d.id, from, true)
    setHeld(null)
  }

  const press = (id: number) => (e: Down<HTMLElement>) => {
    if (e.button || drag.current) return
    const d: Drag = { id, pointer: e.pointerId, x: e.clientX, y: e.clientY, slip: e.currentTarget, before: order.current, moved: false, timer: 0 }
    d.timer = window.setTimeout(() => !d.hand && lift(d), HOLD)
    drag.current = d
  }

  // The handlers are new with every render, the listeners stay.
  const act = useRef({ follow, drop })
  act.current = { follow, drop }
  useEffect(() => {
    const mine = (e: PointerEvent) => (drag.current?.pointer === e.pointerId ? drag.current : null)
    const move = (e: PointerEvent) => {
      const d = mine(e)
      if (d) act.current.follow(d, e)
    }
    const up = (e: PointerEvent) => {
      const d = mine(e)
      if (d) act.current.drop(d, e.type === 'pointercancel')
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drag.current) act.current.drop(drag.current, true)
    }
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    addEventListener('keydown', key)
    return () => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      removeEventListener('keydown', key)
      // The page was left with a slip in the hand.
      const d = drag.current
      if (!d) return
      clearTimeout(d.timer)
      d.hand?.node.remove()
      document.documentElement.classList.remove('dragging')
      drag.current = null
    }
  }, [])

  const tap = (id: number) => (e: { currentTarget: HTMLElement }) => change(toggled(id), id, lying(e.currentTarget))
  return {
    line: (
      <div ref={line} className="laid online" style={{ '--lines': lines } as CSSProperties}>
        {chosen.map((i, k) => (
          <button key={i} type="button" className={`slip loose ${i % 2 ? 'right' : 'left'} ${held === i ? 'held' : ''}`} lang="vi" data-slip={i} aria-label={tr('Take {0} back', tiles[i])} onPointerDown={press(i)} onClick={tap(i)}>
            {k === 0 ? cap(display(tiles[i])) : display(tiles[i])}
          </button>
        ))}
      </div>
    ),
    bank: (
      <Snap>
        <div className="slips">
          {tiles.map((t, i) => (
            <button key={i} type="button" className={`slip loose ${held === i ? 'held' : ''}`} lang="vi" data-slip={i} disabled={chosen.includes(i)} onPointerDown={press(i)} onClick={tap(i)}>
              {display(t)}
            </button>
          ))}
        </div>
      </Snap>
    ),
  }
}
