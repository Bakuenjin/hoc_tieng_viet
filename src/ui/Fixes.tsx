import { explainSpot, openSpots, TONE_WORD, tonesOf } from '../lib/spots'
import { useProgress } from '../lib/store'
import { Back, Button, Hand, LinkRow, Staff, Title, wordsOf } from './kit'

export function FixesPage() {
  const spots = openSpots(useProgress())
  return (
    <>
      <Back href="#/practise">Practise</Back>
      <Title sub={spots.length ? 'Three good days, and a line is gone.' : 'Nothing goes wrong again and again right now. Mistakes that repeat show up here.'}>Corrections</Title>
      {spots.length > 0 && (
        <>
          <div className="columns ruled g1">
            <span className="small strong">You wrote</span>
            <span className="small strong">Correct</span>
          </div>
          {spots.map(({ key, spot }) => {
            const tones = key.startsWith('tone:')
            return (
              <section key={key} className="fix">
                {tones ? (
                  <div className="columns g1">
                    {tonesOf(key).map((t) => (
                      <span key={t} className="fixtone">
                        <Staff tone={t} w={2} h={2} />
                        <span className="text strong" lang="vi">
                          {TONE_WORD[t]}
                        </span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="columns">
                    <Hand pencil words={wordsOf(spot.bad).map((w) => ({ text: w.shown, mark: 'struck' }))} />
                    <Hand words={wordsOf(spot.good).map((w) => ({ text: w.shown }))} />
                  </div>
                )}
                <p className="small pencil">{explainSpot(key, spot)}</p>
                <LinkRow icon={tones ? 'listen' : 'repeat'} href={`#/run/fix/${encodeURIComponent(key)}`}>
                  {tones ? 'Listen to 6 words' : 'Practise 5 sentences'}
                </LinkRow>
              </section>
            )
          })}
          {spots.length > 1 && (
            <div className="g2">
              <Button href="#/run/fix/all" icon="fix">
                Work through all {spots.length}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  )
}
