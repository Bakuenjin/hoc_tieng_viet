import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { display } from '../content/index'
import { cap } from '../content/people'
import type { Item } from '../content/types'
import { judge } from '../lib/answer'
import { play, preload } from '../lib/audio'
import { accepts, acceptedBy, type Exercise } from '../lib/session'
import { current, update } from '../lib/store'
import { tokens } from '../lib/vi'
import { FamilyTree } from './FamilyTree'
import { Frame, Main, useDigits, useEnter } from './Frame'
import { Rich, Sound, Vi } from './Vi'
import { Verdict } from './WordSession'

interface Props<T extends Exercise['type']> {
  exercise: Extract<Exercise, { type: T }>
  title: string
  done: number
  onDone: (right: boolean) => void
}

export function ExerciseView(props: Props<Exercise['type']>) {
  const { exercise } = props
  useEffect(() => {
    if (exercise.type !== 'family') preload(exercise.item.vi, exercise.item.voice)
  }, [exercise])
  switch (exercise.type) {
    case 'build':
      return <Build {...props} exercise={exercise} />
    case 'spot':
      return <Spot {...props} exercise={exercise} />
    case 'gap':
      return <Gap {...props} exercise={exercise} />
    case 'who':
      return <Who {...props} exercise={exercise} />
    case 'family':
      return <Family {...props} exercise={exercise} />
  }
}

/** The solved sentence with sound, tones and meaning. */
const Solution = ({ item }: { item: Item }) => (
  <div className="solution">
    <p className="sentence"><Vi tones>{item.vi}</Vi></p>
    <div className="sounds">
      <Sound text={item.vi} voice={item.voice} />
      <Sound slow text={item.vi} voice={item.voice} />
    </div>
    <p className="english">{item.en}</p>
  </div>
)

/** The most useful single reason for a wrong sentence. */
function reason(item: Item, given: string): string | undefined {
  const want = tokens(item.vi)
  const have = tokens(given)
  if (item.gap && have[item.gap.at] !== want[item.gap.at]) return item.gap.why
  if (want.at(-1) === 'ạ' && have.at(-1) !== 'ạ') return '**ạ** at the end makes it polite.'
  if (item.wrong && have[item.wrong.at] !== want[item.wrong.at]) return item.wrong.why
  if ([...want].sort().join() === [...have].sort().join()) return 'Right words, different order.'
}

