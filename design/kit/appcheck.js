// Measures the running app: is every printed or written line in its box? Open app.html to run it.
// Glued-in things may lie freely, so whatever is inside them is left out.
const GLUED = '.note, .slip, .slips, .patch, .label, .num, .tonebox, .handbox, .tabs, .message, dialog, .button, .staff, .icon, .person, .notebutton, .choice'
const FITS = '.button, .check, .person, .tonebox, .notebutton'
const ASCENT = { print: 1.0, hand: 1.33 }

window.appcheck = async (route, width, height = 844) => {
  const f = document.createElement('iframe')
  f.style.cssText = `position:absolute;left:0;top:0;width:${width}px;height:${height}px;border:0;visibility:hidden`
  f.src = `/#${route}`
  document.body.append(f)
  await new Promise((r) => (f.onload = r))
  const d = f.contentDocument
  const w = f.contentWindow
  for (let i = 0; i < 40 && !d.querySelector('main .col'); i++) await new Promise((r) => setTimeout(r, 50))
  await d.fonts.ready
  await new Promise((r) => setTimeout(r, 200))
  const bad = []
  let count = 0
  const near = (v) => {
    const m = ((v % 24) + 24) % 24
    return Math.min(m, 24 - m)
  }
  for (const page of d.querySelectorAll('.sheet')) {
    if (!page.offsetWidth) continue
    const o = page.getBoundingClientRect()
    // On a page that is longer than the window, the buttons at the bottom follow the window and not the grid.
    const floats = d.documentElement.scrollHeight > w.innerHeight + 1
    const walk = d.createTreeWalker(page, w.NodeFilter.SHOW_TEXT)
    while (walk.nextNode()) {
      const t = walk.currentNode
      const e = t.parentElement
      if (!t.textContent.trim() || e.closest(GLUED) || (floats && e.closest('.run .foot'))) continue
      const s = w.getComputedStyle(e)
      if (s.visibility === 'hidden') continue
      const size = parseFloat(s.fontSize)
      const hand = s.fontFamily.includes('Playwrite')
      const range = d.createRange()
      range.selectNodeContents(t)
      const rects = [...range.getClientRects()].filter((r) => r.width > 1)
      if (!rects.length) continue
      count++
      const name = `${route} @${width} „${t.textContent.trim().slice(0, 30)}“`
      const off = rects.map((r) => near(r.top - o.top + (hand ? ASCENT.hand : ASCENT.print) * size - (hand ? 0 : 20)))
      if (Math.max(...off) > 1) bad.push(`${name}: line off by ${Math.max(...off).toFixed(1)} px`)
      const left = rects[0].left - o.left
      const block = e.closest('p, h1, h2, li, dt, dd') ?? e
      if (block.firstChild === t && s.textAlign !== 'center' && !e.closest('.between > :last-child:not(:first-child), .pair .link, .check') && near(left) > 1) bad.push(`${name}: left off by ${near(left).toFixed(1)} px`)
      if (Math.max(...rects.map((r) => r.right)) > o.right - 10) bad.push(`${name}: runs off the page`)
    }
    for (const b of page.querySelectorAll('.button, .handbox, .iconbutton button, .tonebox, .choice, .five, .tickbox')) {
      const r = b.getBoundingClientRect()
      // The fixed button at the bottom follows the screen, not the page.
      if (!r.width || b.closest('.run .foot')) continue
      count++
      const v = [r.left - o.left, r.top - o.top, r.width, r.height].map(near)
      if (Math.max(...v) > 1.2) bad.push(`${route} @${width} [${b.textContent.trim().slice(0, 20)}]: box ${[r.left - o.left, r.top - o.top, r.width, r.height].map((x) => (x / 24).toFixed(2)).join(' ')}`)
    }
    // Whatever is drawn with the pen needs its line, and a line under a number has to be as long as the number.
    for (const b of page.querySelectorAll('.button.second, .tools, .iconbutton button, .handbox, .choice, .tickbox, .tonebox')) {
      if (!b.getBoundingClientRect().width) continue
      count++
      const line = w.getComputedStyle(b, '::before')
      if (line.borderTopStyle === 'none' || parseFloat(line.borderTopWidth) < 1) bad.push(`${route} @${width} [${b.textContent.trim().slice(0, 20)}]: has no frame`)
    }
    for (const e of page.querySelectorAll('.score')) {
      const words = d.createRange()
      words.selectNodeContents(e)
      const long = parseFloat(w.getComputedStyle(e, '::after').width)
      if (long < words.getBoundingClientRect().width - 1) bad.push(`${route} @${width}: the line under "${e.textContent.trim()}" is ${Math.round(words.getBoundingClientRect().width - long)} px too short`)
    }
    // Words that have to fit into a drawn thing, in both languages.
    for (const b of [...page.querySelectorAll(FITS), ...d.querySelectorAll('.tabs > a:not(.cover-label), .tabs .more a')]) {
      const box = b.getBoundingClientRect()
      const inside = d.createTreeWalker(b, w.NodeFilter.SHOW_TEXT)
      const rects = []
      while (inside.nextNode()) {
        const words = d.createRange()
        words.selectNodeContents(inside.currentNode)
        rects.push(...[...words.getClientRects()].filter((r) => r.width > 1))
      }
      if (!box.width || !rects.length) continue
      count++
      const out = Math.max(...rects.map((r) => Math.max(r.right - box.right, box.left - r.left)))
      const name = `${route} @${width} [${b.textContent.trim().slice(0, 30)}]`
      // Between a word and the line around it, a little paper has to show.
      if (out > (b.matches('.person') ? -3 : 0.5)) bad.push(`${name}: ${out.toFixed(1)} px too wide, or too close to the edge`)
      else if (b.matches('.button, .notebutton') && b.scrollHeight > b.clientHeight + 2) bad.push(`${name}: does not fit into its lines`)
    }
    // A list of four meanings may end in dots, a sentence may not.
    if (route !== '/tones/pairs') for (const e of page.querySelectorAll('.row .small, .row .head')) if (e.scrollWidth > e.clientWidth + 1) bad.push(`${route} @${width}: "${e.textContent.trim()}" is cut off`)
    // Small words under signs and boxes side by side must not touch.
    const small = [...page.querySelectorAll('.iconbutton > .small, .slot > .small')].map((e) => {
      const words = d.createRange()
      words.selectNodeContents(e)
      return { text: e.textContent, r: words.getBoundingClientRect() }
    })
    small.slice(1).forEach(({ text, r }, i) => {
      const last = small[i].r
      if (r.width && last.width && Math.abs(r.top - last.top) < 4 && r.left - last.right < 3) bad.push(`${route} @${width}: "${small[i].text}" and "${text}" touch`)
    })
    // On a phone the paper goes on under the tabs. What shows above them has to be whole boxes, and nothing may come after the paper.
    const under = width < 800 ? page.ownerDocument.querySelector('.tabs').getBoundingClientRect().height : 0
    const high = page.getBoundingClientRect().height - under
    if (near(high) > 1) bad.push(`${route} @${width}: page is ${(high / 24).toFixed(2)} boxes high`)
    const rest = page.ownerDocument.documentElement.scrollHeight - page.getBoundingClientRect().bottom - page.ownerDocument.defaultView.scrollY
    if (under && Math.abs(rest) > 1) bad.push(`${route} @${width}: ${rest.toFixed(1)} px after the end of the page`)
    if (page.scrollWidth > page.clientWidth + 1) bad.push(`${route} @${width}: page is ${page.scrollWidth - page.clientWidth} px too wide`)
  }
  f.remove()
  return { route, width, count, bad }
}
