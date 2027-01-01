// Exercises that start with listening: what does it mean, what fits as an answer, which number was it.
import { useEffect, useRef, useState } from 'react'
import { play } from '../../lib/audio'
import { NO_AUTOFILL } from '../../lib/autofill'
import { sameNumber } from '../../lib/digits'
import { tr } from '../../lib/lang'
import { sound } from '../../lib/sounds'
import { Button, IconButton, Rich, Sign, Tools } from '../kit'
import { Desk, helpersOf, Solution, useEcho } from './desk'
import { Choices, Echo, ticked, type Props } from './exercises'
import { Frame, Next, Reason, useEnter } from './frame'
import { Written } from './written'

const Again = ({ onPlay }: { onPlay: (slow: boolean) => void }) => (
  <div className="buttons g1">
    <IconButton icon="listen" label={tr('Play again')} caption={tr('Again')} onClick={() => onPlay(false)} />
    <IconButton icon="slow" label={tr('Play slowly')} caption={tr('Slowly')} onClick={() => onPlay(true)} />
  </div>
)

/** What was said, in print: handwriting is for what the learner writes. */
const Heard = ({ vi, en }: { vi: string; en?: string }) => (
  <div className="g1">
    <p className="text strong" lang="vi">
      {vi}
    </p>
    {en && <p className="small pencil">{en}</p>}
  </div>
)

export function Mean({ exercise: { item, options }, close, done, total, onDone }: Props<'mean'>) {
  const [given, setGiven] = useState<string | null>(null)
  const right = given === item.en
  useEffect(() => void play(item.vi, item.voice), [item])
  const next = () => onDone({ right, given: given ?? '' })
  useEnter(given === null ? undefined : next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Next onClick={next} />}>
      <h1 className="ask g1">{tr('What does it mean?')}</h1>
      {given === null ? <Again onPlay={(slow) => void play(item.vi, item.voice, slow)} /> : <Heard vi={item.vi} />}
      <Choices
        options={options}
        answer={item.en}
        given={given}
        onAnswer={(o) => {
          setGiven(o)
          if (o !== item.en) sound.wrong()
          void play(item.vi, item.voice)
        }}
      />
      {given !== null && <Echo item={item} />}
    </Frame>
  )
}

export function ReplyTo({ exercise: { item, options }, close, done, total, onDone }: Props<'reply'>) {
  const { to, why } = item.reply!
  const [given, setGiven] = useState<string | null>(null)
  const right = given === item.vi
  useEffect(() => void play(to.vi, to.voice), [to])
  const next = () => onDone({ right, given: given ?? '' })
  useEnter(given === null ? undefined : next)
  return (
    <Frame close={close} done={done} total={total} foot={given === null ? undefined : <Next onClick={next} />}>
      <h1 className="ask g1">{tr('What do you answer?')}</h1>
      {given === null ? (
        <Again onPlay={(slow) => void play(to.vi, to.voice, slow)} />
      ) : (
        <Heard vi={to.vi} en={to.en} />
      )}
      <Choices
        vi
        options={options}
        answer={item.vi}
        given={given}
        onAnswer={(o) => {
          setGiven(o)
          ticked(o === item.vi)
          void play(item.vi, item.voice)
        }}
      />
      {given !== null && (
        <>
          <p className="small pencil">{item.en}</p>
          <div className="g1">
            <Reason ok={right}>{why}</Reason>
          </div>
          <Echo item={item} />
        </>
      )}
    </Frame>
  )
}

export function Digits({ exercise: { item }, close, done, total, onDone }: Props<'digits'>) {
  const [text, setText] = useState('')
  const [given, setGiven] = useState<string | null>(null)
  const field = useRef<HTMLInputElement>(null)
  const right = given !== null && sameNumber(given, item.digits!)
  useEffect(() => void play(item.vi, item.voice), [item])
  useEffect(() => field.current?.focus({ preventScroll: true }), [])
  const check = () => {
    if (!text.trim()) return
    setGiven(text.trim())
    void play(item.vi, item.voice)
  }
  const next = () => onDone({ right, given: given ?? '' })
  useEnter(given === null ? check : next)
  const echo = useEcho(item)
  const why = item.gap && /\d/.test(item.gap.why) ? item.gap.why : undefined
  return (
    <Desk
      close={close}
      done={done}
      total={total}
      typed
      scene={<p className="text">{tr('Which number is it?')}</p>}
      task={<Tools list={echo.sound} />}
      answer={
        given === null ? (
          <div className="writing">
            <input ref={field} className="writeline numbers" inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} aria-label={tr('The number in digits')} {...NO_AUTOFILL} />
          </div>
        ) : (
          <div className="said">
            <Sign ok={right} fresh />
            <Written words={right ? [{ text: given }] : [{ text: given, mark: 'struck' }, { text: item.digits!, mark: 'added' }]} lines={1} right={right} />
          </div>
        )
      }
      helpers={given === null ? undefined : helpersOf(echo.record)}
      action={
        given === null ? (
          <Button onClick={check} disabled={!text.trim()} icon="right">
            {tr('Check')}
          </Button>
        ) : (
          <Next onClick={next} />
        )
      }
      below={
        given !== null && (
          <>
            <Solution text={item.vi} en={item.en} />
            {why && (
              <p className="text because">
                <Rich>{why}</Rich>
              </p>
            )}
            {echo.mine}
          </>
        )
      }
    />
  )
}
