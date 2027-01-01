import { finishedRounds } from '../lib/path'
import { tr } from '../lib/lang'
import { dueWords, secureWords } from '../lib/progress'
import { openSpots, spotTitle, wrongCount } from '../lib/spots'
import { useProgress } from '../lib/store'
import { Button, LinkRow, Mark, Patch, Row, Section, Title } from './kit'

const SHOWN = 3

/** Everything that was already learned, the most urgent first. */
export function Practise() {
  const p = useProgress()
  const due = dueWords(p, new Date()).length
  const known = secureWords(p).length
  const spots = openSpots(p)
  const topics = finishedRounds(p).length
  if (!p.heard && !known)
    return (
      <>
        <Title sub={tr('What you learn comes back here, so it stays. Finish your first step, then there is something to practise.')}>{tr('Practise')}</Title>
        <div className="g1">
          <Button href="#/" w={8}>
            {tr('To your path')}
          </Button>
        </div>
      </>
    )
  return (
    <>
      <h1 className="title">{tr('Practise')}</h1>
      {known > 0 && (
        <>
          <h2 className="ask g1">{due ? <Mark color="yellow">{tr(due === 1 ? 'Refresh {0} word' : 'Refresh {0} words', due)}</Mark> : tr('All words are fresh')}</h2>
          <p className="text">{tr(due ? 'A few minutes now, and they stay.' : 'Nothing has to be refreshed today.')}</p>
          <div className="g1">
            <Button href="#/run/refresh" icon="repeat" w={9} kind={due ? 'main' : 'second'}>
              {tr(due ? 'Refresh' : 'Practise anyway')}
            </Button>
          </div>
        </>
      )}
      {spots.length > 0 && (
        <Section title={tr('Your weak spots')}>
          <ul>
            {spots.slice(0, SHOWN).map(({ key, spot }) => {
              const tone = key.startsWith('tone:')
              return <Row key={key} href={`#/run/fix/${encodeURIComponent(key)}`} name={spotTitle(key, spot)} state={tr('Wrong {0} of the last {1} times', wrongCount(spot), spot.last.length)} lead={<Patch icon={tone ? 'tones' : 'fix'} color={tone ? 'blue' : 'pink'} />} />
            })}
          </ul>
          <div className="g1">
            <LinkRow icon="fix" href="#/fixes">
              {spots.length > SHOWN ? tr('All {0} corrections', spots.length) : tr('See the corrections')}
            </LinkRow>
          </div>
        </Section>
      )}
      <Section title={tr('Anything you have finished')}>
        <ul>
          {topics > 0 && <Row href="#/run/mixed" name={tr('Mixed sentences')} state={tr(topics === 1 ? 'From your first topic' : 'From {0} topics', topics)} lead={<Patch icon="mix" color="pink" />} />}
          <Row href="#/run/tones/mix" name={tr('All six tones')} state={tr('12 words to hear')} lead={<Patch icon="listen" color="blue" />} />
        </ul>
      </Section>
    </>
  )
}
