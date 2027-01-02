// What a practice consists of, and what stands at its end.
import { useMemo, useState, type ReactNode } from 'react'
import { CHAPTERS } from '../../content/index'
import type { Chapter, Round } from '../../content/types'
import { inside, locale, tr, type Text } from '../../lib/lang'
import { mood, dueWords, finishDrill, finishTest, isSecure, RULES, topic, weakestWords, type Drill } from '../../lib/progress'
import { finishedRounds, learned, lesson } from '../../lib/path'
import { drillSession, DRILL_NAMES, drillsOf, mixSession, refreshSentences, reviewSession, setsForTones, spotSession, testSession, TONE_SETS, toneQuestions, wordQueue, type Exercise, type WordCard } from '../../lib/session'
import { openSpots } from '../../lib/spots'
import { current, update, useProgress } from '../../lib/store'
import { Button, Check, Listen, Sign, Stamp } from '../kit'
import { WordCards } from './cards'
import { Exercises } from './exercises'
import { Frame, useEnter } from './frame'
import { ToneQuiz } from './tones'

const PATH = { label: 'Back to your path', href: '#/' } as const
const PRACTISE = { label: 'Back to Practise', href: '#/practise' } as const

const go = (hash: string) => {
  location.hash = hash
}

/** The end of every practice: a number, what it means, one way on, and the sentences. */
function Result({ kicker, score, text, list, right, close, next, again, stamp, children }: { stamp?: string; kicker: string; score: string; text: string; list?: Exercise[]; right?: boolean[]; close: string; next: { label: Text; href: string; /** Fills the label. */ with?: string }; again?: () => void; children?: ReactNode }) {
  useEnter(() => go(next.href))
  return (
    <Frame
      close={close}
      foot={
        <div className="pair">
          <Button href={next.href} w={again ? 8 : undefined}>
            {tr(next.label, next.with ?? '')}
          </Button>
          {again && (
            <Button kind="second" w={4} onClick={again}>
              {tr('Again')}
            </Button>
          )}
        </div>
      }
    >
      <div className={stamp ? 'stamped' : undefined}>
        <p className="small pencil g1">{kicker}</p>
        <h1 className="display score">
          <span>{score.split(/( \D+ )/).map((part, i) => (i % 2 ? <small key={i}>{part}</small> : part))}</span>
        </h1>
        {stamp && <Stamp note={stamp} />}
      </div>
      <p className="text g1">{text}</p>
      {list && right && (
        <ul className="g1">
          {list.map(
            (e, i) =>
              e.type !== 'family' && (
                <li key={i} className="said result">
                  <Sign ok={right[i]} />
                  <span>
                    <span className="text strong" lang="vi">
                      {e.item.vi}
                    </span>
                    <span className="small pencil">{e.item.en}</span>
                  </span>
                  <Listen text={e.item.vi} voice={e.item.voice} />
                </li>
              ),
          )}
        </ul>
      )}
      {children}
    </Frame>
  )
}

/** Starts anew with every "again". */
function useRounds() {
  const [n, setN] = useState(0)
  return { n, again: () => (scrollTo(0, 0), setN(n + 1)) }
}

// ---- Words

export function WordRun({ round }: { round: Round }) {
  const { n, again } = useRounds()
  const p = useProgress()
  const [over, setOver] = useState(-1)
  const start = useMemo(() => {
    const open = wordQueue(round.words, (vi) => ({ seen: !!current().words[vi]?.seen, secure: isSecure(current(), vi) }))
    // Everything known already: write them all once more.
    return open.length ? open : round.words.map((w): WordCard => ({ vi: w.vi, stage: 'write' }))
  }, [round, n])
  const passed = topic(p, round.id).passed
  const close = passed ? `#/words/${round.id}` : '#/'
  if (over !== n) return <WordCards key={n} start={start} close={close} onOver={() => setOver(n)} />
  return (
    <Result
      kicker={round.title}
      score={tr('{0} of {1}', learned(p, round), round.words.length)}
      text={tr(passed ? 'Each of them recalled without help.' : 'Each of them recalled twice without help. Now you can use them in sentences.')}
      close={close}
      next={passed ? { label: 'Back to the words', href: close } : { label: 'Now the grammar', href: `#/grammar/${round.id}` }}
      again={again}
    />
  )
}

const MOST = 25

