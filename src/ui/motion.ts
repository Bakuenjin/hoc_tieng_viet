// Movements that depend on where things stand. Everything else moves in styles.css. All of it is a pen, paper or a hand.
import type { Marked, Stroke } from '../lib/redpen'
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

/** The red pen corrects a written sentence, stroke by stroke, and the other words make room for what it adds. */
export function correctByHand(p: HTMLElement, words: Marked[], strokes: Stroke[]) {
  if (!strokes.length) return
  if (!moves()) return void sound.wrong()
  const nodes = [...p.querySelectorAll<HTMLElement>(':scope > .w')]
  const adds = strokes.filter((s) => s.do === 'write' || s.do === 'travel')
  const rects = () => nodes.map((n) => n.getBoundingClientRect())

  // Where every word stands before, between and after the additions.
  adds.forEach((s) => (nodes[s.at].style.display = 'none'))
  const steps = [rects()]
  adds.forEach((s) => {
    nodes[s.at].style.display = ''
    steps.push(rects())
  })
  const last = steps[steps.length - 1]
  const room = adds.map((s, i) => Math.min(150, (adds[i + 1]?.start ?? Infinity) - s.start))
  const end = adds.length ? adds[adds.length - 1].start + room[room.length - 1] : 0
  nodes.forEach((n, i) => {
    if (adds.some((s) => s.at === i)) return
    const off = steps.map((r) => `translate(${r[i].left - last[i].left}px, ${r[i].top - last[i].top}px)`)
    if (new Set(off).size === 1) return
    const frames: Keyframe[] = [{ transform: off[0], offset: 0 }]
    adds.forEach((s, k) => frames.push({ transform: off[k], offset: s.start / end, easing: INOUT }, { transform: off[k + 1], offset: Math.min(1, (s.start + room[k]) / end) }))
    go(n, frames, 0, end, 'linear')
  })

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
      const k = adds.indexOf(s)
      travel(p, words[s.at].text, steps[k][s.from], steps[k + 1][s.at], s.start, s.ms)
      go(text, [{ opacity: 0 }, { opacity: 0 }], s.start, s.ms)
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

/** A copy of the word flies in an arc from the wrong place to the right one. */
function travel(p: HTMLElement, text: string, from: DOMRect, to: DOMRect, start: number, ms: number) {
  const o = p.getBoundingClientRect()
  const [ax, ay, bx, by] = [from.left - o.left, from.top - o.top, to.left - o.left, to.top - o.top]
  const high = Math.min(34, 14 + Math.abs(ax - bx) / 5)
  const ghost = document.createElement('span')
  ghost.className = 'w ghost'
  ghost.setAttribute('aria-hidden', 'true')
  ghost.append(Object.assign(document.createElement('span'), { textContent: text }))
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'trail')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  const mid = from.width / 2
  path.setAttribute('pathLength', '1')
  path.setAttribute('d', `M${ax + mid} ${ay + 14}Q${(ax + bx) / 2 + mid} ${Math.min(ay, by) + 14 - 2 * high} ${bx + mid} ${by + 14}`)
  svg.append(path)
  p.append(svg, ghost)
  const frames = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12
    return { transform: `translate(${ax + (bx - ax) * t}px, ${ay + (by - ay) * t - 4 * high * t * (1 - t)}px) rotate(${-5 * Math.sin(Math.PI * t)}deg)` }
  })
  if (start) ghost.animate([{ opacity: 0 }, { opacity: 0 }], { duration: start })
  go(ghost, frames, start, ms, INOUT).onfinish = () => ghost.remove()
  draw(path, start, ms, INOUT)
  svg.animate([{ opacity: 1 }, { opacity: 0 }], { delay: start + ms, duration: 160, fill: 'forwards' }).onfinish = () => svg.remove()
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
