import { useMemo, useState } from 'react'
import { CHAPTERS, WORDS } from '../content/index'
import type { Chapter, Word } from '../content/types'
import { readable, type StoryPart } from '../lib/progress'
import { useProgress } from '../lib/store'
import { Back, Button, Check, Icon, LinkRow, Listen, Note, Rich, Row, Section, Tap, Title, wordsOf } from './kit'
import { linesOf, usePlayAll } from './run/story'

const percent = (x: number) => `${Math.round(x * 100)} %`

export function ReadingIndex() {
  const p = useProgress()
  return (
    <>
      <Title sub="Short conversations, made of the words you learn here.">Reading</Title>
      <ul>
        {CHAPTERS.map((c) => (
          <Row key={c.id} href={`#/reading/${c.id}`} name={c.story.title} state={`You know ${percent(readable(p, c))} of the words`} sign={p.stories[c.id]?.questions || undefined} />
        ))}
      </ul>
    </>
  )
}

const PARTS: { id: StoryPart; name: (c: Chapter) => string }[] = [
  { id: 'listen', name: () => 'Listen without the text' },
  { id: 'questions', name: (c) => `Answer ${c.story.questions.length} questions` },
  { id: 'aloud', name: (c) => `Read aloud as ${c.story.part}` },
  { id: 'swap', name: () => 'Change the story' },
]

export function TextPage({ chapter }: { chapter: Chapter }) {
  const p = useProgress()
  const { story } = chapter
  const lines = useMemo(() => linesOf(chapter), [chapter])
  const player = usePlayAll(lines)
  const [english, setEnglish] = useState(false)
  const [open, setOpen] = useState<{ line: number; at: number; word: Word } | null>(null)
  const find = (t: string) => WORDS.get(t) ?? story.gloss.find((g) => g.vi === t)
  const share = readable(p, chapter)
  const done = p.stories[chapter.id] ?? {}
  let n = -1
  return (
    <>
      <Back href="#/reading">Reading</Back>
      <div className="between">
        <h1 className="title">{story.title}</h1>
        <span className="g1">
          <Tap icon={player.at < 0 ? 'listen' : 'stop'} label={player.at < 0 ? 'Play everything' : 'Stop'} onClick={() => (player.at < 0 ? void player.start() : player.halt())} />
        </span>
      </div>
      <p className="text g1">{story.intro}</p>
      <p className="text g1">{share < 0.6 ? `You know ${percent(share)} of the words, so this one is hard. Tap any word.` : 'Tap a word to look it up.'}</p>
      <div className="g1">
        <Check on={english} onClick={() => setEnglish(!english)}>
          English
        </Check>
      </div>
      {story.scenes.map((s, si) => (
        <div key={si}>
          {s.title && (
            <h2 className="head ruled g2">
              <span>{s.title}</span>
            </h2>
          )}
          {s.lines.map((l) => {
            const line = ++n
            return (
              <div key={line} className={`line ${line === player.at ? 'playing' : ''}`}>
                <Listen text={l.vi} voice={l.voice} margin />
                <p className="small pencil" lang="vi">
                  {l.who}
                </p>
                <p className="speech" lang="vi">
                  {wordsOf(l.vi).map((w, at) => {
                    const word = find(w.token)
                    const on = open?.line === line && open.at === at
                    return (
                      <span key={at}>
                        {at > 0 && ' '}
                        {word ? (
                          <button type="button" className={`word ${on ? 'on' : ''}`} aria-expanded={on} onClick={() => setOpen(on ? null : { line, at, word })}>
                            {w.shown}
                          </button>
                        ) : (
                          w.shown
                        )}
                      </span>
                    )
                  })}
                </p>
                {english && <p className="small pencil">{l.en}</p>}
                {open?.line === line && (
                  <Note turn={1}>
                    <b lang="vi" className="vi strong">
                      {open.word.vi}
                    </b>
                    {open.word.en}
                    {open.word.note && (
                      <>
                        . <Rich>{open.word.note}</Rich>
                      </>
                    )}
                  </Note>
                )}
              </div>
            )
          })}
        </div>
      ))}
      <Section title="Exercises" sub="Any order, as often as you like">
        <ul>
          {PARTS.map((x) => (
            <li key={x.id} className="drill">
              <a href={`#/run/story/${chapter.id}/${x.id}`}>
                <span className="text">{x.name(chapter)}</span>
                {done[x.id] && <Icon name="right" />}
              </a>
            </li>
          ))}
        </ul>
      </Section>
      {story.tip && (
        <Note turn={-1.2}>
          <b className="strong">{story.tip.title}</b>
          {story.tip.body.map((b) => (
            <Rich key={b}>{b}</Rich>
          ))}
        </Note>
      )}
      {share < 0.95 && (
        <div className="g1">
          <LinkRow icon="words" href="#/words">
            Learn more of its words
          </LinkRow>
        </div>
      )}
      <div className="g1">
        <Button href={`#/run/story/${chapter.id}/questions`}>Answer the questions</Button>
      </div>
    </>
  )
}

