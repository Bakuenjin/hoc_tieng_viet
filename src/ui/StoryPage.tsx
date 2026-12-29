import { useEffect, useMemo, useRef, useState } from 'react'
import { display, WORDS } from '../content/index'
import type { Chapter, Line, Word } from '../content/types'
import { play, preload, stop } from '../lib/audio'
import { swapSession } from '../lib/session'
import { update } from '../lib/store'
import { tokens } from '../lib/vi'
import { Choice, ExerciseRun } from './ExerciseView'
import { Frame, Main, NextLink, useEnter } from './Frame'
import { Icon } from './icons'
import { NoteBox } from './PatternPage'
import { Rich, Sound, Vi } from './Vi'

type Part = 'listen' | 'read' | 'questions' | 'aloud' | 'swap' | 'end'

export function StoryPage({ chapter }: { chapter: Chapter }) {
  const [part, setPart] = useState<Part>('listen')
  const { story } = chapter
  const go = (p: Part) => {
    stop()
    scrollTo(0, 0)
    setPart(p)
  }
  switch (part) {
    case 'listen':
      return <ListenFirst chapter={chapter} onNext={() => go('read')} />
    case 'read':
      return <Read chapter={chapter} onNext={() => go('questions')} />
    case 'questions':
      return <Questions chapter={chapter} onNext={() => go('aloud')} />
    case 'aloud':
      return <Aloud chapter={chapter} onNext={() => go('swap')} />
    case 'swap':
      return <Swap chapter={chapter} onNext={() => (update((p) => ({ ...p, stories: { ...p.stories, [chapter.id]: true } })), go('end'))} />
    case 'end':
      return (
        <Frame title={story.title} foot={<NextLink chapter={chapter} />}>
          <div className="result">
            <h1>You read a whole conversation</h1>
            <p>Almost every word in it was one you had learned before. The final check now uses the same words in sentences you have not seen.</p>
            {story.tip && <NoteBox note={story.tip} />}
          </div>
        </Frame>
      )
  }
}

const allLines = (c: Chapter) => c.story.scenes.flatMap((s) => s.lines)

/** Plays the conversation line by line and reports the current one. */
function usePlayAll(lines: Line[]) {
  const [at, setAt] = useState(-1)
  const run = useRef(0)
  const halt = () => {
    run.current++
    setAt(-1)
    stop()
  }
  const start = async () => {
    const mine = ++run.current
    for (let i = 0; i < lines.length; i++) {
      if (run.current !== mine) return
      setAt(i)
      await play(lines[i].vi, lines[i].voice)
      await new Promise((r) => setTimeout(r, 350))
    }
    if (run.current === mine) setAt(-1)
  }
  useEffect(() => () => void run.current++, [])
  useEffect(() => lines.forEach((l) => preload(l.vi, l.voice)), [lines])
  return { at, start, halt }
}

const PlayAll = ({ at, start, halt }: ReturnType<typeof usePlayAll>) => (
  <button type="button" className="button quiet" onClick={() => (at < 0 ? void start() : halt())}>
    <Icon name={at < 0 ? 'play' : 'stop'} size={18} /> {at < 0 ? 'Play the conversation' : 'Stop'}
  </button>
)

function ListenFirst({ chapter, onNext }: { chapter: Chapter; onNext: () => void }) {
  const lines = useMemo(() => allLines(chapter), [chapter])
  const player = usePlayAll(lines)
  useEnter(onNext)
  return (
    <Frame title={chapter.story.title} foot={<Main onClick={onNext}>Show the text</Main>}>
      <div className="result">
        <h1>{chapter.story.title}</h1>
        <p>{chapter.story.intro}</p>
        <p>Listen once without the text. You know almost every word, so see how much you catch.</p>
        <PlayAll {...player} />
        {player.at >= 0 && <p className="speaking" lang="vi">{lines[player.at].who}</p>}
      </div>
    </Frame>
  )
}