export function RefreshRun() {
  const { n, again } = useRounds()
  const p = useProgress()
  const { start, sentences } = useMemo(() => {
    const due = dueWords(current(), new Date())
    const words = due.length ? due.slice(0, MOST) : weakestWords(current(), 10)
    return {
      start: words.map((vi): WordCard => ({ vi, stage: 'write' })),
      sentences: refreshSentences(
        finishedRounds(current()),
        3,
      ),
    }
  }, [n])
  const [step, setStep] = useState({ n: 0, at: 0 })
  const at = step.n === n ? step.at : 0
  const to = (i: number) => setStep({ n, at: i })
  const left = dueWords(p, new Date()).length
  if (at === 0 && start.length) return <WordCards key={n} start={start} close="#/practise" onOver={() => to(sentences.length ? 1 : 2)} />
  if (at === 1) return <Exercises key={n} list={sentences} close="#/practise" repeat onOver={() => to(2)} />
  return (
    <Result
      kicker={tr('Refresh')}
      score={`${start.length}`}
      text={tr(!start.length ? 'No words yet. Learn your first page, then they come back here.' : left ? 'words refreshed. {0} more are waiting.' : 'words refreshed. Nothing else is due today.', left)}
      close="#/practise"
      next={left ? PRACTISE : PATH}
      again={start.length ? again : undefined}
    />
  )
}

// ---- Grammar

/** One part of a lesson, or a free repetition of it. */
export function GrammarRun({ round, kind }: { round: Round; kind: Drill | 'mix' }) {
  const { n, again } = useRounds()
  const p = useProgress()
  const [right, setRight] = useState<{ n: number; list: boolean[]; wasOpen: boolean } | null>(null)
  const list = useMemo(() => {
    const { seen } = topic(current(), round.id)
    return kind === 'mix' ? mixSession(round, seen) : drillSession(round, kind, seen)
  }, [round, kind, n])
  const close = `#/grammar/${round.id}`
  if (right?.n !== n)
    return (
      <Exercises
        key={n}
        list={list}
        close={close}
        repeat
        onOver={(r) => {
          const wasOpen = !topic(current(), round.id).passed
          if (kind !== 'mix') update((q) => finishDrill(q, round.id, kind, drillsOf(round)))
          setRight({ n, list: r, wasOpen })
        }}
      />
    )
  const good = right.list.filter(Boolean).length
  const { next, done, parts } = lesson(p, round)
  const over = right.wasOpen && topic(p, round.id).passed
  return (
    <Result
      kicker={`${round.pattern.title}: ${kind === 'mix' ? tr('everything mixed') : inside(tr(DRILL_NAMES[kind]))}`}
      score={tr('{0} of {1}', good, right.list.length)}
      text={over ? tr('That was the last part. This lesson is done.') : `${tr(good === right.list.length ? 'All right the first time.' : 'Right the first time.')}${right.wasOpen ? ` ${tr('Part {0} of {1} is done.', done, parts.length)}` : ''}`}
      list={list}
      right={right.list}
      close={close}
      next={over ? PATH : right.wasOpen && next ? { label: 'Next: {0}', with: inside(tr(DRILL_NAMES[next])), href: `#/run/grammar/${round.id}/${next}` } : { label: 'Back to the topic', href: close }}
      again={right.wasOpen ? undefined : again}
    />
  )
}

/** Sentences from everything that is finished. */
export function MixedRun() {
  const { n, again } = useRounds()
  const [right, setRight] = useState<{ n: number; list: boolean[] } | null>(null)
  const list = useMemo(() => reviewSession(finishedRounds(current()), (id) => topic(current(), id).seen, (id) => mood(current(), id) === 'shaky'), [n])
  if (list.length && right?.n !== n) return <Exercises key={n} list={list} close="#/practise" repeat onOver={(r) => setRight({ n, list: r })} />
  const good = right?.list.filter(Boolean).length ?? 0
  return <Result kicker={tr('Mixed sentences')} score={tr('{0} of {1}', good, list.length)} text={tr(list.length ? 'Right the first time.' : 'Finish your first lesson, then sentences from it show up here.')} list={list} right={right?.list} close="#/practise" next={list.length ? PRACTISE : PATH} again={list.length ? again : undefined} />
}

