import { useState } from 'react'
import { ALL_WORDS, CHAPTERS } from '../content/index'
import type { Chapter } from '../content/types'
import { chapterGate, dueWords, isHeld, isSecure, nextStep, steps, type Step, type StepKind } from '../lib/progress'
import { useProgress } from '../lib/store'
import { TONES } from '../lib/vi'
import { Icon } from './icons'
import { TONE_NAMES, ToneCurve, Vi } from './Vi'

const KIND: Record<StepKind, string> = { toneIntro: 'Tones', words: 'Words', pattern: 'Grammar', tones: 'Tones', story: 'Text', final: 'Check' }

export function Learn() {
  const p = useProgress()
  const active = CHAPTERS.findIndex((c, i) => chapterGate(p, i).open && !p.finals[c.id]?.passed)
  const [shown, setShown] = useState(active < 0 ? CHAPTERS.length - 1 : active)
  const due = dueWords(p, new Date()).length
  const chapter = CHAPTERS[active]
  const next = chapter && nextStep(p, chapter)
  const waiting = CHAPTERS.map((_, i) => chapterGate(p, i)).find((g) => !g.open)
  const started = Object.keys(p.words).length > 0 || p.toneIntro

  return (
    <div className="learn">
      <section className="now">
        {next ? (
          <>
            <p className="kicker">{started ? 'Continue' : 'Start here'}</p>
            <h1>{next.title}</h1>
            <p>{started ? `${KIND[next.kind]} · ${next.detail}` : 'Northern Vietnamese from zero. No account, nothing to set up: your progress stays in this browser.'}</p>
            <a className="button main" href={next.path}>{started ? 'Continue' : 'Start'}</a>
          </>
        ) : (
          <>
            <p className="kicker">For today</p>
            <h1>{due ? `${due} ${due === 1 ? 'word' : 'words'} to review` : waiting ? 'Done for today' : 'You finished all chapters'}</h1>
            <p>{waiting ? `${waiting.reason}.` : 'Short reviews keep your words alive.'}{waiting && !due && ' Come back tomorrow.'}</p>
            {due > 0 && <a className="button main" href="#/review">Review</a>}
          </>
        )}
      </section>

      {started && (
        <aside className="side">
          <a className={`review ${due ? 'due' : ''}`} href="#/review">
            <strong>{due || 'No'}</strong>
            <span>{due === 1 ? 'word to review' : 'words to review'}</span>
            <small>{due ? 'A few minutes' : 'Practise anyway'}</small>
          </a>
          <Knowledge />
        </aside>
      )}

      <section className="chapters">
        {CHAPTERS.map((c, i) => (
          <ChapterCard key={c.id} chapter={c} index={i} open={shown === i} onToggle={() => setShown(shown === i ? -1 : i)} />
        ))}
      </section>
    </div>
  )
}

/** Real progress only: words that last, patterns that work, tones that are heard. */
function Knowledge() {
  const p = useProgress()
  const secure = ALL_WORDS.filter((w) => isSecure(p, w.vi)).length
  const held = ALL_WORDS.filter((w) => isHeld(p, w.vi)).length
  const rounds = CHAPTERS.flatMap((c) => c.rounds)
  const heard = TONES.filter((t) => p.tones[t]?.total)
  return (
    <div className="know">
      <h2>What you can do</h2>
      <dl>
        <div><dt>Words learned</dt><dd>{secure}</dd></div>
        <div><dt>Still there on another day</dt><dd>{held}</dd></div>
        <div><dt>Grammar that works in new sentences</dt><dd>{rounds.filter((r) => p.patterns[r.id]?.passed).length} of {rounds.length}</dd></div>
      </dl>
      {heard.length > 0 && (
        <>
          <h3>Tones you hear correctly</h3>
          <ul className="tonestats">
            {heard.map((t) => {
              const { right, total } = p.tones[t]!
              return (
                <li key={t}>
                  <ToneCurve tone={t} />
                  <span lang="vi">{TONE_NAMES[t]}</span>
                  <b>{right} of {total}</b>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}

function ChapterCard({ chapter, index, open, onToggle }: { chapter: Chapter; index: number; open: boolean; onToggle: () => void }) {
  const p = useProgress()
  const gate = chapterGate(p, index)
  const passed = p.finals[chapter.id]?.passed
  const list = steps(p, chapter)
  const next = nextStep(p, chapter)
  return (
    <article className={`chapter ${gate.open ? '' : 'locked'}`}>
      <button type="button" className="chapterhead" aria-expanded={open} onClick={onToggle}>
        <span className="number">{index + 1}</span>
        <span>
          <span className="chaptertitle">{chapter.title}</span>
          <Vi className="subtitle">{chapter.viTitle}</Vi>
        </span>
        <span className="chapterstate">{passed ? <><Icon name="check" size={18} /> Done</> : !gate.open ? <Icon name="lock" size={18} /> : `${list.filter((s) => s.done).length} of ${list.length}`}</span>
      </button>
      {open && (
        <div className="chapterbody">
          {!gate.open && <p className="gate">{gate.reason}. Know this already? Take its final check below.</p>}
          <ul className="goals">{chapter.goals.map((g) => <li key={g}>{g}</li>)}</ul>
          <ol className="path">
            {list.map((s) => (
              <StepRow key={s.path} step={s} locked={!gate.open && s.kind !== 'final'} next={gate.open && s.path === next?.path} shortcut={s.kind === 'final' && !passed && s.path !== next?.path} />
            ))}
          </ol>
        </div>
      )}
    </article>
  )
}

function StepRow({ step, locked, next, shortcut }: { step: Step; locked: boolean; next: boolean; shortcut: boolean }) {
  const open = !locked && (step.gate.open || step.done)
  const body = (
    <>
      <span className={`dot ${step.done ? 'done' : open ? 'open' : 'shut'}`}>{step.done ? <Icon name="check" size={16} /> : !open && <Icon name="lock" size={14} />}</span>
      <span className="steptext">
        <span className="kind">{KIND[step.kind]}</span>
        <span className="steptitle">{step.title}</span>
        <small>{!open ? step.gate.reason ?? '' : shortcut ? 'Know this already? Pass it and skip ahead' : step.detail}</small>
      </span>
    </>
  )
  return <li className={next ? 'next' : ''}>{open ? <a href={step.path}>{body}</a> : <div aria-disabled="true">{body}</div>}</li>
}
