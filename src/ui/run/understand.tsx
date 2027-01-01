// Exercises that start with listening: what does it mean, what fits as an answer, which number was it.
import { useEffect, useRef, useState } from 'react'
import { play } from '../../lib/audio'
import { NO_AUTOFILL } from '../../lib/autofill'
import { sameNumber } from '../../lib/digits'
import { tr } from '../../lib/lang'
import { sound } from '../../lib/sounds'
import { Button, Hand, IconButton, Rich } from '../kit'
import { Choices, Echo, Right, ticked, type Props } from './exercises'
import { Frame, Next, Reason, useEnter } from './frame'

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
    setGiven(text)
    if (!sameNumber(text, item.digits!)) sound.wrong()
    void play(item.vi, item.voice)
  }
  const next = () => onDone({ right, given: given ?? '' })
  useEnter(given === null ? check : next)
  return (
    <Frame
      close={close}
      done={done}
      total={total}
      foot={
        given === null ? (
          <Button onClick={check} disabled={!text.trim()} icon="right">
            {tr('Check')}
          </Button>
        ) : (
          <Next onClick={next} />
        )
      }
    >
      <h1 className="ask g1">{tr('Which number is it?')}</h1>
      {given === null ? (
        <>
          <Again onPlay={(slow) => void play(item.vi, item.voice, slow)} />
          <div className="writing g1">
            <input ref={field} className="writeline numbers" inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} aria-label={tr('The number in digits')} {...NO_AUTOFILL} />
          </div>
        </>
      ) : (
        <>
          {!right && (
            <div className="g1">
              <Hand words={[{ text: given, mark: 'struck' }]} fresh />
            </div>
          )}
          <Right text={item.digits!} drawn={right ? 0 : undefined} />
          <Heard vi={item.vi} en={item.en} />
          {item.gap && item.digits && /\d/.test(item.gap.why) && (
            <p className="text g1">
              <Rich>{item.gap.why}</Rich>
            </p>
          )}
          <Echo item={item} />
        </>
      )}
    </Frame>
  )
}
