// The kinds of exercise. All share one frame and one way to correct.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { display, roundById } from '../../content/index'
import { cap, SELVES } from '../../content/people'
import type { Item, Line } from '../../content/types'
import { judge, sentenceIsRight } from '../../lib/answer'
import { play, preload } from '../../lib/audio'
import { accentMistakes, accentReason, closest, correct, edits, explain, worthMarking } from '../../lib/correct'
import { tr } from '../../lib/lang'
import { acceptedBy, accepts, gapCue, spotCue, type Exercise } from '../../lib/session'
import { redPen } from '../../lib/redpen'
import { decisive, point } from '../../lib/scene'
import { sound } from '../../lib/sounds'
import { current, update } from '../../lib/store'
import { study, type Answer } from '../../lib/study'
import { normalize, plain, syllables, tokens, unglue } from '../../lib/vi'
import { FamilyTree } from '../Family'
import { Button, Hand, HandBox, HandSentence, Icon, IconButton, Listen, Laid, Rich, Sign, Tap, TextLink, Tools, Weighed, wordsOf, type HandWord } from '../kit'
import { useRecorder } from '../recorder'
import { typesTelex, ViInput } from '../ViInput'
import { Desk, helpersOf, linesIn, Solution, useEcho, useLines } from './desk'
import { Frame, Next, Reason, useDigits, useEnter, type Done } from './frame'
import { useSlips } from './slips'
import { Digits, Mean, ReplyTo } from './understand'
import { Written } from './written'

export interface Props<T extends Exercise['type']> {
  exercise: Extract<Exercise, { type: T }>
  close: string
  done: Done
  total: number
  onDone: (a: Answer) => void
  /** In a conversation: what was just said to the learner. */
  they?: Line
}

/** More circles than this would hide the sentence. Then the red accents speak for themselves. */
const RINGS = 3

/** Listen, slowly, and say it yourself. */
export function Echo({ item }: { item: Item }) {
  const r = useRecorder()
  return (
    <div className="taps g1">
      <Listen text={item.vi} voice={item.voice} />
      <Listen text={item.vi} voice={item.voice} slow />
      {r.supported && <Tap icon={r.active === 0 ? 'stop' : 'record'} label={tr(r.active === 0 ? 'Stop recording' : 'Record yourself')} onClick={() => void r.toggle(0)} />}
      {r.takes[0] && <TextLink onClick={() => r.listen(0)}>{tr('Play mine')}</TextLink>}
    </div>
  )
}

/** The right sentence, underlined twice. What it means only comes now, unless it was part of the task. `drawn`: the answer was right, so the lines are drawn now, after so many ms. */
export const Right = ({ text, en, drawn }: { text: string; en?: string; drawn?: number }) => {
  const double = drawn === undefined ? 'still' : 'fresh'
  const heard = useRef(false)
  useLayoutEffect(() => {
    if (drawn === undefined || heard.current) return
    heard.current = true
    sound.right(drawn)
  }, [drawn])
  return (
    <>
      <div className="said g1">
        <Sign ok fresh={double === 'fresh'} />
        <HandSentence text={text} double={double} late={drawn} />
      </div>
      {en && <p className="small pencil">{en}</p>}
    </>
  )
}

/** A tick or a stroke, where the pen has nothing else to do. */
export const ticked = (right: boolean) => (right ? sound.stroke(0, 150, 1) : sound.wrong())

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
    case 'mean':
      return <Mean {...props} exercise={exercise} />
    case 'reply':
      return <ReplyTo {...props} exercise={exercise} />
    case 'digits':
      return <Digits {...props} exercise={exercise} />
    default:
      return <Build {...props} exercise={exercise} />
  }
}

/** The usual sentence has an "ạ" or an "I" that was left out. That is no mistake, but worth knowing. */
const politer = (given: string, model: string) => {
  const [g, m] = [tokens(given), tokens(model)]
  return m.length > g.length && (m.includes('ạ') && !g.includes('ạ') || SELVES.includes(m[0]) && m.slice(1).join(' ') === g.join(' '))
}

