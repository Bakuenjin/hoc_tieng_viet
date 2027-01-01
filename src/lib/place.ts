// Where things stand in the boxes. All numbers are px of the drawing, where a box is 24.

export interface Placed {
  /** Where the word starts. */
  x: number
  row: number
}

/** Written words follow each other with the same space, line by line. Only a line starts on the grid. */
export function place(widths: number[], space: number, cols: number): Placed[] {
  let row = 0
  let end = 0
  return widths.map((w) => {
    let x = end && end + space
    if (x && x + w > cols * 24) {
      row++
      x = 0
    }
    end = x + w
    return { x, row }
  })
}

/** Progress in `n` boxes: which of them are coloured in, and which hold a wrong answer. With more exercises than boxes, one box stands for two, and its first answer already fills it. */
export function boxesFor(results: boolean[], total: number, n: number): ('right' | 'wrong' | undefined)[] {
  const upTo = (i: number) => Math.ceil((i * total) / n - 1e-9)
  return Array.from({ length: n }, (_, i) => (results.length <= upTo(i) ? undefined : results.slice(upTo(i), upTo(i + 1)).includes(false) ? 'wrong' : 'right'))
}

/** Which place in a line of slips a slip gets, when its middle is held at `x` in this row. */
export const slotAt = (others: { x: number; row: number }[], x: number, row: number): number => others.filter((o) => o.row < row || (o.row === row && o.x < x)).length

/** Where a written word stands: its line, and its left edge and width in px. */
export interface Box {
  left: number
  width: number
  row: number
}

export interface Above {
  /** Which entry. */
  at: number
  left: number
  row: number
  /** The middle of the gap the word belongs into. */
  hook: number
  /** From the word that stood in the wrong place to this one. Only within a line. */
  arc?: { from: number; to: number }
}

/** Places for the words that the red pen writes above the line: over what it crossed out, or over the gap. They keep `air` between each other and stay on the paper. */
export function above(words: { mark?: string; moved?: boolean }[], boxes: Box[], width: number, air: number): Above[] {
  const written = (i: number) => words[i] !== undefined && words[i].mark !== 'added'
  const out = words.flatMap((w, at): Above[] => {
    if (w.mark !== 'added') return []
    let first = at
    if (!w.moved) while (words[first - 1]?.mark === 'struck' && !words[first - 1].moved) first--
    const mine = boxes[at].width
    if (first < at) {
      const last = boxes[at - 1]
      const from = boxes[first].row === last.row ? boxes[first].left : last.left
      const middle = (from + last.left + last.width) / 2
      return [{ at, left: middle - mine / 2, row: last.row, hook: middle }]
    }
    let [a, b] = [at - 1, at + 1]
    while (a >= 0 && !written(a)) a--
    while (b < words.length && !written(b)) b++
    const [before, after] = [boxes[a], boxes[b]]
    // At the end of the sentence, or at the start of a line, there is only one neighbour.
    if (a >= 0 && !after) return [{ at, left: before.left + before.width + air, row: before.row, hook: before.left + before.width + air }]
    const middle = a >= 0 && before.row === after.row ? (before.left + before.width + after.left) / 2 : after ? after.left : 0
    return [{ at, left: middle - mine / 2, row: after?.row ?? 0, hook: middle }]
  })
  for (const row of new Set(out.map((a) => a.row))) {
    const here = out.filter((a) => a.row === row)
    let free = 0
    for (const a of here) {
      a.left = Math.max(free, a.left)
      free = a.left + boxes[a.at].width + air
    }
    let edge = width
    for (const a of here.reverse()) {
      a.left = Math.max(0, Math.min(a.left, edge - boxes[a.at].width))
      edge = a.left - air
    }
  }
  for (const a of out) {
    const from = words.findIndex((w) => w.moved && w.mark === 'struck')
    if (!words[a.at].moved || from < 0 || boxes[from].row !== a.row) continue
    const start = boxes[from].left + boxes[from].width / 2
    const end = start > a.left ? a.left + boxes[a.at].width + air : a.left - air
    if (Math.abs(start - end) > air) a.arc = { from: start, to: end }
  }
  return out
}
