// The kinds of exercise. All share one frame and one way to correct.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { display, roundById } from '../../content/index'
import { cap } from '../../content/people'
import type { Item } from '../../content/types'
import { judge } from '../../lib/answer'
import { play, preload } from '../../lib/audio'
import { closest, correct, reason } from '../../lib/correct'
import { acceptedBy, accepts, type Exercise } from '../../lib/session'
import { current, update } from '../../lib/store'
import { study, type Answer } from '../../lib/study'
import { tokens } from '../../lib/vi'
import { FamilyTree } from '../Family'
import { Button, Hand, HandBox, HandSentence, Icon, IconButton, Listen, Laid, LinkRow, Note, Rich, Sign, Snap, Tap, TextLink, wordsOf, type HandWord } from '../kit'
import { useRecorder } from '../recorder'
import { Frame, useDigits, useEnter, useOnward } from './frame'

interface Props<T extends Exercise['type']> {
  exercise: Extract<Exercise, { type: T }>
  close: string
  done: number
  total: number
  onDone: (a: Answer) => void
}

/** Listen, slowly, and say it yourself. */
function Echo({ item }: { item: Item }) {
  const r = useRecorder()
  return (
    <div className="taps g1">
      <Listen text={item.vi} voice={item.voice} />
      <Listen text={item.vi} voice={item.voice} slow />
      {r.supported && <Tap icon={r.active === 0 ? 'stop' : 'record'} label={r.active === 0 ? 'Stop recording' : 'Record yourself'} onClick={() => void r.toggle(0)} />}
      {r.takes[0] && <TextLink onClick={() => r.listen(0)}>Play mine</TextLink>}
    </div>
  )
}

/** The right sentence, underlined twice. */
const Right = ({ text }: { text: string }) => (
  <div className="said g1">
    <Sign ok />
    <HandSentence text={text} double />
  </div>
)

const Reason = ({ children }: { children: string }) => (
  <p className="text red said">
    <Sign ok={false} />
    <Rich>{children}</Rich>
  </p>
)

const Remember = ({ topicId }: { topicId: string }) => {
  const round = roundById(topicId)
  return round ? (
    <Note turn={1.5}>
      <b className="strong">Remember</b>
      <Rich>{round.pattern.remember}</Rich>
    </Note>
  ) : null
}

export function ExerciseView(props: Props<Exercise['type']>) {
  const { exercise } = props
  useEffect(() => {
    if (exercise.type !== 'family') preload(exercise.item.vi, exercise.item.voice)
  }, [exercise])
  switch (exercise.type) {
    case 'gap':
      return <Gap {...props} exercise={exercise} />
    case 'spot':
      return <Spot {...props} exercise={exercise} />
    case 'who':
      return <Who {...props} exercise={exercise} />
    case 'family':
      return <Family {...props} exercise={exercise} />
    default:
      return <Build {...props} exercise={exercise} />
  }
}

const TASK = { hear: 'Listen', change: 'Turn it around' } as const

