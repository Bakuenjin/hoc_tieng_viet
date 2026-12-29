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
