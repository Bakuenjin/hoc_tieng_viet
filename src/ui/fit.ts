// How wide a text is. Boxes, slips and arrows around handwriting need to know.
import { useEffect, useState, useSyncExternalStore } from 'react'

export const STYLES = {
  hand: { font: "300 {}px 'Playwrite DE Grund'", rem: 1.4375, spacing: 0.2217 },
  handL: { font: "300 {}px 'Playwrite DE Grund'", rem: 2.875, spacing: 0.2217 },
  head: { font: '600 {}px Lexend', rem: 1.125, spacing: 0 },
  text: { font: '400 {}px Lexend', rem: 1, spacing: 0 },
  small: { font: '400 {}px Lexend', rem: 0.8125, spacing: 0 },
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

/** Width in px of the drawing, where a box is 24. */
export function widthOf(text: string, style: keyof typeof STYLES): number {
  const px = rem()
  const key = `${style}|${px}|${text}`
  let n = cache.get(key)
  if (n === undefined) {
    pen ??= document.createElement('canvas').getContext('2d')!
    const size = STYLES[style].rem * px
    pen.font = STYLES[style].font.replace('{}', String(size))
    // Like word-spacing in styles.css.
    const spaces = text.split(' ').length - 1
    n = ((pen.measureText(text).width + spaces * STYLES[style].spacing * size) * 16) / px
    cache.set(key, n)
  }
  return n
}

/** Width in whole boxes, with a little air after the text. */
export const boxes = (text: string, style: keyof typeof STYLES, air = 6): number => Math.max(1, Math.ceil((widthOf(text, style) + (air * 16) / rem()) / 24))

export const k = (n: number) => `calc(${n} * var(--k))`

/** Which words start a new line when this text is typed into a field as wide as `p`. Words in boxes of their own can come out a hair narrower, and then a full line would break elsewhere. */
export function breaksIn(p: HTMLElement, words: string[]): number[] {
  const copy = document.createElement('div')
  copy.className = 'asTyped'
  copy.textContent = words.join(' ')
  p.append(copy)
  const text = copy.firstChild
  const spot = document.createRange()
  const out: number[] = []
  let [at, top] = [0, -Infinity]
  words.forEach((w, i) => {
    if (!text || !w) return
    spot.setStart(text, at)
    spot.setEnd(text, at + 1)
    const y = spot.getBoundingClientRect().top
    if (i && y > top + 4) out.push(i)
    top = y
    at += w.length + 1
  })
  copy.remove()
  return out
}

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
