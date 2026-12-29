import type { Round } from '../content/types'
import { lesson } from '../lib/path'
import { topic } from '../lib/progress'
import { DRILL_NAMES } from '../lib/session'
import { useProgress } from '../lib/store'
import { Back, Boxes, Button, HandBox, Listen, Marks, Note, Rich, Section, Title } from './kit'

export function TopicPage({ round }: { round: Round }) {
  const p = useProgress()
  const { pattern, note } = round
  const state = topic(p, round.id)
  const { parts, done, next } = lesson(p, round)
  return (
    <>
      <Back href={state.passed ? '#/look/grammar' : '#/'}>{state.passed ? 'My grammar' : 'Your path'}</Back>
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
      {next && !state.passed ? (
        <Section title="Your lesson">
          <p className="lesson">
            <Boxes n={parts.length} done={done} label={`${done} of ${parts.length} parts done`} />
            <span className="text pencil">
              {done} of {parts.length} parts
            </span>
          </p>
          <p className="text strong g1">
            {done ? 'Next' : 'First'}: {DRILL_NAMES[next].toLowerCase()}
          </p>
          <div className="g1">
            <Button href={`#/run/grammar/${round.id}/${next}`}>{done ? 'Continue' : 'Start'}</Button>
          </div>
        </Section>
      ) : (
        <Section title="Practise again" sub="Any order, as often as you like">
          <ul>
            {parts.map((d) => (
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
      )}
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
