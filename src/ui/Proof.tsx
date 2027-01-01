import { useMemo, useState } from 'react'
import { CHAPTERS } from '../content/index'
import type { Chapter, Voice } from '../content/types'
import { NO_AUTOFILL } from '../lib/autofill'
import { tr } from '../lib/lang'
import { TONE_SETS } from '../lib/session'
import { update, useProgress } from '../lib/store'
import { Back, Button, Listen, Section, Tap, Title } from './kit'

interface Line {
  vi: string
  en: string
  voices: Voice[]
}
const BOTH: Voice[] = ['m', 'f']

function groups(c: Chapter): { title: string; list: Line[] }[] {
  return [
    { title: tr('Words'), list: c.rounds.flatMap((r) => r.words.map((w) => ({ vi: w.vi, en: w.en, voices: BOTH }))) },
    ...c.story.scenes.map((s) => ({ title: tr('Text: {0}', s.title ?? c.story.title), list: s.lines.map((l) => ({ vi: l.vi, en: `${l.who}: ${l.en}`, voices: [l.voice] })) })),
    { title: tr('Test'), list: c.finals.map((f) => ({ vi: f.vi, en: `${f.ask}: ${f.en}`, voices: [f.voice] })) },
    ...c.rounds.map((r) => ({ title: r.pattern.title, list: r.pattern.items.map((i) => ({ vi: i.vi, en: `${i.ask} ${i.en}`, voices: [i.voice] })) })),
  ]
}

/** For native speakers: hear everything, cross out what is wrong, copy the notes. */
export function ProofPage() {
  const p = useProgress()
  const [open, setOpen] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const all = useMemo(
    () => [...CHAPTERS.flatMap((c) => groups(c).map((g) => ({ ...g, id: `${c.title}, ${g.title}`, chapter: c.title }))), { id: 'Close pairs', title: tr('Close pairs'), chapter: tr('Tones'), list: TONE_SETS.flat().map((w) => ({ vi: w.vi, en: w.en, voices: BOTH })) }],
    [],
  )
  const flags = Object.entries(p.flags)
  const mark = (key: string, text: string) =>
    update((q) => {
      const next = { ...q.flags }
      if (next[key]) delete next[key]
      else next[key] = { text, note: '' }
      return { ...q, flags: next }
    })
  const copy = async () => {
    await navigator.clipboard.writeText(flags.map(([key, f]) => `- ${f.text} (${key.split('|')[0]})${f.note ? `: ${f.note}` : ''}`).join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <>
      <Back href="#/settings">{tr('Settings')}</Back>
      <Title sub={tr('Cross out what is wrong or sounds unnatural. A short note helps.')}>{tr('Check it')}</Title>
      <p className="text pencil g1" lang="vi">
        Đánh dấu những câu sai, không tự nhiên hoặc phát âm chưa đúng.
      </p>
      <div className="g1">
        <Button kind="second" w={9} disabled={!flags.length} onClick={() => void copy()}>
          {copied ? tr('Copied') : tr(flags.length === 1 ? 'Copy {0} note' : 'Copy {0} notes', flags.length)}
        </Button>
      </div>
      {all.map((g, i) => (
        <div key={g.id}>
          {(i === 0 || all[i - 1].chapter !== g.chapter) && <Section title={g.chapter} />}
          <div className="row">
            <button type="button" className="openrow" aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? null : g.id)}>
              <span className="head">{g.title}</span>
              <span className="small pencil">{tr('{0} lines', g.list.length)}</span>
            </button>
          </div>
          {open === g.id &&
            g.list.map((l, n) => {
              const key = `${g.id}|${l.vi}`
              const flag = p.flags[key]
              return (
                <div key={n} className="said g1">
                  <span className="margin">
                    <span className={flag ? 'red' : 'faint'}>
                      <Tap icon="wrong" label={tr(flag ? 'Marked: {0}' : 'Mark {0}', l.vi)} onClick={() => mark(key, l.vi)} />
                    </span>
                  </span>
                  <div className="between">
                    <p className="text strong vi" lang="vi">
                      {l.vi}
                    </p>
                    <span className="taps">
                      {l.voices.map((v) => (
                        <Listen key={v} text={l.vi} voice={v} />
                      ))}
                    </span>
                  </div>
                  <p className="small pencil">{l.en}</p>
                  {flag && (
                    <div className="writing">
                      <input className="writeline" value={flag.note} onChange={(e) => update((q) => ({ ...q, flags: { ...q.flags, [key]: { ...flag, note: e.target.value } } }))} aria-label={tr('What would be better than {0}', l.vi)} {...NO_AUTOFILL} />
                    </div>
                  )}
                </div>
              )
            })}
        </div>
      ))}
    </>
  )
}
