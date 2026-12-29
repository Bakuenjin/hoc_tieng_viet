// Where written words stand. All numbers are px of the drawing, where a box is 24.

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
