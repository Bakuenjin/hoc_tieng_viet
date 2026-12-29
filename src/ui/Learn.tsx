import { useEffect, useRef, useState } from 'react'
import { CHAPTERS, ROUNDS } from '../content/index'
import type { Chapter } from '../content/types'
import { about, aboutChapter, chapterDone, chapterState, currentChapter, currentStep, grammarOpen, learned, nameOf, stateOf, stepsOf, todo, wordsDone, type Step } from '../lib/path'
import { dueWords, topic } from '../lib/progress'
import { useProgress } from '../lib/store'
import { useSpread } from './fit'
import { TopicPage } from './Grammar'
import { Back, Button, Icon, Label, LinkRow, Mark, Note, Title } from './kit'
import { TextPage } from './Reading'
import { TonesPage } from './Tones'
import { PackPage } from './Words'

/** So many words have to wait before the path mentions them. */
const DUE = 5

/** The way through a chapter. One step is open, and it has the only button. `beside`: on a computer, the overview lies open next to it. */
export function Learn({ chapter, beside }: { chapter?: Chapter; beside?: boolean }) {
  const p = useProgress()
  const spread = useSpread()
  const [open, setOpen] = useState<string | null>(null)
  const c = chapter ?? currentChapter(p)
  const due = dueWords(p, new Date()).length
  const fresh = !chapter && !p.heard && !Object.keys(p.words).length
  return (
    <>
      {fresh && (
        <div className="labelplace">
          <Label />
        </div>
      )}
      {!(beside && spread) && <Back href="#/chapters">All chapters</Back>}
      <h1 className="ask">{c.title}</h1>
      {due >= DUE && c === currentChapter(p) && (
        <div className="g1">
          <LinkRow icon="repeat" href="#/run/refresh">
            {due} words to refresh
          </LinkRow>
        </div>
      )}
      <ol className="path g1">
        {stepsOf(c).map((s) => (
          <StepRow key={s.id} step={s} open={open === s.id} onToggle={() => setOpen(open === s.id ? null : s.id)} />
        ))}
      </ol>
      {CHAPTERS.every((x) => chapterDone(p, x)) && c === currentChapter(p) && (
        <>
          <p className="text g1">That is all there is so far. A little practice keeps it fresh.</p>
          <div className="g1">
            <Button href="#/practise" icon="repeat" w={8}>
              Practise
            </Button>
          </div>
        </>
      )}
    </>
  )
}

/** Every chapter on one page, drawn like the steps inside them. */
export function Chapters() {
  const p = useProgress()
  return (
    <>
      <Title>All chapters</Title>
      <ol className="path g1">
        {CHAPTERS.map((c, i) => {
          const state = chapterState(p, c)
          return (
            <li key={c.id} className={`step ${state === 'now' ? '' : state}`} aria-current={state === 'now' ? 'step' : undefined}>
              <a className="stephead" href={`#/chapter/${c.id}`}>
                <span className={`num ${state === 'done' ? 'full' : state === 'later' ? 'shut' : ''}`}>{i + 1}</span>
                <span>
                  <span className="head">{state === 'now' ? <Mark color="yellow">{c.title}</Mark> : c.title}</span>
                  <span className="small pencil">{aboutChapter(p, c)}</span>
                </span>
                <Icon name="next" />
              </a>
            </li>
          )
        })}
      </ol>
    </>
  )
}

function StepRow({ step, open, onToggle }: { step: Step; open: boolean; onToggle: () => void }) {
  const p = useProgress()
  const state = stateOf(p, step)
  const now = currentStep(p)
  const next = state === 'now' ? todo(p, step) : undefined
  const row = useRef<HTMLLIElement>(null)
  // The note may open below the tabs. Bring it up.
  useEffect(() => {
    if (open) row.current?.querySelector('.notepad')?.scrollIntoView({ block: 'nearest' })
  }, [open])
  const body = (
    <>
      <span className={`num ${state === 'done' ? 'full' : state === 'later' ? 'shut' : ''}`}>{step.kind === 'lesson' ? step.n : <Icon name={step.kind === 'tones' ? 'tones' : step.kind === 'text' ? 'reading' : 'right'} />}</span>
      <span>
        <span className="head">{next ? <Mark color={next.color}>{nameOf(step)}</Mark> : nameOf(step)}</span>
        <span className="small pencil">{next ? next.state : about(p, step)}</span>
      </span>
      {state === 'done' && <Icon name="right" />}
    </>
  )
  const page = step.kind === 'tones' ? '#/tones' : step.kind === 'text' ? `#/reading/${step.chapter.id}` : `#/run/test/${step.chapter.id}`
  return (
    <li ref={row} className={`step ${state}`} aria-current={next ? 'step' : undefined}>
      {next ? (
        <div className="stephead">{body}</div>
      ) : state === 'done' && step.kind !== 'lesson' ? (
        <a className="stephead" href={page}>
          {body}
        </a>
      ) : (
        <button type="button" className="stephead" aria-expanded={open} onClick={onToggle}>
          {body}
        </button>
      )}
      {step.kind === 'lesson' && (next || (state === 'done' && open)) && <Halves step={step} />}
      {next && (
        <div className="stepbody g1">
          <Button href={next.go} icon={next.icon}>
            {next.action}
          </Button>
        </div>
      )}
      {state === 'later' && open && now && (
        <Note clip turn={-0.8}>
          <h2>Not open yet</h2>
          <p>First comes “{nameOf(now)}”. If you know all of this chapter already, take its test and move on.</p>
          <a className="notebutton" href={`#/run/test/${step.chapter.id}`}>
            Take the test
          </a>
        </Note>
      )}
    </li>
  )
}

/** The two halves of a lesson: its words, then its grammar. */
function Halves({ step }: { step: Step & { kind: 'lesson' } }) {
  const p = useProgress()
  const { round } = step
  const all = round.words.length
  const have = learned(p, round)
  return (
    <div className="stepbody g1">
      <LinkRow icon={wordsDone(p, round) ? 'right' : 'words'} href={`#/words/${round.id}`}>
        {have && have < all ? `${have} of ${all} words` : `${all} words`}
      </LinkRow>
      <div className="g1">
        {grammarOpen(p, round) ? (
          <LinkRow icon={topic(p, round.id).passed ? 'right' : 'grammar'} href={`#/grammar/${round.id}`}>
            {round.pattern.title}
          </LinkRow>
        ) : (
          <p className="linkrow shut">
            <Icon name="grammar" />
            <span className="text">{round.pattern.title}</span>
          </p>
        )}
      </div>
    </div>
  )
}

/** On a computer, the page of the current step lies open on the right. */
export function StepPage() {
  const p = useProgress()
  const s = currentStep(p)
  if (s?.kind === 'tones') return <TonesPage />
  if (s?.kind === 'lesson') return wordsDone(p, s.round) ? <TopicPage round={s.round} /> : <PackPage round={s.round} />
  if (s) return <TextPage chapter={s.chapter} />
  return <PackPage round={ROUNDS[ROUNDS.length - 1]} />
}