function Build({ exercise: { type, item, tiles, topicId }, close, done, total, onDone }: Props<'say' | 'change' | 'hear'>) {
  const [typing, setTyping] = useState(current().settings.typing)
  const [chosen, setChosen] = useState<number[]>([])
  const [text, setText] = useState('')
  const [result, setResult] = useState<{ right: boolean; given: string; accents?: 'missing' | 'wrong' } | null>(null)
  const field = useRef<HTMLInputElement>(null)
  const sound = useRef<Promise<void> | null>(null)
  const given = typing ? text : chosen.map((i) => tiles[i]).join(' ')

  useEffect(() => {
    if (type === 'hear') void play(item.vi, item.voice)
  }, [item, type])
  useEffect(() => {
    if (typing) field.current?.focus({ preventScroll: true })
  }, [typing])

  const check = () => {
    if (result || !given.trim()) return
    const v = typing ? judge(given, acceptedBy(item)) : accepts(item, given) ? 'right' : 'wrong'
    setResult({ right: v === 'right' || v === 'plain', given, accents: v === 'plain' ? 'missing' : v === 'accents' ? 'wrong' : undefined })
    sound.current = play(item.vi, item.voice)
  }
  const next = () => onDone({ right: !!result?.right, given: result?.given ?? '' })
  useEnter(result ? next : check)
  useOnward(!!result?.right, sound, next)

  const switchInput = () => {
    update((p) => ({ ...p, settings: { ...p.settings, typing: !typing } }))
    setTyping(!typing)
    setText('')
    setChosen([])
  }

  const target = result ? closest(result.given, acceptedBy(item)) : item.vi
  const fix = result && !result.right && !result.accents ? correct(result.given, target) : null
  const mine: HandWord[] = result ? tokens(result.given).map((w, i) => ({ text: i === 0 ? cap(display(w)) : display(w), mark: fix?.struck.includes(i) ? 'struck' : undefined })) : []

  return (
    <Frame
      close={close}
      done={done}
      total={total}
      foot={
        result ? (
          <Button onClick={next}>Continue</Button>
        ) : (
          <>
            <div className="between">
              {type === 'hear' ? <span /> : <LinkRow icon="listen" onClick={() => void play(item.vi, item.voice)}>Hear it</LinkRow>}
              <TextLink onClick={switchInput}>{typing ? 'Use word slips' : 'Type it'}</TextLink>
            </div>
            <div className="g1">
              <Button onClick={check} disabled={!given.trim()} icon="right">
                Check
              </Button>
            </div>
          </>
        )
      }
    >
      <p className="small pencil g1">{type === 'say' ? item.ask : type === 'change' ? item.from!.task : TASK.hear}</p>
      {type === 'hear' && !result ? (
        <>
          <h1 className="ask">Write what you hear</h1>
          <div className="buttons g1">
            <IconButton icon="listen" label="Play again" caption="Again" onClick={() => void play(item.vi, item.voice)} />
            <IconButton icon="slow" label="Play slowly" caption="Slowly" onClick={() => void play(item.vi, item.voice, true)} />
          </div>
        </>
      ) : (
        <h1 className="ask">{item.en}</h1>
      )}
      {type === 'change' && <HandSentence text={item.from!.vi} pencil />}

      {result ? (
        <>
          {!result.right && (
            <>
              <div className="g1">
                <Hand words={mine} arrow={fix?.move} />
              </div>
              <Reason>{result.accents ? 'The words are right, but some accents are not.' : reason({ ...item, vi: target }, result.given)}</Reason>
            </>
          )}
          <Right text={target} />
          {result.accents === 'missing' && <p className="small pencil g1">Compare the accents.</p>}
          <Echo item={item} />
          {!result.right && <Remember topicId={topicId} />}
        </>
      ) : typing ? (
        <>
          <div className="writing g1">
            <input ref={field} className="writeline" value={text} onChange={(e) => setText(e.target.value)} lang="vi" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="go" aria-label="Your sentence in Vietnamese" />
          </div>
          <p className="small pencil">Accents are optional here.</p>
        </>
      ) : (
        <>
          <div className="g1">
            <Laid
              line
              words={chosen.map((i, k) => ({
                text: k === 0 ? cap(display(tiles[i])) : display(tiles[i]),
                label: `Take ${tiles[i]} back`,
                onTap: () => setChosen((c) => c.filter((t) => t !== i)),
              }))}
            />
          </div>
          <Snap>
            <div className="slips">
              {tiles.map((t, i) => (
                <button key={i} type="button" className="slip" lang="vi" disabled={chosen.includes(i)} onClick={() => setChosen((c) => (c.includes(i) ? c : [...c, i]))}>
                  {display(t)}
                </button>
              ))}
            </div>
          </Snap>
        </>
      )}
    </Frame>
  )
}

