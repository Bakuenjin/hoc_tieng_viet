import { useState } from 'react'
import { toneExamples, WORDS } from '../content/index'
import type { Voice } from '../content/types'
import { play } from '../lib/audio'
import { tr } from '../lib/lang'
import { toneCount } from '../lib/progress'
import { TONE_SETS } from '../lib/session'
import { TONE_HOW, TONE_WORD } from '../lib/spots'
import { update, useProgress } from '../lib/store'
import { TONES, toneOf } from '../lib/vi'
import { Back, Button, Section, Staff, Tap, Title } from './kit'

const LETTERS = [
  ['đ', 'like English d'],
  ['d', 'like z'],
  ['kh', 'like ch in Scottish “loch”'],
  ['ph', 'like f'],
] as const

export function TonesPage() {
  const [next, setNext] = useState<Voice>('m')
  const { heard } = useProgress()
  return (
    <>
      <Back href={heard ? '#/look' : '#/'}>{tr(heard ? 'Look up' : 'Your path')}</Back>
      <Title sub={tr(heard ? 'The tone is part of the word.' : 'The tone is part of the word. Tap each one and just listen.')}>{tr('Six tones')}</Title>
      <ul>
        {toneExamples.map((w) => {
          const t = toneOf(w)
          return (
            <li key={w} className="tonerow">
              <Staff tone={t} w={3} h={2} word={w} />
              <span>
                <span className="head" lang="vi">
                  {TONE_WORD[t]}
                </span>
                <span className="small pencil nowrap">{tr(TONE_HOW[t])}</span>
              </span>
              <span className="head vi" lang="vi">
                {w}
              </span>
              <Tap
                icon="listen"
                label={tr('Play {0}, {1}. A different voice each time', w, WORDS.get(w)!.en)}
                onClick={() => {
                  void play(w, next)
                  setNext(next === 'm' ? 'f' : 'm')
                }}
              />
            </li>
          )
        })}
      </ul>
      {heard ? (
        <Section title={tr('Train your ears')}>
          <div className="pair g1">
            <Button href="#/run/tones/mix" icon="listen" w={9}>
              {tr('Listen to 12 words')}
            </Button>
            <Button href="#/tones/pairs" kind="second" w={3}>
              {tr('Pairs')}
            </Button>
          </div>
        </Section>
      ) : (
        <div className="g2">
          <Button
            icon="right"
            onClick={() => {
              update((q) => ({ ...q, heard: true }))
              location.hash = '#/'
            }}
          >
            {tr('I heard all six')}
          </Button>
        </div>
      )}
      <Section title={tr('Letters that may surprise you')}>
        <dl className="letters">
          {LETTERS.map(([l, how]) => (
            <div key={l}>
              <dt className="head vi" lang="vi">
                {l}
              </dt>
              <dd className="text">{tr(how)}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </>
  )
}

export function PairsPage() {
  const p = useProgress()
  const heard = TONES.map((tone) => ({ tone, ...toneCount(p, tone) })).filter((t) => t.total)
  return (
    <>
      <Back href="#/tones">{tr('Tones')}</Back>
      <Title sub={tr('Same letters, different tone. Pick a line to train it.')}>{tr('Close pairs')}</Title>
      <ul>
        {TONE_SETS.map((s, i) => (
          <li key={s[0].vi} className="row">
            <a href={`#/run/tones/${i}`} aria-label={tr('Train {0}', s.map((w) => w.vi).join(', '))}>
              <span>
                <span className="head vi" lang="vi">
                  {s.map((w) => w.vi).join('  ')}
                </span>
                <span className="small pencil">{s.map((w) => w.en.split(',')[0]).join(', ')}</span>
              </span>
              <span className="tap">
                <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9.5 5L16.5 12L9.5 19" />
                </svg>
              </span>
            </a>
          </li>
        ))}
      </ul>
      {heard.length > 0 && (
        <Section title={tr('What you hear')}>
          {heard.map((t) => (
            <p key={t.tone} className="between g1">
              <span className="text" lang="vi">
                {TONE_WORD[t.tone]}
              </span>
              <span className="text pencil">
                {tr('{0} of {1} right', t.right, t.total)}
              </span>
            </p>
          ))}
        </Section>
      )}
    </>
  )
}
