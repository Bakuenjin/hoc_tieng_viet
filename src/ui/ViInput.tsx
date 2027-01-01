import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties, type RefObject } from 'react'
import { NO_AUTOFILL } from '../lib/autofill'
import { current } from '../lib/store'
import { fromVietnameseKeyboard, telex, telexAfter } from '../lib/telex'

/** Phones and tablets have their own Vietnamese keyboard, one switch away. Laptops usually do not. */
const isComputer = () => matchMedia('(hover: hover) and (pointer: fine)').matches

/** Set once letters arrive that only a Vietnamese keyboard writes. From then on, that keyboard does the work. */
let hasOwnKeyboard = false

/** What is chosen in the settings counts. Without a choice, computers get help and phones do not. */
export const typesTelex = () => current().settings.telex ?? (isComputer() && !hasOwnKeyboard)

/** Whoever switched it on needs no hint. */
export const hintsTelex = () => current().settings.telex === undefined && typesTelex()

/** Lines to write Vietnamese on. A long sentence goes on in the next line. With Telex, plain keys become Vietnamese letters: aa is â, as is á. */
export function ViInput({ field, value, onChange, label, rows = 1, hint }: { field: RefObject<HTMLTextAreaElement | null>; value: string; onChange: (v: string) => void; label: string; /** Lines that are always there. */ rows?: number; /** Stands on the line until something is written. */ hint?: string }) {
  const caret = useRef<number | null>(null)
  const change = useRef(onChange)
  change.current = onChange

  useEffect(() => {
    const el = field.current
    if (!el) return
    const before = (e: InputEvent) => {
      if (e.data && fromVietnameseKeyboard(e.data)) hasOwnKeyboard = true
      if (!typesTelex() || e.isComposing || e.inputType !== 'insertText' || !e.data || el.selectionStart !== el.selectionEnd) return
      const next = telex(el.value, el.selectionStart ?? el.value.length, e.data)
      if (!next) return
      e.preventDefault()
      caret.current = next.caret
      change.current(next.text)
    }
    el.addEventListener('beforeinput', before)
    return () => el.removeEventListener('beforeinput', before)
  }, [field])

  // The new text puts the caret at the end. Back to where the typing goes on.
  useLayoutEffect(() => {
    if (caret.current === null) return
    field.current?.setSelectionRange(caret.current, caret.current)
    caret.current = null
  }, [field, value])

  // As many lines as the text needs, also when the page gets narrower.
  const [lines, setLines] = useState(1)
  useLayoutEffect(() => {
    const el = field.current
    if (!el) return
    const count = () => {
      el.style.height = '0'
      setLines(Math.max(1, Math.round(el.scrollHeight / parseFloat(getComputedStyle(el).lineHeight))))
      el.style.height = ''
    }
    count()
    void document.fonts.ready.then(count)
    const width = new ResizeObserver(count)
    width.observe(el.parentElement!)
    return () => width.disconnect()
  }, [field, value])

  const write = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const { value: now, selectionStart } = e.target
    const whole = (e.nativeEvent as InputEvent).inputType === 'insertCompositionText'
    const made = whole && !isComputer() && typesTelex() ? telexAfter(value, now, selectionStart) : null
    if (made) caret.current = made.caret
    onChange(made ? made.text : now.replace(/\s*\n\s*/g, ' '))
  }

  return (
    <div className="writing lines" data-rows={rows} style={{ '--lines': Math.max(rows, lines) } as CSSProperties}>
      {hint && !value && <p className="small pencil hint">{hint}</p>}
      <textarea ref={field} rows={1} value={value} onChange={write} lang="vi" autoCapitalize="off" autoCorrect="off" {...NO_AUTOFILL} spellCheck={false} enterKeyHint="go" aria-label={label} />
    </div>
  )
}
