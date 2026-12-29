// What a practice consists of, and what stands at its end.
import { useMemo, useState, type ReactNode } from 'react'
import { ROUNDS } from '../../content/index'
import type { Chapter, Round } from '../../content/types'
import { dueWords, finishTest, isSecure, mood, passTopic, RULES, secureIn, topic, weakestWords, type Drill } from '../../lib/progress'
import { recommend } from '../../lib/recommend'
import { drillSession, DRILL_NAMES, mixSession, refreshSentences, setsForTones, spotSession, testSession, TONE_SETS, toneQuestions, wordQueue, type Exercise, type WordCard } from '../../lib/session'
import { openSpots } from '../../lib/spots'
import { current, update, useProgress } from '../../lib/store'
import { Button, Check, LinkRow, Listen, Sign } from '../kit'
import { WordCards } from './cards'
import { Exercises } from './exercises'
import { Frame, useEnter } from './frame'
import { ToneQuiz } from './tones'

const go = (hash: string) => {
  location.hash = hash
}

/** The end of every practice: a number, what it means, the sentences, and where to go. */
function Result({ kicker, score, text, list, right, close, again, back, children }: { kicker: string; score: string; text: string; list?: Exercise[]; right?: boolean[]; close: string; again?: () => void; back: string; children?: ReactNode }) {
  const tip = recommend(useProgress(), new Date())
  useEnter(() => go(close))
  return (
    <Frame
      close={close}
      foot={
        <>
          <LinkRow icon="next" href={tip.go}>
            Next: {tip.title}
          </LinkRow>
          <div className="pair g1">
            <Button href={close} w={again ? 8 : undefined}>
              {back}
            </Button>
            {again && (
              <Button kind="second" w={4} onClick={again}>
                Again
              </Button>
            )}
          </div>
        </>
      }
    >
      <p className="small pencil g1">{kicker}</p>
      <h1 className="display score">
        <span>{score}</span>
      </h1>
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
  const close = `#/words/${round.id}`
  if (over !== n) return <WordCards key={n} start={start} close={close} onOver={() => setOver(n)} />
  return <Result kicker={round.title} score={`${secureIn(p, round)} of ${round.words.length}`} text="Each of them recalled twice without help. Tomorrow a short refresh shows which ones stay." close={close} back="Back to the page" again={again} />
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
        ROUNDS.filter((r) => mood(current(), r.id) === 'works'),
        3,
      ),
    }
  }, [n])
  const [step, setStep] = useState({ n: 0, at: 0 })
  const at = step.n === n ? step.at : 0
  const to = (i: number) => setStep({ n, at: i })
  const left = dueWords(p, new Date()).length
  if (at === 0 && start.length) return <WordCards key={n} start={start} close="#/words" onOver={() => to(sentences.length ? 1 : 2)} />
  if (at === 1) return <Exercises key={n} list={sentences} close="#/words" repeat onOver={() => to(2)} />
  return (
    <Result
      kicker="Refresh"
      score={`${start.length}`}
      text={start.length ? (left ? `words refreshed. ${left} more are waiting.` : 'words refreshed. Nothing else is due today.') : 'No words yet. Learn your first page, then they come back here.'}
      close="#/words"
      back="Back to Words"
      again={start.length ? again : undefined}
    />
  )
}

// ---- Grammar

export function GrammarRun({ round, kind }: { round: Round; kind: Drill | 'mix' }) {
  const { n, again } = useRounds()
  const [right, setRight] = useState<{ n: number; list: boolean[] } | null>(null)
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
          if (kind === 'mix' && r.filter(Boolean).length / r.length >= RULES.topicPass - 1e-9) update((p) => passTopic(p, round.id))
          setRight({ n, list: r })
        }}
      />
    )
  const good = right.list.filter(Boolean).length
  return (
    <Result
      kicker={`${round.pattern.title}: ${kind === 'mix' ? 'everything mixed' : DRILL_NAMES[kind]}`}
      score={`${good} of ${right.list.length}`}
      text={good === right.list.length ? 'All right the first time.' : good / right.list.length >= RULES.topicPass - 1e-9 ? 'Right the first time. This works.' : 'Right the first time. Another round brings other sentences.'}
      list={list}
      right={right.list}
      close={close}
      back="Back to the topic"
      again={again}
    />
  )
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
        close="#/grammar"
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
      kicker={`Test: ${chapter.title}`}
      score={`${good} of ${right.list.length}`}
      text={passed ? 'It works in sentences you had never seen.' : `${RULES.testPass} are a pass. The next try brings other sentences.`}
      list={list}
      right={right.list}
      close="#/grammar"
      back="Back to Grammar"
      again={again}
    >
      {passed && (
        <div className="g1">
          <p className="text strong">Now for real</p>
          <p className="text">{chapter.task}</p>
          <Check on={!!p.tasks[chapter.id]} onClick={() => update((q) => ({ ...q, tasks: { ...q.tasks, [chapter.id]: !q.tasks[chapter.id] } }))}>
            Done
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
  const close = '#/fixes'
  if (now.at === 0 && plan.sentences.length) return <Exercises key={n} list={plan.sentences} close={close} repeat onOver={(r) => setStep({ n, at: plan.tones.length ? 1 : 2, right: r.filter(Boolean).length })} />
  if (now.at < 2 && plan.tones.length) return <ToneQuiz key={n} list={plan.tones} close={close} onOver={(r) => setStep({ n, at: 2, right: now.right + r })} />
  const left = openSpots(p).length
  return (
    <Result
      kicker="Corrections"
      score={total ? `${now.right} of ${total}` : '0'}
      text={total ? (left ? `Right the first time. ${left} ${left === 1 ? 'line is' : 'lines are'} still open. Three good days clear a line.` : 'Right the first time. No open lines left.') : 'This line is gone already.'}
      close={close}
      back="To the corrections"
      again={total ? again : undefined}
    />
  )
}

export function ToneRun({ set }: { set: number | null }) {
  const { n, again } = useRounds()
  const chosen = set === null ? undefined : TONE_SETS[set]
  const list = useMemo(() => (chosen ? toneQuestions([chosen], 6) : toneQuestions(TONE_SETS, 12)), [chosen, n])
  const [right, setRight] = useState<{ n: number; good: number } | null>(null)
  const close = chosen ? '#/tones/pairs' : '#/tones'
  if (right?.n !== n) return <ToneQuiz key={n} list={list} close={close} onOver={(good) => setRight({ n, good })} />
  return <Result kicker={chosen ? chosen.map((w) => w.vi).join(' ') : 'All tones'} score={`${right.good} of ${list.length}`} text="There is no pass mark here. Ears need time, so come back whenever you like." close={close} back="Back to Tones" again={again} />
}

