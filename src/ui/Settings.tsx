import { useRef, useState } from 'react'
import { play } from '../lib/audio'
import { emptyProgress, readProgress, type Progress, type Settings } from '../lib/progress'
import { sound } from '../lib/sounds'
import { current, replace, update, useProgress } from '../lib/store'
import { syncNow, useSync } from '../lib/sync'
import { Button, Check, Dialog, LinkRow, Message, Row, Section, Title } from './kit'
import { syncLine } from './Sync'

const SPEEDS = [
  { value: 0.7, label: 'Slow' },
  { value: 0.85, label: 'Calm' },
  { value: 1, label: 'Natural' },
]
const PAPERS: { value: Settings['theme']; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'White' },
  { value: 'dark', label: 'Dark' },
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
  return (
    <>
      <Title>Settings</Title>
      <Section title="Speech">
        <div className="checks g1" role="radiogroup" aria-label="Speech">
          {SPEEDS.map((s) => (
            <Check key={s.value} radio w={4} on={settings.speed === s.value} onClick={() => (set({ speed: s.value }), void play('Con chào bố mẹ ạ.', 'm'))}>
              {s.label}
            </Check>
          ))}
        </div>
      </Section>
      <Section title="Sounds">
        <div className="checks g1">
          <Check
            on={settings.sounds}
            onClick={() => {
              set({ sounds: !settings.sounds })
              sound.right()
            }}
          >
            Pen and paper
          </Check>
        </div>
      </Section>
      <Section title="Paper">
        <div className="checks g1" role="radiogroup" aria-label="Paper">
          {PAPERS.map((s) => (
            <Check key={s.value} radio w={4} on={settings.theme === s.value} onClick={() => set({ theme: s.value })}>
              {s.label}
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
  const where = sync.code ? 'on all your devices' : 'on this device'
  const [message, setMessage] = useState('')
  const [ask, setAsk] = useState<'reset' | Progress | null>(null)

  const read = async (f: File | undefined) => {
    if (!f) return
    const data = await f.text().then(JSON.parse).then(readProgress, () => null)
    if (data) setAsk(data)
    else setMessage('This is not a progress file from this app.')
  }

  return (
    <>
      <Section title="Your progress" sub={sync.code ? 'Stored on this device and on the server.' : 'Stored on this device only.'}>
        {message && <Message>{message}</Message>}
        <ul>
          <Row href="#/sync" name="Sync" state={syncLine(sync)} />
        </ul>
        <div className="pair g1">
          <Button kind="second" w={6} onClick={saveFile}>
            Save a file
          </Button>
          <Button kind="second" w={6} onClick={() => file.current?.click()}>
            Load a file
          </Button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => (void read(e.target.files?.[0]), (e.target.value = ''))} />
        <p className="text g1">On an iPhone, add this app to the home screen. Safari clears websites that stay closed for a week, but not apps on the home screen.</p>
      </Section>
      <Section title="More">
        <div className="g1">
          <LinkRow icon="fix" href="#/proof">
            Check all sentences
          </LinkRow>
        </div>
        <div className="g1">
          <LinkRow icon="repeat" onClick={() => setAsk('reset')}>
            Start over
          </LinkRow>
        </div>
      </Section>
      <p className="small pencil g1">Voices: VieNeu-TTS v3 Turbo, computer-made. Typefaces: Lexend and Playwrite Việt Nam (OFL). Snail: Lucide (ISC).</p>
      <p className="small">
        <a className="link" href="licenses.txt" target="_blank" rel="noreferrer">
          All licences
        </a>
      </p>
      {ask && (
        <Dialog
          title={ask === 'reset' ? 'Start over?' : 'Load this file?'}
          text={ask === 'reset' ? `This deletes all progress ${where}. It cannot be undone.` : `It replaces the progress ${where}.`}
          keep="Keep it"
          drop={ask === 'reset' ? 'Delete' : 'Replace'}
          onKeep={() => setAsk(null)}
          onDrop={() => {
            replace(ask === 'reset' ? emptyProgress() : ask)
            void syncNow()
            setAsk(null)
            setMessage(ask === 'reset' ? 'Everything is new again.' : 'Progress loaded.')
          }}
        />
      )}
    </>
  )
}