export function TestRun({ chapter }: { chapter: Chapter }) {
  const { n, again } = useRounds()
  const p = useProgress()
  const [right, setRight] = useState<{ n: number; list: boolean[] } | null>(null)
  const list = useMemo(() => testSession(chapter, current().tests[chapter.id]?.seen ?? [], RULES.testSize), [chapter, n])
  if (right?.n !== n)
    return (
      <Exercises
        key={n}
        list={list}
        close="#/"
        repeat={false}
        count={false}
        onOver={(r) => {
          update((q) => finishTest(q, chapter, r.filter(Boolean).length, list.flatMap((e) => (e.type === 'family' ? [] : [e.item.vi])), new Date()))
          setRight({ n, list: r })
        }}
      />
    )
  const good = right.list.filter(Boolean).length
  const passed = good >= RULES.testPass
  return (
    <Result
      kicker={tr('Test: {0}', chapter.title)}
      stamp={passed ? tr('CHAPTER {0} · {1}', CHAPTERS.indexOf(chapter) + 1, new Date().toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' })) : undefined}
      score={tr('{0} of {1}', good, right.list.length)}
      text={tr(passed ? 'It works in sentences you had never seen. This chapter is done.' : '{0} are a pass. The next try brings other sentences.', RULES.testPass)}
      list={list}
      right={right.list}
      close="#/"
      next={passed ? PATH : { label: 'Practise first', href: '#/practise' }}
      again={again}
    >
      {passed && (
        <div className="g1">
          <p className="text strong">{tr('Now for real')}</p>
          <p className="text">{chapter.task}</p>
          <Check on={!!p.tasks[chapter.id]} onClick={() => update((q) => ({ ...q, tasks: { ...q.tasks, [chapter.id]: !q.tasks[chapter.id] } }))}>
            {tr('Done')}
          </Check>
        </div>
      )}
    </Result>
  )
}

// ---- Weak spots and tones

export function FixRun({ only }: { only: string }) {
  const { n, again } = useRounds()
  const p = useProgress()
  const plan = useMemo(() => {
    const spots = only === 'all' ? openSpots(current()) : current().spots[only] ? [{ key: only, spot: current().spots[only] }] : []
    const each = spots.length > 1 ? 3 : 5
    const tones = spots.filter((s) => s.key.startsWith('tone:'))
    return {
      sentences: spots.filter((s) => !s.key.startsWith('tone:')).flatMap((s) => spotSession(s.key, s.spot).slice(0, each)),
      tones: tones.length ? toneQuestions(tones.flatMap((s) => setsForTones(s.key)), 6) : [],
    }
  }, [only, n])
  const [step, setStep] = useState({ n: 0, at: 0, right: 0 })
  const now = step.n === n ? step : { n, at: 0, right: 0 }
  const total = plan.sentences.length + plan.tones.length
  const close = '#/practise'
  if (now.at === 0 && plan.sentences.length) return <Exercises key={n} list={plan.sentences} close={close} repeat onOver={(r) => setStep({ n, at: plan.tones.length ? 1 : 2, right: r.filter(Boolean).length })} />
  if (now.at < 2 && plan.tones.length) return <ToneQuiz key={n} list={plan.tones} close={close} onOver={(r) => setStep({ n, at: 2, right: now.right + r })} />
  const left = openSpots(p).length
  return (
    <Result
      kicker={tr('Corrections')}
      score={total ? tr('{0} of {1}', now.right, total) : '0'}
      text={tr(!total ? 'This line is gone already.' : !left ? 'Right the first time. No open lines left.' : left === 1 ? 'Right the first time. {0} line is still open. Three good days clear a line.' : 'Right the first time. {0} lines are still open. Three good days clear a line.', left)}
      close={close}
      next={PRACTISE}
      again={total ? again : undefined}
    />
  )
}

export function ToneRun({ set }: { set: number | null }) {
  const { n, again } = useRounds()
  const chosen = set === null ? undefined : TONE_SETS[set]
  const list = useMemo(() => (chosen ? toneQuestions([chosen], 6) : toneQuestions(TONE_SETS, 12)), [chosen, n])
  const [right, setRight] = useState<{ n: number; good: number } | null>(null)
  const close = chosen ? '#/tones/pairs' : '#/practise'
  if (right?.n !== n) return <ToneQuiz key={n} list={list} close={close} onOver={(good) => setRight({ n, good })} />
  return <Result kicker={chosen ? chosen.map((w) => w.vi).join(' ') : tr('All tones')} score={tr('{0} of {1}', right.good, list.length)} text={tr('There is no pass mark here. Ears need time, so come back whenever you like.')} close={close} next={chosen ? { label: 'Back to the pairs', href: close } : PRACTISE} again={again} />
}

