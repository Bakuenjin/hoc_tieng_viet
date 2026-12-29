import { CHAPTERS, ROUNDS } from '../content/index'
import type { Round } from '../content/types'
import { mood, RULES, topic, wordsForTopic } from '../lib/progress'
import { DRILL_NAMES, drillsOf } from '../lib/session'
import { useProgress } from '../lib/store'
import { Back, Button, HandBox, LinkRow, Listen, Marks, Note, Rich, Row, Section, Title } from './kit'

const MOOD = { new: 'New', started: 'Started', works: 'Works', shaky: 'Needs care' } as const

export function GrammarIndex() {
  const p = useProgress()
  return (
    <>
      <Title sub="Open whatever you like.">Grammar</Title>
      <ul>
        {ROUNDS.map((r) => {
          const m = mood(p, r.id)
          return <Row key={r.id} href={`#/grammar/${r.id}`} name={r.pattern.title} state={MOOD[m]} sign={m === 'works' ? true : m === 'shaky' ? false : undefined} />
        })}
      </ul>
      <Section title="Test yourself" sub={`${RULES.testSize} sentences you have never seen. A pass counts as known.`}>
        <ul>
          {CHAPTERS.map((c) => {
            const t = p.tests[c.id]
            return <Row key={c.id} href={`#/run/test/${c.id}`} name={c.title} state={t ? `Best: ${t.best} of ${RULES.testSize}` : 'Not tried yet'} sign={t?.passed || undefined} />
          })}
        </ul>
      </Section>
    </>
  )
}

export function TopicPage({ round }: { round: Round }) {
  const p = useProgress()
  const { pattern, note } = round
  const state = topic(p, round.id)
  const words = wordsForTopic(p, round)
  return (
    <>
      <Back href="#/grammar">Grammar</Back>
      <Title
        sub={
          <Rich>{pattern.lead}</Rich>
        }
      >
        {pattern.title}
      </Title>
      <div className="frames">
        {pattern.frames.map((f) => (
          <div key={f.en}>
            <div className="frame">
              {f.slots.map((s, i) => (
                <HandBox key={i} text={s.vi} label={s.label} hot={s.hot} />
              ))}
            </div>
            <p className="text">{f.en}</p>
          </div>
        ))}
      </div>
      {words.known / words.all < 0.6 && (
        <div className="g1">
          <p className="text">
            {words.missing.length} of its {words.all} words are new to you.
          </p>
          <LinkRow icon="words" href={`#/words/${round.id}`}>
            Learn them first
          </LinkRow>
        </div>
      )}
      <Section title="Exercises" sub="Any order, as often as you like">
        <ul>
          {drillsOf(round).map((d) => (
            <li key={d} className="drill">
              <a href={`#/run/grammar/${round.id}/${d}`}>
                <span className="text">{DRILL_NAMES[d]}</span>
                <Marks results={state.drills[d] ?? []} />
              </a>
            </li>
          ))}
        </ul>
        <div className="g1">
          <Button href={`#/run/grammar/${round.id}/mix`} icon="mix">
            Mix them all
          </Button>
        </div>
      </Section>
      <Note>
        <b className="strong">Remember</b>
        <Rich>{pattern.remember}</Rich>
      </Note>
      <Section title="More examples">
        {pattern.examples.map((e) => (
          <div key={e.vi} className="said g1">
            <Listen text={e.vi} voice={e.voice} margin />
            <p className="text strong vi" lang="vi">
              {e.vi}
            </p>
            <p className="small pencil">
              {e.en} · {e.scene}
            </p>
          </div>
        ))}
      </Section>
      {(pattern.notes.length > 0 || note) && (
        <Section title={note?.title ?? 'Good to know'}>
          {[...(note?.body ?? []), ...pattern.notes].map((b) => (
            <p key={b} className="text g1">
              <Rich>{b}</Rich>
            </p>
          ))}
        </Section>
      )}
    </>
  )
}