function Build({ exercise: { type, item, tiles, topicId }, close, done, total, onDone, they }: Props<'say' | 'change' | 'hear'>) {
  const [typing, setTyping] = useState(current().settings.typing)
  const [chosen, setChosen] = useState<number[]>([])
  const [text, setText] = useState('')
  const [result, setResult] = useState<{ right: boolean; given: string; accents?: 'missing' | 'wrong'; /** So many lines were there when it was checked. They stay. */ lines: number } | null>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const given = typing ? text : chosen.map((i) => tiles[i]).join(' ')

  useEffect(() => {
    if (type === 'hear') void play(item.vi, item.voice)
    if (they) void play(they.vi, they.voice)
  }, [item, type, they])
  useEffect(() => {
    if (typing) field.current?.focus({ preventScroll: true })
  }, [typing])

  // Heard is heard: only the sentence that was said is right.
  const accepted = type === 'hear' ? [item.vi] : acceptedBy(item)
  const check = () => {
    if (result || !given.trim()) return
    const v = typing ? judge(given, accepted) : accepts(item, given, type === 'hear') ? 'right' : 'wrong'
    setResult({ right: sentenceIsRight(v), given: typing ? unglue(given) : given, accents: v === 'plain' ? 'missing' : v === 'accents' ? 'wrong' : undefined, lines: linesIn(area.current!) })
    void play(item.vi, item.voice)
  }
  const next = () => onDone({ right: !!result?.right, given: result?.given ?? '' })
  useEnter(result ? next : check)

  const area = useRef<HTMLDivElement>(null)
  const lines = useLines(area, typing ? item.vi.split(' ') : tokens(item.vi).map(display), !typing)
  const slips = useSlips({ tiles, chosen, lines, onChange: setChosen })
  const echo = useEcho(item)

  const switchInput = () => {
    update((p) => ({ ...p, settings: { ...p.settings, typing: !typing } }))
    setTyping(!typing)
    setText('')
    setChosen([])
  }

  // With wrong accents, the sentence is the one that has the same letters.
  const same = result?.accents ? accepted.filter((a) => plain(a) === plain(result.given)).sort((a, b) => accentMistakes(result.given, a).length - accentMistakes(result.given, b).length)[0] : undefined
  // Right with a word the course does not teach: then it stays exactly as it was written.
  const ownWay = result?.right && !same && !accepted.some((a) => normalize(a) === normalize(result.given))
  const target = !result ? item.vi : ownWay ? cap(result.given.trim().replace(/[.?!]*$/, '')) + (item.vi.match(/[.?!]+$/)?.[0] ?? '') : (same ?? closest(result.given, accepted))
  const accents = result?.accents === 'wrong' ? accentMistakes(result.given, target) : []
  const fix = result && !result.right ? correct(result.given, target) : null
  // A transformation is about one rule, and the sentence names it. Nothing is said twice.
  const rule = item.gap?.why ?? roundById(topicId)?.pattern.remember
  // One reason, in one place. Where the pen can only say what it did, the rule follows.
  const why = !result ? '' : accents.length ? accentReason(accents) : explain(item, result.given, target, typing, rule)
  // Typed text stays as it was written, with its capitals and full stops.
  const typed = result?.given.trim().replace(/\s+/g, ' ') ?? ''
  const asWritten = typing && typed.split(' ').length === syllables(typed).length
  const own = asWritten ? wordsOf(typed).map((w) => w.shown) : tokens(typed).map((w, i) => (i === 0 ? cap(display(w)) : display(w)))
  const plan = fix && !fix.move ? edits(result!.given, target, typing) : []
  const written = tokens(typed)
  const wanted = wordsOf(target)
  const moved = fix?.move
  const goesTo = moved && wanted[moved.to > moved.from ? moved.to - 1 : moved.to].shown.replace(/[.,?!]+$/, '')
  const mine: HandWord[] = accents.length
    ? (asWritten ? typed.split(' ') : syllables(typed)).map((text, at) => {
        const m = accents.find((x) => x.at === at)
        return { text, right: m?.right, mark: m && accents.length <= RINGS ? 'ring' : undefined }
      })
    : moved
      ? [...own, null].flatMap((text, i): HandWord[] => [...(i === moved.to ? [{ text: goesTo!, mark: 'added' as const, moved: true }] : []), ...(text === null ? [] : [i === moved.from ? { text, mark: 'struck' as const, moved: true } : { text }])])
      : plan.length
        ? plan.flatMap((e): HandWord[] => {
            if (e.kind === 'missing') return worthMarking(plan) ? [{ text: wanted[e.to].shown.replace(/[.,?!]+$/, ''), mark: 'added' }] : []
            if (e.kind === 'extra') return [{ text: own[e.at], mark: 'struck' }]
            return [{ text: own[e.at], right: written[e.at] === wanted[e.to].token ? undefined : wanted[e.to].token }]
          })
        : own.map((text, i) => ({ text, mark: fix?.struck.includes(i) ? 'struck' : undefined }))

  // A forgotten last word goes in front of the full stop or question mark, not behind it.
  mine.forEach((w, i) => {
    const stop = w.mark === 'added' && i > 0 && !mine[i + 1] ? mine[i - 1].text.match(/[.?!]+$/)?.[0] : undefined
    if (!stop) return
    mine[i - 1] = { ...mine[i - 1], text: mine[i - 1].text.slice(0, -stop.length) }
    mine[i] = { ...w, text: w.text + stop }
  })

  // The sentence as it is written, syllable by syllable, so its lines break where they broke while writing.
  const words = typing && !moved ? inPairs(mine).flatMap((w) => (w.mark === 'added' ? [w] : w.text.split(' ').map((text) => ({ ...w, text })))) : inPairs(mine)
  const hears = type === 'hear'
  const other = result?.right && normalize(target) !== normalize(item.vi)
  const en = type === 'say' ? undefined : item.en
  const lesson = result?.right ? (accents.length ? why : rule) : why

  return (
    <Desk
      close={close}
      done={done}
      total={total}
      typed={typing}
      scene={
        <>
          {they && (
            <p className="text said">
              <Listen text={they.vi} voice={they.voice} margin />
              {they.who}:{' '}
              <b className="vi" lang="vi">
                {they.vi}
              </b>
            </p>
          )}
          <p className="text">{type === 'say' ? <Weighed text={item.ask} spans={decisive(item.ask)} /> : hears ? tr('Write what you hear') : <Weighed text={item.from!.task} spans={point(item.from!.task)} />}</p>
        </>
      }
      task={
        hears ? (
          <Tools list={echo.sound} />
        ) : type === 'say' ? (
          <h1 className="head">{item.en}</h1>
        ) : (
          <h1 className="head ink" lang="vi">
            {item.from!.vi}
          </h1>
        )
      }
      answer={
        <div ref={area}>
          {result ? (
            <div className="said">
              <Sign ok={result.right} fresh />
              <Written words={words} lines={result.lines} right={result.right} />
            </div>
          ) : typing ? (
            <ViInput field={field} value={text} onChange={setText} label={tr('Your sentence in Vietnamese')} rows={lines} hint={`${tr("Accents don't count here. Try them anyway.")}${typesTelex() ? ` ${tr('Telex works: as is á.')}` : ''}`} />
          ) : (
            slips.line
          )}
        </div>
      }
      helpers={helpersOf(hears ? [] : echo.sound, result ? echo.record : [{ icon: typing ? 'slips' : 'keys', label: tr(typing ? 'Use word slips' : 'Type it'), onClick: switchInput }])}
      action={
        result ? (
          <Next onClick={next} />
        ) : (
          <Button onClick={check} disabled={!given.trim()} icon="right">
            {tr('Check')}
          </Button>
        )
      }
      below={
        result ? (
          <>
            {!result.right || result.accents === 'missing' ? <Solution text={target} en={en} /> : en && <p className="small pencil">{en}</p>}
            {result.accents === 'missing' && <p className="small pencil">{tr('Compare the accents.')}</p>}
            {other && (
              <p className="small pencil">
                {tr(politer(result.given, item.vi) ? 'Even more polite' : 'Also right')}: <span lang="vi">{item.vi}</span>
              </p>
            )}
            {lesson && (
              <p className="text because">
                <Rich>{lesson}</Rich>
              </p>
            )}
            {they && (
              <p className="small pencil g1">
                {they.who}: {they.en}
              </p>
            )}
            {echo.mine}
          </>
        ) : typing ? undefined : (
          slips.bank
        )
      }
    />
  )
}

