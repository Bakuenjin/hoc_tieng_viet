import { useEffect, useMemo, useState } from 'react'
import { toneExamples, WORDS } from '../content/index'
import type { Chapter, Voice } from '../content/types'
import { play, preload } from '../lib/audio'
import { hearTone } from '../lib/progress'
import { shuffle } from '../lib/random'
import { update } from '../lib/store'
import { TONES, toneOf, type Tone } from '../lib/vi'
import { Frame, Main, NextLink, useEnter } from './Frame'
import { Sound, TONE_NAMES, ToneCurve, Vi } from './Vi'

const SOUND: Record<Tone, string> = {
  ngang: 'Level, fairly high',
  huyen: 'Low, gently falling',
  sac: 'Rising',
  hoi: 'Drops low, may rise a little at the end',
  nga: 'Rises, with a short catch in the throat',
  nang: 'Low, short, cut off',
}
const MARK: Record<Tone, string> = { ngang: 'a', huyen: 'à', sac: 'á', hoi: 'ả', nga: 'ã', nang: 'ạ' }

export function ToneIntro({ chapter }: { chapter: Chapter }) {
  const [phase, setPhase] = useState<'read' | 'quiz' | 'end'>('read')
  if (phase === 'quiz') return <Quiz onOver={() => (update((p) => ({ ...p, toneIntro: true })), setPhase('end'))} />
  if (phase === 'end')
    return (
      <Frame title="Six tones" foot={<NextLink chapter={chapter} />}>
        <div className="result">
          <h1>That is the idea</h1>
          <p>Nobody hears all six tones on the first day. The curve above every syllable reminds you, and tone training comes back in each chapter.</p>
        </div>
      </Frame>
    )
  return <Read onStart={() => setPhase('quiz')} />
}

function Read({ onStart }: { onStart: () => void }) {
  useEnter(onStart)
  useEffect(() => toneExamples.forEach((w) => (preload(w, 'm'), preload(w, 'f'))), [])
  return (
    <Frame title="Six tones" foot={<Main onClick={onStart}>Try it</Main>}>
      <div className="reading">
        <h1>The tone is part of the word</h1>
        <p>Say <b lang="vi" className="vi">bố</b> with a rising voice and it means father. With another tone it is a different word. Listen to all six. The curve shows what the voice does.</p>
        <ul className="tonelist">
          {toneExamples.map((w) => {
            const t = toneOf(w)
            return (
              <li key={w}>
                <ToneCurve tone={t} className="large" />
                <div>
                  <p><strong lang="vi">{TONE_NAMES[t]}</strong> <span className="markname" lang="vi">{MARK[t]}</span></p>
                  <p className="english">{SOUND[t]}</p>
                </div>
                <div className="toneword">
                  <Vi className="vi">{w}</Vi>
                  <small>{WORDS.get(w)!.en.split(',')[0]}</small>
                </div>
                <div className="sounds">
                  <Sound text={w} voice="m" caption="Him" label={`${w}, male voice`} />
                  <Sound text={w} voice="f" caption="Her" label={`${w}, female voice`} />
                </div>
              </li>
            )
          })}
        </ul>
        <h2>Letters that may surprise you</h2>
        <dl className="letters">
          <div><dt lang="vi">đ</dt><dd>like English d</dd></div>
          <div><dt lang="vi">d</dt><dd>like z</dd></div>
          <div><dt lang="vi">kh</dt><dd>like ch in Scottish "loch"</dd></div>
          <div><dt lang="vi">ph</dt><dd>like f</dd></div>
        </dl>
      </div>
    </Frame>
  )
}

function Quiz({ onOver }: { onOver: () => void }) {
  const list = useMemo(() => shuffle(toneExamples), [])
  const [i, setI] = useState(0)
  const w = list[i]
  const tone = toneOf(w)
  const voice: Voice = i % 2 ? 'f' : 'm'
  const options = useMemo(() => {
    const rest = shuffle(TONES.filter((t) => t !== tone)).slice(0, 2)
    return TONES.filter((t) => t === tone || rest.includes(t))
  }, [tone])
  return <ToneQuestion key={i} word={w} voice={voice} options={options} done={i / list.length} title="Six tones" onDone={() => (i + 1 < list.length ? setI(i + 1) : onOver())} />
}

function ToneQuestion({ word, voice, options, done, title, onDone }: { word: string; voice: Voice; options: Tone[]; done: number; title: string; onDone: () => void }) {
  const tone = toneOf(word)
  useEffect(() => void play(word, voice), [word, voice])
  return (
    <Frame title={title} done={done}>
      <TonePick word={word} voice={voice} options={options} onDone={(right) => (update((p) => hearTone(p, tone, right)), onDone())} />
    </Frame>
  )
}

function TonePick({ word, voice, options, onDone }: { word: string; voice: Voice; options: Tone[]; onDone: (right: boolean) => void }) {
  const tone = toneOf(word)
  const [given, setGiven] = useState<Tone | null>(null)
  useEnter(given ? () => onDone(given === tone) : undefined)
  return (
    <>
      <p className="kicker">Which curve do you hear?</p>
      <div className="sounds">
        <Sound big text={word} voice={voice} />
        <Sound big slow text={word} voice={voice} />
      </div>
      <div className="curves">
        {options.map((t) => (
          <button key={t} type="button" className={`option curveoption ${!given ? '' : t === tone ? 'right' : t === given ? 'wrong' : 'off'}`} disabled={!!given} onClick={() => setGiven(t)} aria-label={TONE_NAMES[t]}>
            <ToneCurve tone={t} className="large" />
            <span lang="vi">{TONE_NAMES[t]}</span>
          </button>
        ))}
      </div>
      {given && (
        <div className="inlineverdict">
          <p><strong>{given === tone ? 'Right.' : 'Not quite.'}</strong> <b lang="vi" className="vi">{word}</b> has the tone <span lang="vi">{TONE_NAMES[tone]}</span>: {SOUND[tone].toLowerCase()}.</p>
          <Main onClick={() => onDone(given === tone)}>Continue</Main>
        </div>
      )}
    </>
  )
}

