// The keyboard of a phone lies on the page and covers its lower half. An exercise has to fit into what is left above it.

/** Less than this is no keyboard, only a bar of the browser. */
const LEAST = 120

/** How much of the page is covered, and how much paper stays free under the button, so that everything above it keeps to the boxes. */
export function space({ page, seen, box }: { /** Height of the page, as styles.css knows it. */ page: number; /** Height that is not covered. */ seen: number; box: number }) {
  const gap = ((seen - box / 2) % box) + box / 2
  return { keys: Math.max(0, page - seen), gap }
}

/** First the hint goes, then the task is written smaller, and last the free box between links and button goes. */
const LEVELS = ['roomy', 'close', 'tight', 'full']

const root = globalThis.document?.documentElement
const view = globalThis.visualViewport
const FIELD = 'textarea, .writeline'

/** The page without a keyboard, at this width. Some phones make the whole window smaller. */
let tall = 0
let width = 0
/** How high the keyboard was the last time. With that, the next exercise is laid out before it comes up again. */
let last = 0
let expected = 0
let laid: { field: Element; seen: number } | null = null

const box = () => 1.5 * parseFloat(getComputedStyle(root).fontSize)

/** Lays the exercise out for the keyboard, or for the whole page once it is gone. */
export function settle() {
  // Whoever enlarged the page by hand decides alone what to look at.
  if (!view || view.scale > 1.05) return
  if (innerWidth !== width) {
    width = innerWidth
    tall = last = 0
  }
  tall = Math.max(tall, root.clientHeight, view.height)
  const active = document.activeElement
  const field = active?.matches(FIELD) ? active : null
  const covered = tall - view.height > LEAST
  if (covered) last = tall - view.height
  if (!field || !(covered || performance.now() < expected)) {
    delete root.dataset.keys
    laid = null
    return
  }

  const seen = tall - last
  const k = box()
  const { keys, gap } = space({ page: root.clientHeight, seen, box: k })
  root.style.setProperty('--keys', `${keys}px`)
  root.style.setProperty('--gap', `${gap}px`)
  root.style.setProperty('--pan', `${view.offsetTop}px`)
  root.dataset.keys ??= LEVELS[0]
  const col = field.closest('.run .col')
  const foot = col?.querySelector<HTMLElement>('.foot')
  if (!col || !foot) return

  /** Where the page ends, with so many more boxes for the answer. */
  const end = (more = 0) => {
    const above = [...col.children].filter((e) => e !== foot && e.getClientRects().length).at(-1)!
    return above.getBoundingClientRect().bottom + scrollY + more * k + foot.offsetHeight
  }
  // Decided once. While somebody writes, nothing changes its size.
  if (laid?.field !== field || laid.seen !== seen) {
    laid = { field, seen }
    const { rows, lines } = (field.closest('.writing') as HTMLElement).dataset
    const more = 3 * Math.max(0, Number(rows ?? 1) - Number(lines ?? 1))
    for (const level of LEVELS) {
      root.dataset.keys = level
      if (end(more) <= seen + 1) break
    }
  }

  if (end() <= seen + 1) {
    if (scrollY || view.offsetTop) scrollTo(0, 0)
    return
  }
  // Too long for this phone: at least the line that is written on stays in sight.
  const line = field.closest('.writing')!.getBoundingClientRect()
  const below = line.bottom - (view.offsetTop + seen - foot.offsetHeight)
  if (below > 0) scrollBy(0, Math.ceil(below / k) * k)
  else if (line.top < view.offsetTop) scrollBy(0, Math.floor((line.top - view.offsetTop) / k) * k)
}

export function watchKeyboard() {
  if (!view) return
  const soon = () => setTimeout(settle)
  view.addEventListener('resize', settle)
  // A finger can push the page up behind the keyboard. The button stays above it.
  view.addEventListener('scroll', () => root.style.setProperty('--pan', `${view.offsetTop}px`))
  addEventListener('focusin', () => {
    if (last) {
      expected = performance.now() + 900
      // No keyboard came up, so there may be a real one.
      setTimeout(() => {
        if (tall - view.height <= LEAST) last = 0
        settle()
      }, 950)
    }
    settle()
  })
  addEventListener('focusout', soon)
  addEventListener('input', soon)
  settle()
}
