import { areaStatus, recommend, type Area } from '../lib/recommend'
import { explainSpot, openSpots } from '../lib/spots'
import { useProgress } from '../lib/store'
import { Button, Hand, Label, LinkRow, Mark, Patch, Rich, Row, Section, wordsOf } from './kit'

export const COLOR = { words: 'yellow', grammar: 'pink', tones: 'blue', reading: 'green' } as const
const AREAS: { id: Area; name: string }[] = [
  { id: 'words', name: 'Words' },
  { id: 'grammar', name: 'Grammar' },
  { id: 'tones', name: 'Tones' },
  { id: 'reading', name: 'Reading' },
]

export function Today() {
  const p = useProgress()
  const now = new Date()
  const tip = recommend(p, now)
  const status = areaStatus(p, now)
  const started = Object.keys(p.words).length > 0
  const open = openSpots(p)
  const spots = open.length
  const last = open.find((s) => !s.key.startsWith('tone:'))
  return (
    <>
      <div className="labelplace">
        <Label />
      </div>
      <p className="small pencil">{started ? 'Do this next' : 'Start here'}</p>
      <h1 className="title">
        <Mark color={COLOR[tip.area]}>{tip.title}</Mark>
      </h1>
      <p className="text g1">
        <Rich>{tip.why}</Rich>
      </p>
      <div className="pair g1">
        <Button href={tip.go} icon={tip.area === 'grammar' ? 'fix' : tip.area} w={7}>
          {tip.action}
        </Button>
        <Button href={tip.page} kind="second" w={5}>
          {tip.area === 'grammar' ? 'Explain' : 'Look first'}
        </Button>
      </div>
      <Section title="Or open any page">
        <ul>
          {AREAS.map((a) => (
            <Row key={a.id} href={`#/${a.id}`} name={a.name} state={status[a.id]} lead={<Patch icon={a.id} color={COLOR[a.id]} />} />
          ))}
        </ul>
      </Section>
      {/* On a computer both links stand on the cover, so the page has room for the last correction. */}
      <div className="narrow">
        <div className="g2">
          <LinkRow icon="fix" href="#/fixes">
            {spots ? `${spots} open ${spots === 1 ? 'correction' : 'corrections'}` : 'Corrections'}
          </LinkRow>
        </div>
        <div className="g1">
          <LinkRow icon="settings" href="#/settings">
            Settings
          </LinkRow>
        </div>
      </div>
      {last && (
        <div className="wide">
          <Section title="Your last correction">
            <div className="columns">
              <Hand pencil words={wordsOf(last.spot.bad).map((w) => ({ text: w.shown, mark: 'struck' }))} />
              <Hand words={wordsOf(last.spot.good).map((w) => ({ text: w.shown }))} />
            </div>
            <p className="small pencil">{explainSpot(last.key, last.spot)}</p>
          </Section>
        </div>
      )}
    </>
  )
}
