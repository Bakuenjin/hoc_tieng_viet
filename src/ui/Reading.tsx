import { useMemo, useState } from 'react'
import { display, WORDS } from '../content/index'
import type { Chapter, Word } from '../content/types'
import { tr } from '../lib/lang'
import type { StoryPart } from '../lib/progress'
import { useProgress } from '../lib/store'
import { Back, Button, Check, Icon, Listen, Note, Rich, Section, Tap, Title, wordsOf } from './kit'
import { linesOf, usePlayAll } from './run/story'

/** Extras once the text is understood. */
const PARTS: { id: Exclude<StoryPart, 'talk'>; name: (c: Chapter) => string }[] = [
  { id: 'listen', name: () => tr('Listen without the text') },
  { id: 'questions', name: (c) => tr('The {0} questions again', c.story.questions.length) },
  { id: 'aloud', name: (c) => tr('Read aloud as {0}', c.story.part) },
  { id: 'swap', name: () => tr('Change the story') },
]

export function TextPage({ chapter }: { chapter: Chapter }) {
  const p = useProgress()
  const { story } = chapter
  const lines = useMemo(() => linesOf(chapter), [chapter])
  const player = usePlayAll(lines)
  const [english, setEnglish] = useState(false)
  const [open, setOpen] = useState<{ line: number; at: number; word: Word } | null>(null)
  const find = (t: string) => WORDS.get(t) ?? story.gloss.find((g) => g.vi === t)
  const done = p.stories[chapter.id] ?? {}
  let n = -1
  const back = <Back href={done.questions ? '#/look/texts' : '#/'}>{tr(done.questions ? 'My texts' : 'Your path')}</Back>
  if (!done.listen && !done.questions)
    return (
      <>
        {back}
        <Title sub={story.intro}>{story.title}</Title>
        <p className="text g1">{tr('First you only listen. The text comes right after.')}</p>
        <div className="g1">
          <Button href={`#/run/story/${chapter.id}/listen`} icon="listen">
            {tr('Listen')}
          </Button>
        </div>
      </>
    )
  return (
    <>
      {back}
      <div className="between">
        <h1 className="title">{story.title}</h1>
        <span className="g1">
          <Tap icon={player.at < 0 ? 'listen' : 'stop'} label={tr(player.at < 0 ? 'Play everything' : 'Stop')} onClick={() => (player.at < 0 ? void player.start() : player.halt())} />
        </span>
      </div>
      <p className="text g1">{story.intro}</p>
      <p className="text g1">{tr('Tap a word to look it up.')}</p>
      <div className="g1">
        <Check on={english} onClick={() => setEnglish(!english)}>
          {tr('English')}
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
                      {display(open.word.vi)}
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
      {done.questions ? (
        <Section title={tr('More with this text')} sub={tr('Any order, as often as you like')}>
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
      ) : (
        <div className="g2">
          <Button href={`#/run/story/${chapter.id}/questions`}>{tr('Answer {0} questions', story.questions.length)}</Button>
        </div>
      )}
      {story.tip && (
        <Note turn={-1.2}>
          <b className="strong">{story.tip.title}</b>
          {story.tip.body.map((b) => (
            <Rich key={b}>{b}</Rich>
          ))}
        </Note>
      )}
    </>
  )
}

