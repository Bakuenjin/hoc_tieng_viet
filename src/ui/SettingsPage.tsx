import { useRef, useState } from 'react'
import { play } from '../lib/audio'
import { emptyProgress, readProgress } from '../lib/progress'
import { current, update, useProgress } from '../lib/store'

const SPEEDS = [
  { value: 0.75, label: 'Slow' },
  { value: 0.85, label: 'Calm' },
  { value: 1, label: 'Natural' },
]

export function SettingsPage() {
  const p = useProgress()
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const set = (change: Partial<typeof p.settings>) => update((q) => ({ ...q, settings: { ...q.settings, ...change } }))

  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(current())], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `tieng-viet-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const load = async (f: File | undefined) => {
    if (!f) return
    let data = null
    try {
      data = readProgress(JSON.parse(await f.text()))
    } catch {
      // handled below
    }
    if (!data) return setMessage('This file is not a saved progress file from this app.')
    if (!confirm('Replace the progress on this device with the one from the file?')) return
    const loaded = data
    update(() => loaded)
    setMessage('Progress loaded.')
  }

  return (
    <div className="page settings">
      <h1>Settings</h1>
      <section>
        <h2>Speech</h2>
        <div className="segments" role="group" aria-label="Speech speed">
          {SPEEDS.map((s) => (
            <button key={s.value} type="button" aria-pressed={p.settings.speed === s.value} onClick={() => (set({ speed: s.value }), void play('Con chào bố mẹ ạ.', 'm'))}>{s.label}</button>
          ))}
        </div>
      </section>
      <section>
        <h2>Your progress</h2>
        <p>It is stored in this browser only. Use a file to back it up or to move to another device.</p>
        <div className="actions left">
          <button type="button" className="button quiet" onClick={save}>Save to a file</button>
          <button type="button" className="button quiet" onClick={() => file.current?.click()}>Load from a file</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => (void load(e.target.files?.[0]), (e.target.value = ''))} />
        </div>
        {message && <p role="status">{message}</p>}
        <p className="hint">On iPhone and iPad, add the app to the home screen. Safari may clear the data of websites that have not been opened for a week, but not of apps on the home screen.</p>
      </section>
      <section>
        <h2>For testing</h2>
        <label className="switch"><input type="checkbox" checked={p.settings.unlockAll} onChange={(e) => set({ unlockAll: e.target.checked })} /> Open all chapters and steps</label>
        <p><a className="textlink" href="#/proof">Check all sentences as a native speaker</a></p>
      </section>
      <section>
        <h2>Start over</h2>
        <button type="button" className="button danger" onClick={() => confirm('Delete all progress on this device? This cannot be undone.') && update(() => emptyProgress())}>Delete progress</button>
      </section>
      <p className="hint">Voices: VieNeu-TTS v3 Turbo (Apache 2.0), computer-generated. Typeface: Be Vietnam Pro (OFL).</p>
    </div>
  )
}
