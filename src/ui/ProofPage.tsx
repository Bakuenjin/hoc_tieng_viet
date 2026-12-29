import { useMemo, useState } from 'react'
import { CHAPTERS } from '../content/index'
import type { Chapter, Voice } from '../content/types'
import { update, useProgress } from '../lib/store'
import { Icon } from './icons'
import { Sound, Vi } from './Vi'

interface Row {
  vi: string
  en: string
  where?: string
  voices: Voice[]
}

function rows(c: Chapter): { title: string; list: Row[] }[] {
  const both: Voice[] = ['m', 'f']
  return [
    { title: 'Words', list: c.rounds.flatMap((r) => r.words.map((w) => ({ vi: w.vi, en: w.en, voices: both }))) },
    ...c.story.scenes.map((s, i) => ({ title: `Text${s.title ? `: ${s.title}` : c.story.scenes.length > 1 ? ` ${i + 1}` : ''}`, list: s.lines.map((l) => ({ vi: l.vi, en: l.en, where: l.who, voices: [l.voice] })) })),
    { title: 'Final check', list: c.finals.map((f) => ({ vi: f.vi, en: f.en, where: f.ask, voices: [f.voice] })) },
    ...c.rounds.map((r) => ({ title: `Practice: ${r.pattern.title}`, list: r.pattern.items.map((i) => ({ vi: i.vi, en: i.en, where: i.ask, voices: [i.voice] })) })),
    { title: 'Tone pairs', list: c.tonePairs.flat().map((w) => ({ vi: w.vi, en: w.en, voices: both })) },
  ]
}

/** For native speakers: read and hear everything, mark what is wrong, copy the notes. */
export function ProofPage() {
  const p = useProgress()
  const [copied, setCopied] = useState(false)
  const all = useMemo(() => CHAPTERS.map((c) => ({ chapter: c, groups: rows(c) })), [])
  const flags = Object.entries(p.flags)
  const toggle = (key: string, text: string) =>
    update((q) => {
      const next = { ...q.flags }
      if (next[key]) delete next[key]
      else next[key] = { text, note: '' }
      return { ...q, flags: next }
    })
  const copy = async () => {
    const text = flags.map(([key, f]) => `- ${f.text} (${key.split('|')[0]})${f.note ? `: ${f.note}` : ''}`).join('\n')
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="page proof">
      <h1>Check the sentences</h1>
      <p>Mark everything that is wrong, sounds unnatural or is pronounced badly. A short note helps, but is optional.</p>
      <p className="hint" lang="vi">Đánh dấu những câu sai, không tự nhiên hoặc phát âm chưa đúng.</p>
      <div className="tools sticky">
        <span>{flags.length} marked</span>
        <button type="button" className="button quiet" disabled={!flags.length} onClick={() => void copy()}>{copied ? 'Copied' : 'Copy the notes'}</button>
      </div>
      {all.map(({ chapter, groups }) => (
        <section key={chapter.id}>
          <h2>{chapter.title}</h2>
          {groups.map((g) => (
            <details key={g.title}>
              <summary>{g.title} <small>{g.list.length}</small></summary>
              <ul>
                {g.list.map((r, i) => {
                  const key = `${chapter.id} ${g.title}|${r.vi}`
                  const flag = p.flags[key]
                  return (
                    <li key={i} className={flag ? 'flagged' : ''}>
                      <div className="sounds">{r.voices.map((v) => <Sound key={v} text={r.vi} voice={v} />)}</div>
                      <div>
                        <p className="sentence small"><Vi>{r.vi}</Vi></p>
                        <p className="english">{r.where && `${r.where}: `}{r.en}</p>
                        {flag && <input className="field wide" placeholder="What would be better?" value={flag.note} onChange={(e) => update((q) => ({ ...q, flags: { ...q.flags, [key]: { ...flag, note: e.target.value } } }))} aria-label={`Note on ${r.vi}`} />}
                      </div>
                      <button type="button" className="iconbutton" aria-pressed={!!flag} aria-label={`Mark ${r.vi}`} title="Mark" onClick={() => toggle(key, r.vi)}><Icon name="flag" size={20} /></button>
                    </li>
                  )
                })}
              </ul>
            </details>
          ))}
        </section>
      ))}
    </div>
  )
}
