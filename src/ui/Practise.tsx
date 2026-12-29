import { finishedRounds } from '../lib/path'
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
        <Title sub="What you learn comes back here, so it stays. Finish your first step, then there is something to practise.">Practise</Title>
        <div className="g1">
          <Button href="#/" w={8}>
            To your path
          </Button>
        </div>
      </>
    )
  return (
    <>
      <h1 className="title">Practise</h1>
      {known > 0 && (
        <>
          <h2 className="ask g1">{due ? <Mark color="yellow">{`Refresh ${due} ${due === 1 ? 'word' : 'words'}`}</Mark> : 'All words are fresh'}</h2>
          <p className="text">{due ? 'A few minutes now, and they stay.' : 'Nothing has to be refreshed today.'}</p>
          <div className="g1">
            <Button href="#/run/refresh" icon="repeat" w={9} kind={due ? 'main' : 'second'}>
              {due ? 'Refresh' : 'Practise anyway'}
            </Button>
          </div>
        </>
      )}
      {spots.length > 0 && (
        <Section title="Your weak spots">
          <ul>
            {spots.slice(0, SHOWN).map(({ key, spot }) => {
              const tone = key.startsWith('tone:')
              return <Row key={key} href={`#/run/fix/${encodeURIComponent(key)}`} name={spotTitle(key, spot)} state={`Wrong ${wrongCount(spot)} of the last ${spot.last.length} times`} lead={<Patch icon={tone ? 'tones' : 'fix'} color={tone ? 'blue' : 'pink'} />} />
            })}
          </ul>
          <div className="g1">
            <LinkRow icon="fix" href="#/fixes">
              {spots.length > SHOWN ? `All ${spots.length} corrections` : 'See the corrections'}
            </LinkRow>
          </div>
        </Section>
      )}
      <Section title="Anything you have finished">
        <ul>
          {topics > 0 && <Row href="#/run/mixed" name="Mixed sentences" state={topics === 1 ? 'From your first topic' : `From ${topics} topics`} lead={<Patch icon="mix" color="pink" />} />}
          <Row href="#/run/tones/mix" name="All six tones" state="12 words to hear" lead={<Patch icon="listen" color="blue" />} />
        </ul>
      </Section>
    </>
  )
}
