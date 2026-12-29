// How many boxes a text needs. Handwriting starts every word on a box, so widths must be known.
import { useEffect, useState, useSyncExternalStore } from 'react'

export const STYLES = {
  hand: { font: "300 {}px 'Playwrite VN'", rem: 1.4375 },
  handL: { font: "300 {}px 'Playwrite VN'", rem: 2.875 },
  head: { font: '600 {}px Lexend', rem: 1.125 },
  small: { font: '400 {}px Lexend', rem: 0.8125 },
} as const

let ready = false
const waiting = new Set<() => void>()
void Promise.all(Object.values(STYLES).map((s) => document.fonts.load(s.font.replace('{}', '20'), 'aạ')))
  .catch(() => {})
  .then(() => {
    ready = true
    cache.clear()
    waiting.forEach((f) => f())
  })
const subscribe = (f: () => void) => {
  waiting.add(f)
  return () => waiting.delete(f)
}
/** Renders again once the typefaces are there. */
export const useFonts = () => useSyncExternalStore(subscribe, () => ready)

const cache = new Map<string, number>()
let pen: CanvasRenderingContext2D | null = null
export const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16

/** Width in whole boxes, with a little air after the text. */
export function boxes(text: string, style: keyof typeof STYLES, air = 6): number {
  const px = rem()
  const key = `${style}|${air}|${px}|${text}`
  let n = cache.get(key)
  if (n === undefined) {
    pen ??= document.createElement('canvas').getContext('2d')!
    pen.font = STYLES[style].font.replace('{}', String(STYLES[style].rem * px))
    n = Math.max(1, Math.ceil((pen.measureText(text).width + air) / (1.5 * px)))
    cache.set(key, n)
  }
  return n
}

/** The row each word lands on when words of these widths fill lines of `cols` boxes. */
export function rowsOf(widths: number[], cols: number): number[] {
  let row = 0
  let used = 0
  return widths.map((w) => {
    if (used && used + w > cols) {
      row++
      used = 0
    }
    used += w
    return row
  })
}

export const k = (n: number) => `calc(${n} * var(--k))`

const query = (q: string) => {
  const m = matchMedia(q)
  return (f: () => void) => {
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }
}
const wide = query('(min-width: 1100px)')
/** Two open pages. */
export const useSpread = () => useSyncExternalStore(wide, () => matchMedia('(min-width: 1100px)').matches)

/** Content columns of the page an element sits on. */
export function useCols(el: React.RefObject<HTMLElement | null>): number {
  const [cols, setCols] = useState(13)
  useEffect(() => {
    const col = el.current?.closest('.col')
    if (!col) return
    const measure = () => setCols(Math.max(8, Math.round(col.clientWidth / (1.5 * rem()))))
    const o = new ResizeObserver(measure)
    o.observe(col)
    measure()
    return () => o.disconnect()
  }, [el])
  return cols
}