function Build({ exercise: { item, mode, tiles }, title, done, onDone }: Props<'build'>) {
  const [typing, setTyping] = useState(current().settings.typing)
  const [chosen, setChosen] = useState<number[]>([])
  const [text, setText] = useState('')
  const [result, setResult] = useState<{ right: boolean; given: string; note?: string } | null>(null)
  const field = useRef<HTMLInputElement>(null)
  const given = typing ? text : chosen.map((i) => tiles[i]).join(' ')

  useEffect(() => {
    if (mode === 'hear') void play(item.vi, item.voice)
  }, [item, mode])
  useEffect(() => {
    if (typing) field.current?.focus({ preventScroll: true })
  }, [typing])

  const check = () => {
    if (result || !given.trim()) return
    const v = typing ? judge(given, acceptedBy(item)) : accepts(item, given) ? 'right' : 'wrong'
    const right = v === 'right' || v === 'plain'
    setResult({ right, given, note: v === 'plain' ? 'Compare the accents.' : v === 'accents' ? 'The words are right, but some accents are not.' : right ? undefined : reason(item, given) })
    void play(item.vi, item.voice)
  }
  const next = () => onDone(!!result?.right)
  useEnter(result ? next : check)

  const switchInput = () => {
    update((p) => ({ ...p, settings: { ...p.settings, typing: !typing } }))
    setTyping(!typing)
    setText('')
    setChosen([])
  }

  return (
    <Frame
      title={title}
      done={done}
      tone={result ? (result.right ? 'right' : 'wrong') : undefined}
      foot={
        result ? (
          <Verdict right={result.right} next={next}>
            {result.note && <Rich>{result.note}</Rich>}
          </Verdict>
        ) : (
          <div className="actions">
            <Main onClick={check} disabled={!given.trim()}>Check</Main>
            <button type="button" className="textlink" onClick={switchInput}>{typing ? 'Use word tiles' : 'Type instead'}</button>
          </div>
        )
      }
    >
      <p className="kicker">{mode === 'hear' ? 'Build what you hear' : mode === 'change' ? item.from!.task : item.ask}</p>
      {mode === 'hear' && !result && (
        <div className="sounds">
          <Sound big text={item.vi} voice={item.voice} />
          <Sound big slow text={item.vi} voice={item.voice} />
        </div>
      )}
      {mode === 'change' && (
        <p className="sentence given"><Vi>{item.from!.vi}</Vi> <Sound text={item.from!.vi} voice={item.voice} /></p>
      )}
      {mode === 'say' && <p className="target">{item.en}</p>}

      {result ? (
        <>
          {!result.right && <p className="yours">You: <Vi>{cap(result.given)}</Vi></p>}
          <Solution item={item} />
        </>
      ) : typing ? (
        <>
          <input ref={field} className="field wide" value={text} onChange={(e) => setText(e.target.value)} lang="vi" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="go" aria-label="Your sentence in Vietnamese" />
          <p className="hint">Accents are optional here.</p>
        </>
      ) : (
        <>
          <div className="line" aria-label="Your sentence">
            {chosen.map((i) => (
              <button key={i} type="button" className="tile" lang="vi" onClick={() => setChosen((c) => c.filter((t) => t !== i))} aria-label={`Remove ${tiles[i]}`}>
                {display(tiles[i])}
              </button>
            ))}
          </div>
          <div className="tiles">
            {tiles.map((t, i) => (
              <button key={i} type="button" className="tile" lang="vi" disabled={chosen.includes(i)} onClick={() => setChosen((c) => (c.includes(i) ? c : [...c, i]))}>
                {display(t)}
              </button>
            ))}
          </div>
        </>
      )}
    </Frame>
  )
}

/** One question with a few answers. */
export function Choice({ title, done, kicker, children, options, answer, vi, why, after, onDone, columns }: {
  title: string
  done: number
  kicker: string
  children?: ReactNode
  options: string[]
  answer: number
  vi?: boolean
  why?: string
  after?: ReactNode
  onDone: (right: boolean) => void
  columns?: boolean
}) {
  const [given, setGiven] = useState<number | null>(null)
  const choose = (i: number) => given === null && setGiven(i)
  useDigits(options.length, choose, given === null)
  const next = given === null ? undefined : () => onDone(given === answer)
  useEnter(next)
  return (
    <Frame title={title} done={done} tone={given === null ? undefined : given === answer ? 'right' : 'wrong'} foot={given === null ? undefined : <Verdict right={given === answer} next={next!}>{why && <Rich>{why}</Rich>}</Verdict>}>
      <p className="kicker"><Rich>{kicker}</Rich></p>
      {given !== null && after ? after : children}
      <div className={`options ${columns ? 'two' : ''}`}>
        {options.map((o, i) => (
          <button key={o} type="button" lang={vi ? 'vi' : undefined} className={`option ${vi ? 'vi' : ''} ${given === null ? '' : i === answer ? 'right' : i === given ? 'wrong' : 'off'}`} onClick={() => choose(i)} disabled={given !== null}>
            <Rich>{o}</Rich>
          </button>
        ))}
      </div>
    </Frame>
  )
}

function Gap({ exercise: { item, options }, title, done, onDone }: Props<'gap'>) {
  const words = tokens(item.vi).map(display)
  const at = item.gap!.at
  const answer = options.indexOf(tokens(item.vi)[at])
  const end = item.vi.trim().slice(-1)
  return (
    <Choice title={title} done={done} kicker={item.ask} options={options} answer={answer} vi columns why={item.gap!.why} onDone={onDone} after={<PlayOnce item={item} />}>
      <p className="sentence">
        <span lang="vi">
          {words.map((w, i) => (
            <span key={i}>{i > 0 && ' '}{i === at ? <span className="blank" aria-label="missing word" /> : i === 0 ? cap(w) : w}</span>
          ))}
          {end}
        </span>
      </p>
      <p className="english">{item.en}</p>
    </Choice>
  )
}