function Read({ chapter, onNext }: { chapter: Chapter; onNext: () => void }) {
  const { story } = chapter
  const lines = useMemo(() => allLines(chapter), [chapter])
  const player = usePlayAll(lines)
  const [english, setEnglish] = useState(false)
  const [word, setWord] = useState<{ key: string; word: Word } | null>(null)
  const find = (t: string) => WORDS.get(t) ?? story.gloss.find((g) => g.vi === t)
  let n = -1
  return (
    <Frame title={story.title} foot={<Main onClick={onNext}>I understand it</Main>}>
      <div className="reading">
        <h1>{story.title}</h1>
        <p>{story.intro} Tap a word to see what it means.</p>
        <div className="tools">
          <PlayAll {...player} />
          <label className="switch"><input type="checkbox" checked={english} onChange={(e) => setEnglish(e.target.checked)} /> English</label>
        </div>
        {story.scenes.map((s, si) => (
          <section key={si}>
            {s.title && <h2>{s.title}</h2>}
            <ul className="dialogue">
              {s.lines.map((l) => {
                const index = ++n
                return (
                  <li key={index} className={index === player.at ? 'playing' : ''}>
                    <Sound text={l.vi} voice={l.voice} />
                    <div>
                      <small lang="vi">{l.who}</small>
                      <p className="sentence small">
                        <Tappable text={l.vi} known={find} open={word?.key.startsWith(`${index}:`) ? word.key : ''} onTap={(k, w) => setWord(word?.key === `${index}:${k}` ? null : { key: `${index}:${k}`, word: w })} line={index} />
                      </p>
                      {word?.key.startsWith(`${index}:`) && <p className="gloss"><b lang="vi" className="vi">{word.word.vi}</b> {word.word.en}</p>}
                      {english && <p className="english">{l.en}</p>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </Frame>
  )
}

/** Splits the line into learned words but keeps its punctuation and capitals. */
function Tappable({ text, known, open, line, onTap }: { text: string; known: (t: string) => Word | undefined; open: string; line: number; onTap: (k: number, w: Word) => void }) {
  const parts: { shown: string; token: string }[] = []
  const raw = text.split(' ')
  let i = 0
  for (const t of tokens(text)) {
    const size = t.split(' ').length
    parts.push({ shown: raw.slice(i, i + size).join(' '), token: t })
    i += size
  }
  return (
    <span lang="vi">
      {parts.map((p, k) => {
        const w = known(p.token)
        return (
          <span key={k}>
            {k > 0 && ' '}
            {w ? <button type="button" className={`tap ${open === `${line}:${k}` ? 'on' : ''}`} onClick={() => onTap(k, w)}>{p.shown}</button> : p.shown}
          </span>
        )
      })}
    </span>
  )
}

function Questions({ chapter, onNext }: { chapter: Chapter; onNext: () => void }) {
  const list = chapter.story.questions
  const [queue, setQueue] = useState(list)
  const [turn, setTurn] = useState(0)
  const q = queue[0]
  return (
    <Choice
      key={turn}
      title={chapter.story.title}
      done={1 - queue.length / list.length}
      kicker={q.question}
      options={q.options}
      answer={q.answer}
      why={q.why}
      onDone={(right) => {
        const next = right ? queue.slice(1) : [...queue.slice(1), q]
        setTurn(turn + 1)
        if (next.length) setQueue(next)
        else onNext()
      }}
    />
  )
}

function Aloud({ chapter, onNext }: { chapter: Chapter; onNext: () => void }) {
  const lines = useMemo(() => allLines(chapter).filter((l) => l.who === chapter.story.part), [chapter])
  const recorder = useRecorder()
  useEnter(onNext)
  return (
    <Frame title={chapter.story.title} foot={<Main onClick={onNext}>Continue</Main>}>
      <div className="reading">
        <h1>Now you are {display(chapter.story.part.toLowerCase())}</h1>
        <p>Listen, say it, compare. {recorder.supported ? 'Recordings stay on this device and are gone when you leave the page.' : 'Recording is not available here. It needs a secure address (https), so just read aloud.'}</p>
        {recorder.problem && <p className="banner">{recorder.problem}</p>}
        <ul className="dialogue aloud">
          {lines.map((l, i) => (
            <li key={i}>
              <div>
                <p className="sentence small"><Vi tones>{l.vi}</Vi></p>
                <p className="english">{l.en}</p>
                <div className="sounds">
                  <Sound text={l.vi} voice={l.voice} />
                  <Sound slow text={l.vi} voice={l.voice} />
                  {recorder.supported && (
                    <button type="button" className={`sound ${recorder.active === i ? 'recording' : ''}`} onClick={() => void recorder.toggle(i)} aria-label={recorder.active === i ? 'Stop recording' : 'Record yourself'} title={recorder.active === i ? 'Stop' : 'Record'}>
                      <Icon name={recorder.active === i ? 'stop' : 'mic'} size={20} />
                    </button>
                  )}
                  {recorder.takes[i] && <button type="button" className="textlink" onClick={() => recorder.listen(i)}>Play mine</button>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  )
}

function useRecorder() {
  const supported = !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window
  const [active, setActive] = useState<number | null>(null)
  const [takes, setTakes] = useState<Record<number, string>>({})
  const [problem, setProblem] = useState('')
  const media = useRef<MediaRecorder | null>(null)
  const mine = useRef<HTMLAudioElement | null>(null)
  const urls = useRef<string[]>([])

  useEffect(
    () => () => {
      if (media.current?.state === 'recording') media.current.stop()
      mine.current?.pause()
      urls.current.forEach((u) => URL.revokeObjectURL(u))
    },
    [],
  )

  const toggle = async (i: number) => {
    if (media.current?.state === 'recording') {
      media.current.stop()
      return
    }
    stop()
    mine.current?.pause()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream)
      const parts: Blob[] = []
      r.ondataavailable = (e) => parts.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const url = URL.createObjectURL(new Blob(parts, { type: r.mimeType }))
        urls.current.push(url)
        setTakes((t) => ({ ...t, [i]: url }))
        setActive(null)
      }
      media.current = r
      r.start()
      setActive(i)
      setProblem('')
    } catch {
      setProblem('The microphone is blocked. Allow it in the browser to compare yourself, or just read aloud.')
    }
  }
  const listen = (i: number) => {
    stop()
    mine.current?.pause()
    mine.current = new Audio(takes[i])
    void mine.current.play()
  }
  return { supported, active, takes, problem, toggle, listen }
}

function Swap({ chapter, onNext }: { chapter: Chapter; onNext: () => void }) {
  const [started, setStarted] = useState(false)
  const exercises = useMemo(() => swapSession(chapter), [chapter])
  useEnter(started ? undefined : () => setStarted(true))
  if (started) return <ExerciseRun title={chapter.story.title} exercises={exercises} repeat onOver={onNext} />
  return (
    <Frame title={chapter.story.title} foot={<Main onClick={() => setStarted(true)}>Start</Main>}>
      <div className="result">
        <h1>Change the story</h1>
        <p><Rich>{chapter.story.swap.task}</Rich></p>
      </div>
    </Frame>
  )
}