/** Words that take the place of others stand over them one by one. Any other words that are missing together are written together. */
function inPairs(words: HandWord[]): HandWord[] {
  const out: HandWord[] = []
  for (let i = 0; i < words.length; ) {
    const run = (mark: string, from: number) => {
      let n = from
      while (words[n]?.mark === mark && !words[n].moved) n++
      return words.slice(from, n)
    }
    const struck = run('struck', i)
    const added = run('added', i + struck.length)
    if (!added.length) out.push(...(struck.length ? struck : [words[i]]))
    else if (struck.length === added.length) struck.forEach((w, n) => out.push(w, added[n]))
    else out.push(...struck, { ...added[0], text: added.map((w) => w.text).join(' ') })
    i += Math.max(1, struck.length + added.length)
  }
  return out
}

function Gap({ exercise: { item, options }, close, done, total, onDone }: Props<'gap'>) {
  const at = item.gap!.at
  const answer = tokens(item.vi)[at]
  const cue = gapCue(item)
  const [given, setGiven] = useState<string | null>(null)
  const right = given === answer
  const choose = (o: string) => {
    if (given !== null) return
    setGiven(o)
    if (o !== answer) sound.wrong()
    void play(item.vi, item.voice)
  }
  useDigits(options.length, (i) => choose(options[i]), given === null)
  const next = () => onDone({ right, given: given ?? '' })
  useEnter(given === null ? undefined : next)
  const words: HandWord[] = wordsOf(item.vi).map((w, i) => (i === at ? { text: '', mark: 'gap' } : { text: w.shown }))
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Next onClick={next} />}>
      <h1 className="ask g1">{cue === item.ask ? <Weighed text={cue} spans={decisive(cue)} /> : cue}</h1>
      {given === null ? (
        <div className="g1">
          <Hand words={words} />
        </div>
      ) : (
        <div className="hasgap">
          <Right text={item.vi} en={cue === item.en ? undefined : item.en} drawn={right ? 0 : undefined} />
        </div>
      )}
      <div className="frame answers">
        {options.map((o) => (
          <HandBox key={o} text={display(o)} onClick={() => choose(o)} state={given === null ? undefined : o === answer ? 'ok' : o === given ? 'no' : 'off'} />
        ))}
      </div>
      {given !== null && (
        <>
          <div className="g1">
            <Reason ok={right}>{item.gap!.why}</Reason>
          </div>
          <Echo item={item} />
        </>
      )}
    </Frame>
  )
}

