import { useState } from 'react'
import { CHAPTERS, chapterWords, wordVoice } from '../content/index'
import { isHeld, isSecure, type Progress } from '../lib/progress'
import { useProgress } from '../lib/store'
import { plain } from '../lib/vi'
import { Rich, Sound, Vi } from './Vi'

type State = 'holds' | 'learned' | 'started' | 'new'
const LABEL: Record<State, string> = { holds: 'Holds', learned: 'Learned', started: 'Started', new: 'New' }
const stateOf = (p: Progress, vi: string): State => (isHeld(p, vi) ? 'holds' : isSecure(p, vi) ? 'learned' : p.words[vi]?.seen ? 'started' : 'new')

export function WordsPage() {
  const p = useProgress()
  const [query, setQuery] = useState('')
  const q = plain(query)
  const learned = Object.values(p.words).some((w) => w.secureOn)
  return (
    <div className="page">
      <div className="pagehead">
        <h1>Words</h1>
        {learned && <a className="button quiet" href="#/review">Practise</a>}
      </div>
      <input className="field wide search" type="search" placeholder="Search in English or Vietnamese" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search words" />
      {CHAPTERS.map((c) => {
        const list = chapterWords(c).filter((w) => !q || plain(w.vi).includes(q) || w.en.toLowerCase().includes(query.trim().toLowerCase()))
        return (
          list.length > 0 && (
            <section key={c.id}>
              <h2>{c.title}</h2>
              <ul className="wordlist">
                {list.map((w) => {
                  const s = stateOf(p, w.vi)
                  return (
                    <li key={w.vi}>
                      <Sound text={w.vi} voice={wordVoice(w)} label={`Play ${w.vi}`} />
                      <p className="sentence small"><Vi tones>{w.vi}</Vi></p>
                      <div>
                        <p>{w.en}</p>
                        {w.note && <p className="english"><Rich>{w.note}</Rich></p>}
                      </div>
                      <span className={`state ${s}`}>{LABEL[s]}</span>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        )
      })}
      <p className="hint">"Learned" means recalled twice in a row. "Holds" means you still knew it on another day.</p>
    </div>
  )
}