function Gap({ exercise: { item, options }, close, done, total, onDone }: Props<'gap'>) {
  const at = item.gap!.at
  const answer = tokens(item.vi)[at]
  const [given, setGiven] = useState<string | null>(null)
  const sound = useRef<Promise<void> | null>(null)
  const right = given === answer
  const choose = (o: string) => {
    if (given !== null) return
    setGiven(o)
    sound.current = play(item.vi, item.voice)
  }
  useDigits(options.length, (i) => choose(options[i]), given === null)
  const next = () => onDone({ right, given: given ?? '' })
  useEnter(given === null ? undefined : next)
  useOnward(right, sound, next)
  const words: HandWord[] = wordsOf(item.vi).map((w, i) => (i === at ? { text: '', mark: 'gap' } : { text: w.shown }))
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Button onClick={next}>Continue</Button>}>
      <p className="small pencil g1">{item.ask}</p>
      <h1 className="ask">{item.en}</h1>
      {given === null ? (
        <div className="g1">
          <Hand words={words} />
        </div>
      ) : (
        <div className="hasgap">
          <Right text={item.vi} />
        </div>
      )}
      <div className="frame answers">
        {options.map((o) => (
          <HandBox key={o} text={display(o)} onClick={() => choose(o)} state={given === null ? undefined : o === answer ? 'ok' : o === given ? 'no' : 'off'} />
        ))}
      </div>
      {given === null ? (
        <p className="small pencil">Tap the word that fits.</p>
      ) : (
        <>
          {!right && (
            <div className="g1">
              <Reason>{item.gap!.why}</Reason>
            </div>
          )}
          <Echo item={item} />
        </>
      )}
    </Frame>
  )
}

function Spot({ exercise: { item }, close, done, total, onDone }: Props<'spot'>) {
  const words = useMemo(() => wordsOf(item.wrong!.vi), [item])
  const at = item.wrong!.at
  const [given, setGiven] = useState<number | null>(null)
  const sound = useRef<Promise<void> | null>(null)
  const right = given === at
  const choose = (i: number) => {
    if (given !== null) return
    setGiven(i)
    sound.current = play(item.vi, item.voice)
  }
  useDigits(words.length, choose, given === null)
  const next = () => onDone({ right, given: given === null ? '' : words[given].token })
  useEnter(given === null ? undefined : next)
  useOnward(right, sound, next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Button onClick={next}>Continue</Button>}>
      <p className="small pencil g1">{item.ask}</p>
      <h1 className="ask">{item.en}</h1>
      <div className="g1">
        {given === null ? <Laid words={words.map((w, i) => ({ text: w.shown, label: w.token, onTap: () => choose(i) }))} /> : <Hand words={words.map((w, i) => ({ text: w.shown, mark: i === at ? 'ring' : undefined }))} />}
      </div>
      {given === null ? (
        <p className="small pencil g1">One word is wrong or in the wrong place. Tap it.</p>
      ) : (
        <>
          <div className="g1">
            {right ? (
              <p className="text said">
                <Sign ok />
                <Rich>{item.wrong!.why}</Rich>
              </p>
            ) : (
              <Reason>{item.wrong!.why}</Reason>
            )}
          </div>
          <Right text={item.vi} />
          <Echo item={item} />
        </>
      )}
    </Frame>
  )
}

/** Answers in words. Picking one does not count yet, Check does. */
function Choices({ options, answer, onAnswer, given }: { options: string[]; answer: string; given: string | null; onAnswer: (o: string) => void }) {
  const [on, setOn] = useState<string | null>(null)
  useDigits(options.length, (i) => setOn(options[i]), given === null)
  useEnter(given === null && on ? () => onAnswer(on) : undefined)
  return (
    <>
      {options.map((o) => (
        <button key={o} type="button" className={`choice ${given === null ? (on === o ? 'on' : '') : o === answer ? 'ok' : o === given ? 'no' : 'off'}`} aria-pressed={on === o} disabled={given !== null} onClick={() => setOn(o)}>
          <span>
            <Rich>{cap(o)}</Rich>
          </span>
          {given !== null && (o === answer || o === given) && <Icon name={o === answer ? 'right' : 'wrong'} />}
        </button>
      ))}
      {given === null && (
        <div className="foot">
          <Button icon="right" disabled={!on} onClick={() => on && onAnswer(on)}>
            Check
          </Button>
        </div>
      )}
    </>
  )
}

