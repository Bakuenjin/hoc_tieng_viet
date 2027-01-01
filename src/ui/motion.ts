// Movements that depend on where things stand. Everything else moves in styles.css. All of it is a pen, paper or a hand.
import type { Stroke } from '../lib/redpen'
import { moves, sound } from '../lib/sounds'

const OUT = 'cubic-bezier(.2,.7,.3,1)'
const INOUT = 'cubic-bezier(.5,0,.2,1)'

/** Afterwards everything looks as styles.css says, so nothing can get stuck half way. */
const go = (node: Element, frames: Keyframe[], start: number, duration: number, easing = OUT) => node.animate(frames, { delay: start, duration, easing, fill: 'backwards' })

/** A line that is being drawn. Its path has the length 1. */
const draw = (path: Element | null, start: number, ms: number, easing = OUT) =>
  path &&
  go(
    path,
    [
      { strokeDasharray: '1 2', strokeDashoffset: 1, opacity: 0 },
      { strokeDasharray: '1 2', strokeDashoffset: 0.97, opacity: 1, offset: 0.03 },
      { strokeDasharray: '1 2', strokeDashoffset: 0, opacity: 1 },
    ],
    start,
    ms,
    easing,
  )

const HIDDEN = { clipPath: 'inset(-20% 100% -40% -10%)' }
const WRITTEN = { clipPath: 'inset(-20% -10% -40% -10%)' }

/** The red pen corrects a written sentence, stroke by stroke. What it adds stands above the line, so the other words stay where they are. */
export function correctByHand(p: HTMLElement, strokes: Stroke[]) {
  if (!strokes.length) return
  if (!moves()) return void sound.wrong()
  const nodes = [...p.querySelectorAll<HTMLElement>(':scope > .w, :scope > .over')]
  const ink = getComputedStyle(p).color
  for (const s of strokes) {
    const word = nodes[s.at]
    const text = word.querySelector(':scope > span')!
    if (s.do === 'strike') {
      draw(word.querySelector('.pen path'), s.start, s.ms)
      go(word, [{ color: ink }, { color: getComputedStyle(word).color }], s.start, s.ms, 'linear')
      sound.wrong(s.start, s.ms)
    }
    if (s.do === 'write') {
      const lead = Math.min(70, s.ms * 0.3)
      draw(word.querySelector('.hook path'), s.start, lead)
      go(text, [HIDDEN, WRITTEN], s.start + lead, s.ms - lead, 'linear')
      sound.stroke(s.start, lead, 0.7)
      sound.write(s.start + lead, s.ms - lead, s.letters)
    }
    if (s.do === 'travel') {
      travel(text, nodes[s.from].getBoundingClientRect(), s.start, s.ms)
      draw(p.querySelector('.arc path'), s.start, s.ms, INOUT)
      draw(word.querySelector('.hook path'), s.start + s.ms, 80)
      sound.stroke(s.start, s.ms, 0.95)
      sound.stroke(s.start + s.ms, 70, 0.7)
    }
    if (s.do === 'ring') {
      draw(word.querySelector('.ringed path'), s.start, s.ms, INOUT)
      sound.stroke(s.start, s.ms, 0.9)
    }
    if (s.do === 'accent') {
      word.querySelectorAll('.is').forEach((n) => go(n, [{ opacity: 0 }, { opacity: 1 }], s.start, s.ms, 'linear'))
      word.querySelectorAll('.was').forEach((n) => go(n, [{ color: ink }, { color: getComputedStyle(n).color }], s.start, s.ms, 'linear'))
      sound.stroke(s.start, Math.min(70, s.ms), 1)
    }
  }
}

/** The red word flies in an arc from where the learner put it to where it belongs. */
function travel(node: Element, from: DOMRect, start: number, ms: number) {
  const to = node.getBoundingClientRect()
  const [dx, dy] = [from.left + from.width / 2 - to.left - to.width / 2, from.top + from.height / 2 - to.top - to.height / 2]
  const high = Math.min(20, 8 + Math.abs(dx) / 8)
  const frames = Array.from({ length: 13 }, (_, i): Keyframe => {
    const t = i / 12
    return { opacity: 1, transform: `translate(${dx * (1 - t)}px, ${dy * (1 - t) - 4 * high * t * (1 - t)}px) rotate(${-5 * Math.sin(Math.PI * t)}deg)` }
  })
  if (start) node.animate([{ opacity: 0 }, { opacity: 0 }], { duration: start })
  node.animate(frames, { delay: start, duration: ms, easing: INOUT })
}

/** Where a slip lies, and how crooked. */
export interface Lying {
  rect: DOMRect
  angle: number
}

export function lying(node: HTMLElement): Lying {
  const { a, b } = new DOMMatrix(getComputedStyle(node).transform)
  return { rect: node.getBoundingClientRect(), angle: (Math.atan2(b, a) * 180) / Math.PI }
}

/** Fast at first, then it settles. One movement from start to end: whatever changes its mind on the way looks shaky. */
const SETTLE = 'cubic-bezier(.22,.75,.25,1)'

/** A slip of paper is picked up, flies, and lands. `from` is where it lay before. `dropped`: it was in the hand already. */
export function fly(node: HTMLElement, from: Lying, dropped = false) {
  if (!dropped) sound.lift()
  if (!moves()) return void sound.land(0)
  const to = lying(node)
  const dx = from.rect.left + from.rect.width / 2 - to.rect.left - to.rect.width / 2
  const dy = from.rect.top + from.rect.height / 2 - to.rect.top - to.rect.height / 2
  // A longer way takes a little longer.
  const ms = Math.min(280, 170 + Math.hypot(dx, dy) * 0.3)
  node.style.zIndex = '3'
  // Position and angle are properties of their own, so the slip keeps the transform it lies there with.
  node.animate([{ translate: `${dx}px ${dy}px`, rotate: `${from.angle - to.angle}deg` }, { translate: '0px 0px', rotate: '0deg' }], { duration: ms, easing: SETTLE }).onfinish = () => (node.style.zIndex = '')
  // In the hand it is a little nearer. The shadow is a layer of its own, that is smoother than changing it.
  const start = dropped ? 0 : 0.3
  node.animate([...(dropped ? [] : [{ scale: 1 }]), { scale: 1.04, offset: start }, { scale: 1 }], { duration: ms, easing: 'ease-in-out' })
  node.animate([...(dropped ? [] : [{ opacity: 0 }]), { opacity: 1, offset: start }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out', pseudoElement: '::before' })
  sound.land(ms * 0.72)
}

/** The others close the gap. */
export function closeUp(before: Map<HTMLElement, DOMRect>) {
  if (!moves()) return
  before.forEach((a, n) => {
    // It may still be on its way from the last time.
    for (const old of n.getAnimations()) if (old.id === 'shift') old.cancel()
    const b = n.getBoundingClientRect()
    const [dx, dy] = [a.left + a.width / 2 - b.left - b.width / 2, a.top - b.top]
    if (dx || dy) n.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], { id: 'shift', duration: 180, easing: SETTLE })
  })
}
