// Measures whether everything written really sits in the boxes. Open check.html to run it on all boards.
window.gridcheck = async (names) => {
  const M = { lex: [1.0, .25], hand: [1.743, .769] }, out = {}
  for (const n of names) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:absolute;left:0;top:0;width:1400px;height:1000px;border:0;visibility:hidden'
    f.src = `../boards/${n}.html`; document.body.append(f); await new Promise((r) => (f.onload = r)); const d = f.contentDocument; await d.fonts.ready; await new Promise(r => setTimeout(r, 150))
    const bad = []; let count = 0
    for (const page of d.querySelectorAll('[data-ink=page]')) {
      const o = page.getBoundingClientRect(), off = (v) => { const m = ((v % 24) + 24) % 24; return Math.min(m, 24 - m) }
      for (const e of page.querySelectorAll('[data-ink]')) {
        const k = e.dataset.ink, r = e.getBoundingClientRect(), name = `${k}: ${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 28)}`
        count++
        if (k === 'box') { const v = [r.left - o.left, r.top - o.top].map(off); if (Math.max(...v) > .6 || off(r.width) > 1.1 || off(r.height) > 1.1) bad.push(name + ' box ' + [r.left - o.left, r.top - o.top, r.width, r.height].map((x) => (x / 24).toFixed(2))) ; continue }
        if (k === 'tap') { if (Math.max(off(r.left - o.left + 12), off(r.top - o.top + 12)) > .6) bad.push(name + ' tap'); continue }
        // text: baseline of the first line, and nothing wider or taller than its boxes
        const s = f.contentWindow.getComputedStyle(e), size = parseFloat(s.fontSize), L = parseFloat(s.lineHeight), isHand = s.fontFamily.includes('Playwrite') && k.startsWith('hand'), [a, b] = isHand ? M.hand : M.lex
        const base = r.top - o.top + (L - (a + b) * size) / 2 + a * size, want = isHand ? 0 : 20, m = ((base - want) % 24 + 24) % 24
        if (Math.min(m, 24 - m) > .7) bad.push(`${name} baseline ${(base / 24).toFixed(2)}`)
        if (off(r.left - o.left) > .6) bad.push(name + ' left ' + (r.left - o.left))
        const range = d.createRange(); range.selectNodeContents(e); const rr = range.getBoundingClientRect(); if (rr.width > r.width + 11) bad.push(`${name} too wide ${Math.round(rr.width)} > ${Math.round(r.width)}`)
        const lines = Math.round(e.scrollHeight / L), rows = Math.round(r.height / 24); if (e.scrollHeight > r.height + 30) bad.push(`${name} too tall ${e.scrollHeight} > ${r.height}`)
      }
      if (page.scrollHeight > page.clientHeight + 1) bad.push(`page overflows ${page.scrollHeight} > ${page.clientHeight}`)
    }
    out[n] = bad.length ? bad : `ok (${count})`; f.remove()
  }
  return out
}