function Who({ exercise: { item, options }, close, done, total, onDone }: Props<'who'>) {
  const [given, setGiven] = useState<string | null>(null)
  const sound = useRef<Promise<void> | null>(null)
  const right = given === item.who
  useEffect(() => void play(item.vi, item.voice), [item])
  const next = () => onDone({ right, given: given ?? '' })
  useEnter(given === null ? undefined : next)
  useOnward(right, sound, next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Button onClick={next}>Continue</Button>}>
      <p className="small pencil g1">Listen</p>
      <h1 className="ask">Who is talking to whom?</h1>
      {given === null ? (
        <div className="buttons g1">
          <IconButton icon="listen" label="Play again" caption="Again" onClick={() => void play(item.vi, item.voice)} />
          <IconButton icon="slow" label="Play slowly" caption="Slowly" onClick={() => void play(item.vi, item.voice, true)} />
        </div>
      ) : (
        <>
          <Right text={item.vi} />
          <p className="small pencil g1">{item.en}</p>
        </>
      )}
      <Choices
        options={options}
        answer={item.who!}
        given={given}
        onAnswer={(o) => {
          setGiven(o)
          sound.current = play(item.vi, item.voice)
        }}
      />
      {given !== null && <Echo item={item} />}
    </Frame>
  )
}

function Family({ exercise: { node, ask, options }, close, done, total, onDone }: Props<'family'>) {
  const answer = ask === 'them' ? node.vi : node.self
  const [given, setGiven] = useState<string | null>(null)
  const sound = useRef<Promise<void> | null>(null)
  const right = given === answer
  const choose = (o: string) => given === null && setGiven(o)
  useDigits(options.length, (i) => choose(options[i]), given === null)
  const next = () => onDone({ right, given: given ?? '' })
  useEnter(given === null ? undefined : next)
  useOnward(right, sound, next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Button onClick={next}>Continue</Button>}>
      <p className="small pencil g1">{ask === 'them' ? 'The marked person' : 'You talk to the marked person'}</p>
      <h1 className="ask">{ask === 'them' ? 'What do you call them?' : 'What are you?'}</h1>
      <FamilyTree focus={node} />
      <div className="frame">
        {options.map((o) => (
          <HandBox key={o} text={o} w={4} onClick={() => choose(o)} state={given === null ? undefined : o === answer ? 'ok' : o === given ? 'no' : 'off'} />
        ))}
      </div>
      {given !== null && !right && (
        <div className="g1">
          <Reason>{`This is **${node.vi}**, and you are **${node.self}**.`}</Reason>
        </div>
      )}
    </Frame>
  )
}

/** One question after another. Missed ones come back at the end and do not count again. */
export function Exercises({ list, close, repeat, count = true, onOver }: { list: Exercise[]; close: string; repeat: boolean; count?: boolean; onOver: (right: boolean[]) => void }) {
  const [queue, setQueue] = useState(list)
  const [first, setFirst] = useState<boolean[]>([])
  const [turn, setTurn] = useState(0)
  const exercise = queue[0]
  if (!exercise) return null
  const onDone = (a: Answer) => {
    const fresh = first.length < list.length
    const results = fresh ? [...first, a.right] : first
    if (fresh && count) update((p) => study(p, exercise, a, new Date()))
    const next = [...queue.slice(1), ...(repeat && !a.right ? [exercise] : [])]
    setFirst(results)
    setQueue(next)
    setTurn(turn + 1)
    scrollTo(0, 0)
    if (!next.length) onOver(results)
  }
  return <ExerciseView key={turn} exercise={exercise} close={close} done={Math.min(turn, list.length)} total={list.length} onDone={onDone} />
}

/** A question about a text. */
export function Question({ close, done, total, question, options, answer, why, onDone }: { close: string; done: number; total: number; question: string; options: string[]; answer: number; why: string; onDone: (right: boolean) => void }): ReactNode {
  const [given, setGiven] = useState<string | null>(null)
  const right = given === options[answer]
  const next = () => onDone(right)
  useEnter(given === null ? undefined : next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Button onClick={next}>Continue</Button>}>
      <h1 className="ask g1">
        <Rich>{question}</Rich>
      </h1>
      <Choices options={options} answer={options[answer]} given={given} onAnswer={setGiven} />
      {given !== null && (
        <div className="g1">
          {right ? (
            <p className="text said">
              <Sign ok />
              <Rich>{why}</Rich>
            </p>
          ) : (
            <Reason>{why}</Reason>
          )}
        </div>
      )}
    </Frame>
  )
}