const PlayOnce = ({ item }: { item: Item }) => {
  useEffect(() => void play(item.vi, item.voice), [item])
  return <Solution item={item} />
}

function Who({ exercise: { item, options }, title, done, onDone }: Props<'who'>) {
  useEffect(() => void play(item.vi, item.voice), [item])
  return (
    <Choice title={title} done={done} kicker="Listen. Who is talking to whom?" options={options.map(cap)} answer={options.indexOf(item.who!)} onDone={onDone} after={<Solution item={item} />}>
      <div className="sounds">
        <Sound big text={item.vi} voice={item.voice} />
        <Sound big slow text={item.vi} voice={item.voice} />
      </div>
    </Choice>
  )
}

function Family({ exercise: { node, ask, options }, title, done, onDone }: Props<'family'>) {
  return (
    <Choice
      title={title}
      done={done}
      kicker={ask === 'them' ? 'What do you call this person?' : 'You talk to this person. What do you call yourself?'}
      options={options}
      answer={options.indexOf(ask === 'them' ? node.vi : node.self)}
      vi
      columns
      why={`This is **${node.vi}**, and you are **${node.self}**.`}
      onDone={onDone}
    >
      <FamilyTree focus={node} />
    </Choice>
  )
}

function Spot({ exercise: { item }, title, done, onDone }: Props<'spot'>) {
  const words = useMemo(() => tokens(item.wrong!.vi).map(display), [item])
  const at = item.wrong!.at
  const [given, setGiven] = useState<number | null>(null)
  const right = given === at
  const choose = (i: number) => {
    if (given !== null) return
    setGiven(i)
    void play(item.vi, item.voice)
  }
  useDigits(words.length, choose, given === null)
  const next = given === null ? undefined : () => onDone(right)
  useEnter(next)
  return (
    <Frame title={title} done={done} tone={given === null ? undefined : right ? 'right' : 'wrong'} foot={given === null ? undefined : <Verdict right={right} next={next!}><Rich>{item.wrong!.why}</Rich></Verdict>}>
      <p className="kicker">One word is wrong or in the wrong place. Tap it.</p>
      <p className="target">{item.ask} {item.en}</p>
      <div className="tiles spot">
        {words.map((w, i) => (
          <button key={i} type="button" lang="vi" className={`tile ${given === null ? '' : i === at ? 'mistake' : i === given ? 'wrong' : ''}`} onClick={() => choose(i)} disabled={given !== null}>
            {i === 0 ? cap(w) : w}
          </button>
        ))}
      </div>
      {given !== null && <Solution item={item} />}
    </Frame>
  )
}

/** Runs exercises in a row. Missed ones return at the end and do not count again. */
export function ExerciseRun({ title, exercises, repeat, onOver, onAnswer }: { title: string; exercises: Exercise[]; repeat: boolean; onOver: (right: boolean[]) => void; onAnswer?: (e: Exercise, right: boolean) => void }) {
  const [queue, setQueue] = useState(exercises)
  const [first, setFirst] = useState<boolean[]>([])
  const [turn, setTurn] = useState(0)
  const exercise = queue[0]
  const onDone = (right: boolean) => {
    const counted = first.length < exercises.length ? [...first, right] : first
    if (first.length < exercises.length) onAnswer?.(exercise, right)
    const next = [...queue.slice(1), ...(repeat && !right ? [exercise] : [])]
    setFirst(counted)
    setQueue(next)
    setTurn(turn + 1)
    if (!next.length) onOver(counted)
  }
  if (!exercise) return null
  return <ExerciseView key={turn} exercise={exercise} title={title} done={turn / (turn + queue.length)} onDone={onDone} />
}
