// The keyboard of a phone lies on the page and covers its lower half. An exercise has to fit into what is left above it.

/** Less than this is no keyboard, only a bar of the browser. */
const LEAST = 120

/** How much of the page is covered, and how much paper stays free under the button, so that everything above it keeps to the boxes. */
export function space({ page, seen, box }: { /** Height of the page, as styles.css knows it. */ page: number; /** Height that is not covered. */ seen: number; box: number }) {
  const gap = ((seen - box / 2) % box) + box / 2
  return { keys: Math.max(0, page - seen), gap }
}

/** First the rows that are only there so that every exercise has the same places, then the free box inside the task, and last the ones around the progress. */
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
let laid: { field: Element; seen: number; rows?: string } | null = null

const box = () => 1.5 * parseFloat(getComputedStyle(root).fontSize)

/** Makes room for the keyboard. What is decided then also stays after the check, so that nothing moves when the keyboard goes. */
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
  if (!document.querySelector('.desk[data-typed]')) {
    delete root.dataset.fit
    delete root.dataset.long
    laid = null
  }
  if (!field || !(covered || performance.now() < expected)) {
    // The page stays as long as it was, or it would jump back.
    if ('keys' in root.dataset) root.style.setProperty('--hold', `${scrollY + innerHeight}px`)
    delete root.dataset.keys
    return
  }

  const seen = tall - last
  const k = box()
  const { keys, gap } = space({ page: root.clientHeight, seen, box: k })
  root.style.setProperty('--keys', `${keys}px`)
  root.style.setProperty('--gap', `${gap}px`)
  root.style.setProperty('--pan', `${view.offsetTop}px`)
  root.dataset.keys = ''
  const bar = field.closest('.desk')?.querySelector<HTMLElement>('.bar')
  if (!bar) return

  /** Where the button would end if it did not stick above the keyboard. */
  const air = () => parseFloat(getComputedStyle(bar).marginTop)
  const end = () => bar.previousElementSibling!.getBoundingClientRect().bottom + scrollY + air() + bar.offsetHeight
  const fits = () => end() <= seen - k / 2 + 1
  // Decided once. While somebody writes, nothing changes its place.
  // Only the lines that the answer gets from the start can still change, once the typeface is there.
  const { rows } = field.closest<HTMLElement>('.writing')!.dataset
  if (laid?.field !== field || laid.seen !== seen || laid.rows !== rows) {
    laid = { field, seen, rows }
    for (const level of LEVELS) {
      root.dataset.fit = level
      if (fits()) break
    }
  }

  if (fits()) {
    delete root.dataset.long
    if (scrollY || view.offsetTop) scrollTo(0, 0)
    return
  }
  // Too long for this phone: the page can roll, and at least the line that is written on stays in sight.
  root.dataset.long = ''
  const line = field.closest('.writing')!.getBoundingClientRect()
  const below = line.bottom - (view.offsetTop + seen - gap - bar.offsetHeight - air())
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
