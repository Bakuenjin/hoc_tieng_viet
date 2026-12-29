import { useState } from 'react'
import { toneExamples, WORDS } from '../content/index'
import type { Voice } from '../content/types'
import { play } from '../lib/audio'
import { TONE_SETS } from '../lib/session'
import { TONE_WORD } from '../lib/spots'
import { update, useProgress } from '../lib/store'
import { TONES, toneOf, type Tone } from '../lib/vi'
import { Back, Button, Section, Staff, Tap, Title } from './kit'

export const TONE_HOW: Record<Tone, string> = {
  ngang: 'Level, fairly high',
  huyen: 'Low, gently falling',
  sac: 'Rising',
  hoi: 'Drops low, may rise a little',
  nga: 'Rises, with a catch',
  nang: 'Low, short, cut off',
}

export function TonesPage() {
  const [next, setNext] = useState<Voice>('m')
  const { heard } = useProgress()
  return (
    <>
      <Back href={heard ? '#/look' : '#/'}>{heard ? 'Look up' : 'Your path'}</Back>
      <Title sub={heard ? 'The tone is part of the word.' : 'The tone is part of the word. Tap each one and just listen.'}>Six tones</Title>
      <ul>
        {toneExamples.map((w) => {
          const t = toneOf(w)
          return (
            <li key={w} className="tonerow">
              <Staff tone={t} w={3} h={2} />
              <span>
                <span className="head" lang="vi">
                  {TONE_WORD[t]}
                </span>
                <span className="small pencil nowrap">{TONE_HOW[t]}</span>
              </span>
              <span className="head vi" lang="vi">
                {w}
              </span>
              <Tap
                icon="listen"
                label={`Play ${w}, ${WORDS.get(w)!.en}. A different voice each time`}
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
        <Section title="Train your ears">
          <div className="pair g1">
            <Button href="#/run/tones/mix" icon="listen" w={9}>
              Listen to 12 words
            </Button>
            <Button href="#/tones/pairs" kind="second" w={3}>
              Pairs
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
            I heard all six
          </Button>
        </div>
      )}
      <Section title="Letters that may surprise you">
        <dl className="letters">
          {[
            ['đ', 'like English d'],
            ['d', 'like z'],
            ['kh', 'like ch in Scottish “loch”'],
            ['ph', 'like f'],
          ].map(([l, how]) => (
            <div key={l}>
              <dt className="head vi" lang="vi">
                {l}
              </dt>
              <dd className="text">{how}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </>
  )
}

export function PairsPage() {
  const p = useProgress()
  const heard = TONES.filter((t) => p.tones[t]?.total)
  return (
    <>
      <Back href="#/tones">Tones</Back>
      <Title sub="Same letters, different tone. Pick a line to train it.">Close pairs</Title>
      <ul>
        {TONE_SETS.map((s, i) => (
          <li key={s[0].vi} className="row">
            <a href={`#/run/tones/${i}`} aria-label={`Train ${s.map((w) => w.vi).join(', ')}`}>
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
        <Section title="What you hear">
          {heard.map((t) => (
            <p key={t} className="between g1">
              <span className="text" lang="vi">
                {TONE_WORD[t]}
              </span>
              <span className="text pencil">
                {p.tones[t]!.right} of {p.tones[t]!.total} right
              </span>
            </p>
          ))}
        </Section>
      )}
    </>
  )
}
