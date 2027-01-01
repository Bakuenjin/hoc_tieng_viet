import { useRef, useState } from 'react'
import { play } from '../lib/audio'
import { tr, type Lang, type Text } from '../lib/lang'
import { emptyProgress, readProgress, type Progress, type Settings } from '../lib/progress'
import { sound } from '../lib/sounds'
import { current, replace, saved, update, useProgress } from '../lib/store'
import { syncNow, useSync } from '../lib/sync'
import { Button, Check, Dialog, LinkRow, Message, Row, Section, Title } from './kit'
import { syncLine } from './Sync'
import { typesTelex } from './ViInput'

const SPEEDS = [
  { value: 0.7, label: 'Slow' },
  { value: 0.85, label: 'Calm' },
  { value: 1, label: 'Natural' },
] as const
const PAPERS: { value: Settings['theme']; label: Text }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'White' },
  { value: 'dark', label: 'Dark' },
]
/** Each one by its own name, so that nobody has to know the other. */
const LANGUAGES: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'de', label: 'Deutsch' },
]

function saveFile() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(current())], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `tieng-viet-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function SettingsPage() {
  const { settings } = useProgress()
  const set = (change: Partial<Settings>) => update((q) => ({ ...q, settings: { ...q.settings, ...change } }))
  const choose = async (lang: Lang) => {
    if (lang === settings.lang) return
    set({ lang })
    // The course is read in one language from the start.
    await saved()
    location.reload()
  }
  return (
    <>
      <Title>{tr('Settings')}</Title>
      <Section title={tr('Language')} sub={settings.lang === 'de' ? tr('Chapters 1 and 2 are in German. The ones after that are still in English.') : undefined}>
        <div className="checks g1" role="radiogroup" aria-label={tr('Language')}>
          {LANGUAGES.map((s) => (
            <Check key={s.value} radio w={5} on={settings.lang === s.value} onClick={() => void choose(s.value)}>
              <span lang={s.value}>{s.label}</span>
            </Check>
          ))}
        </div>
      </Section>
      <Section title={tr('Speech')}>
        <div className="checks g1" role="radiogroup" aria-label={tr('Speech')}>
          {SPEEDS.map((s) => (
            <Check key={s.value} radio w={4} on={settings.speed === s.value} onClick={() => (set({ speed: s.value }), void play('Con chào bố mẹ ạ.', 'm'))}>
              {tr(s.label)}
            </Check>
          ))}
        </div>
      </Section>
      <Section title={tr('Accents')} sub={tr('Plain keys become Vietnamese letters: as\u00a0is\u00a0á, aa\u00a0is\u00a0â, dd\u00a0is\u00a0đ.')}>
        <div className="checks g1">
          <Check on={typesTelex()} onClick={() => set({ telex: !typesTelex() })}>
            {tr('Type with Telex')}
          </Check>
        </div>
      </Section>
      <Section title={tr('Sounds')}>
        <div className="checks g1">
          <Check
            on={settings.sounds}
            onClick={() => {
              set({ sounds: !settings.sounds })
              sound.right()
            }}
          >
            {tr('Pen and paper')}
          </Check>
        </div>
      </Section>
      <Section title={tr('Paper')}>
        <div className="checks g1" role="radiogroup" aria-label={tr('Paper')}>
          {PAPERS.map((s) => (
            <Check key={s.value} radio w={4} on={settings.theme === s.value} onClick={() => set({ theme: s.value })}>
              {tr(s.label)}
            </Check>
          ))}
        </div>
      </Section>
      <SettingsMore />
    </>
  )
}

function SettingsMore() {
  const file = useRef<HTMLInputElement>(null)
  const sync = useSync()
  const all = !!sync.code
  const [message, setMessage] = useState('')
  const [ask, setAsk] = useState<'reset' | Progress | null>(null)

  const read = async (f: File | undefined) => {
    if (!f) return
    const data = await f.text().then(JSON.parse).then(readProgress, () => null)
    if (data) setAsk(data)
    else setMessage(tr('This is not a progress file from this app.'))
  }

  return (
    <>
      <Section title={tr('Your progress')} sub={tr(all ? 'Stored on this device and on the server.' : 'Stored on this device only.')}>
        {message && <Message>{message}</Message>}
        <ul>
          <Row href="#/sync" name={tr('Sync')} state={syncLine(sync)} />
        </ul>
        <div className="pair g1">
          <Button kind="second" w={6} onClick={saveFile}>
            {tr('Save a file')}
          </Button>
          <Button kind="second" w={6} onClick={() => file.current?.click()}>
            {tr('Load a file')}
          </Button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => (void read(e.target.files?.[0]), (e.target.value = ''))} />
        <p className="text g1">{tr('On an iPhone, add this app to the home screen. Safari clears websites that stay closed for a week, but not apps on the home screen.')}</p>
      </Section>
      <Section title={tr('More')}>
        <div className="g1">
          <LinkRow icon="fix" href="#/proof">
            {tr('Check all sentences')}
          </LinkRow>
        </div>
        <div className="g1">
          <LinkRow icon="repeat" onClick={() => setAsk('reset')}>
            {tr('Start over')}
          </LinkRow>
        </div>
      </Section>
      <p className="small pencil g1">{tr('Voices: VieNeu-TTS v3 Turbo, computer-made. Typefaces: Lexend and Playwrite DE Grund (OFL). Snail: Lucide (ISC).')}</p>
      <p className="small">
        <a className="link" href="licenses.txt" target="_blank" rel="noreferrer">
          {tr('All licences')}
        </a>
      </p>
      {ask && (
        <Dialog
          title={tr(ask === 'reset' ? 'Start over?' : 'Load this file?')}
          text={
            ask === 'reset'
              ? tr(all ? 'This deletes all progress on all your devices. It cannot be undone.' : 'This deletes all progress on this device. It cannot be undone.')
              : tr(all ? 'It replaces the progress on all your devices.' : 'It replaces the progress on this device.')
          }
          keep={tr('Keep it')}
          drop={tr(ask === 'reset' ? 'Delete' : 'Replace')}
          onKeep={() => setAsk(null)}
          onDrop={() => {
            const next = ask === 'reset' ? emptyProgress() : ask
            // The language belongs to whoever sits here, not to the file.
            replace({ ...next, settings: { ...next.settings, lang: current().settings.lang } })
            void syncNow()
            setAsk(null)
            setMessage(tr(ask === 'reset' ? 'Everything is new again.' : 'Progress loaded.'))
          }}
        />
      )}
    </>
  )
}
