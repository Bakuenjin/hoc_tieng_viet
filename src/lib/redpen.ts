// The order in which the red pen corrects a sentence, and how long each stroke takes. The hand, the eye and the ear follow the same plan.

/** What happens to a word. `moved` belongs to two of them: the place it leaves, and the place it goes to. */
export interface Marked {
  text: string
  mark?: 'struck' | 'ring' | 'gap' | 'added'
  right?: string
  moved?: boolean
}

export type Stroke = {
  /** Which word. */
  at: number
  start: number
  ms: number
} & ({ do: 'strike' } | { do: 'write'; letters: number } | { do: 'travel'; from: number } | { do: 'ring' } | { do: 'accent' })

/** Nobody should wait for the pen. Many corrections go faster. */
export const LONGEST = 750

export function redPen(words: Marked[]): { strokes: Stroke[]; total: number } {
  const strokes: Stroke[] = []
  let t = 0
  const add = (s: Stroke, next: number) => {
    strokes.push(s)
    t += next
  }
  const from = words.findIndex((w) => w.moved && w.mark === 'struck')
  words.forEach((w, at) => {
    if (w.mark === 'struck' && !w.moved) add({ do: 'strike', at, start: t, ms: 130 }, 150)
    if (w.mark === 'added') {
      if (w.moved) {
        add({ do: 'strike', at: from, start: t, ms: 120 }, 130)
        add({ do: 'travel', at, from, start: t, ms: 300 }, 380)
      } else {
        const letters = [...w.text].length
        const ms = Math.min(240, 40 + 40 * letters)
        add({ do: 'write', at, start: t, ms: ms + 70, letters }, ms + 90)
      }
    }
    if (w.mark === 'ring') add({ do: 'ring', at, start: t, ms: 230 }, 200)
    if (w.right) add({ do: 'accent', at, start: t, ms: 90 }, 100)
  })
  const quick = Math.min(1, LONGEST / Math.max(1, t))
  return { strokes: strokes.map((s) => ({ ...s, start: s.start * quick, ms: s.ms * quick })), total: t * quick }
}