function Spot({ exercise: { item }, close, done, total, onDone }: Props<'spot'>) {
  const words = useMemo(() => wordsOf(item.wrong!.vi), [item])
  const at = item.wrong!.at
  const cue = spotCue(item)
  const [given, setGiven] = useState<number | null>(null)
  // With two swapped words, both are the mistake.
  const right = given !== null && [at, ...(item.wrong!.also ?? [])].includes(given)
  const choose = (i: number) => {
    if (given !== null) return
    setGiven(i)
    void play(item.vi, item.voice)
  }
  useDigits(words.length, choose, given === null)
  const next = () => onDone({ right, given: given === null ? '' : words[given].token })
  useEnter(given === null ? undefined : next)
  const marked: HandWord[] = words.map((w, i) => ({ text: w.shown, mark: i === (right ? given : at) ? 'ring' : undefined }))
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Next onClick={next} />}>
      {cue && (
        <p className="text g1">
          <Weighed text={cue} spans={decisive(cue)} />
        </p>
      )}
      <h1 className={`ask ${cue ? '' : 'g1'}`}>{tr('Tap the mistake')}</h1>
      {/* Without its meaning, "I have three sisters" would be no mistake at all. */}
      <p className="text">{tr('It should mean: {0}', item.en)}</p>
      <div className="g1">
        {given === null ? <Laid words={words.map((w, i) => ({ text: w.shown, label: w.token, onTap: () => choose(i) }))} /> : <Hand words={marked} fresh />}
      </div>
      {given !== null && (
        <>
          <div className="g1">
            <Reason ok={right}>{item.wrong!.why}</Reason>
          </div>
          <Right text={item.vi} drawn={right ? redPen(marked).total : undefined} />
          <Echo item={item} />
        </>
      )}
    </Frame>
  )
}

