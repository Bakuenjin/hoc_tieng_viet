import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { fromVietnameseKeyboard, telex } from '../lib/telex'

/** Phones and tablets have their own Vietnamese keyboard, one switch away. Laptops usually do not. */
const isComputer = () => matchMedia('(hover: hover) and (pointer: fine)').matches

/** Set once letters arrive that only a Vietnamese keyboard writes. From then on, that keyboard does the work. */
let hasOwnKeyboard = false

export const typesTelex = () => isComputer() && !hasOwnKeyboard

/** A line to write Vietnamese on. On a computer, plain keys become Vietnamese letters: aa is â, as is á. */
export function ViInput({ field, value, onChange, label }: { field: RefObject<HTMLInputElement | null>; value: string; onChange: (v: string) => void; label: string }) {
  const caret = useRef<number | null>(null)
  const change = useRef(onChange)
  change.current = onChange

  useEffect(() => {
    const el = field.current
    if (!el || !isComputer()) return
    const before = (e: InputEvent) => {
      if (e.data && fromVietnameseKeyboard(e.data)) hasOwnKeyboard = true
      if (hasOwnKeyboard || e.isComposing || e.inputType !== 'insertText' || !e.data || el.selectionStart !== el.selectionEnd) return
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

  return <input ref={field} className="writeline" value={value} onChange={(e) => onChange(e.target.value)} lang="vi" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="go" aria-label={label} />
}