/** Answers in words. Picking one does not count yet, Check does. */
export function Choices({ options, answer, onAnswer, given, vi }: { options: string[]; answer: string; given: string | null; onAnswer: (o: string) => void; vi?: boolean }) {
  const [on, setOn] = useState<string | null>(null)
  useDigits(options.length, (i) => setOn(options[i]), given === null)
  useEnter(given === null && on ? () => onAnswer(on) : undefined)
  return (
    <>
      {options.map((o) => (
        <button key={o} type="button" className={`choice ${given === null ? (on === o ? 'on' : '') : o === answer ? 'ok' : o === given ? 'no' : 'off'}`} aria-pressed={on === o} disabled={given !== null} onClick={() => setOn(o)}>
          <span lang={vi ? 'vi' : undefined}>
            <Rich>{cap(o)}</Rich>
          </span>
          {given !== null && (o === answer || o === given) && <Icon name={o === answer ? 'right' : 'wrong'} />}
        </button>
      ))}
      {given === null && (
        <div className="foot">
          <Button icon="right" disabled={!on} onClick={() => on && onAnswer(on)}>
            {tr('Check')}
          </Button>
        </div>
      )}
    </>
  )
}

function Who({ exercise: { item, options }, close, done, total, onDone }: Props<'who'>) {
  const [given, setGiven] = useState<string | null>(null)
  const right = given === item.who
  useEffect(() => void play(item.vi, item.voice), [item])
  const next = () => onDone({ right, given: given ?? '' })
  useEnter(given === null ? undefined : next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Next onClick={next} />}>
      <h1 className="ask g1">{tr('Who is talking to whom?')}</h1>
      {given === null ? (
        <div className="buttons g1">
          <IconButton icon="listen" label={tr('Play again')} caption={tr('Again')} onClick={() => void play(item.vi, item.voice)} />
          <IconButton icon="slow" label={tr('Play slowly')} caption={tr('Slowly')} onClick={() => void play(item.vi, item.voice, true)} />
        </div>
      ) : (
        <Right text={item.vi} en={item.en} drawn={right ? 0 : undefined} />
      )}
      <Choices
        options={options}
        answer={item.who!}
        given={given}
        onAnswer={(o) => {
          setGiven(o)
          if (o !== item.who) sound.wrong()
          void play(item.vi, item.voice)
        }}
      />
      {given !== null && <Echo item={item} />}
    </Frame>
  )
}

function Family({ exercise: { node, ask, options }, close, done, total, onDone }: Props<'family'>) {
  const answer = ask === 'them' ? node.vi : node.self
  const [given, setGiven] = useState<string | null>(null)
  const right = given === answer
  const choose = (o: string) => {
    if (given !== null) return
    setGiven(o)
    if (o === answer) sound.right()
    else sound.wrong()
  }
  useDigits(options.length, (i) => choose(options[i]), given === null)
  const next = () => onDone({ right, given: given ?? '' })
  useEnter(given === null ? undefined : next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Next onClick={next} />}>
      <h1 className="ask g1">{tr(ask === 'them' ? 'What do you call this person?' : 'What do you call yourself with this person?')}</h1>
      <FamilyTree focus={node} />
      <div className="frame">
        {options.map((o) => (
          <HandBox key={o} text={o} w={4} onClick={() => choose(o)} state={given === null ? undefined : o === answer ? 'ok' : o === given ? 'no' : 'off'} />
        ))}
      </div>
      {given !== null && (
        <div className="g1">
          <Reason ok={right}>{tr('This is **{0}**, and you are **{1}**.', node.vi, node.self)}</Reason>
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
  return <ExerciseView key={turn} exercise={exercise} close={close} done={first} total={list.length} onDone={onDone} />
}

/** A question about a text. */
export function Question({ close, done, total, question, options, answer, why, onDone }: { close: string; done: number; total: number; question: string; options: string[]; answer: number; why: string; onDone: (right: boolean) => void }): ReactNode {
  const [given, setGiven] = useState<string | null>(null)
  const right = given === options[answer]
  const next = () => onDone(right)
  useEnter(given === null ? undefined : next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Next onClick={next} />}>
      <h1 className="ask g1">
        <Rich>{question}</Rich>
      </h1>
      <Choices
        options={options}
        answer={options[answer]}
        given={given}
        onAnswer={(o) => {
          setGiven(o)
          ticked(o === options[answer])
        }}
      />
      {given !== null && (
        <div className="g1">
          <Reason ok={right}>{why}</Reason>
        </div>
      )}
    </Frame>
  )
}
