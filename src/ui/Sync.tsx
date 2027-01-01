// The same progress on several devices. Without an account, only with a code.
import { useState } from 'react'
import { NO_AUTOFILL } from '../lib/autofill'
import { CODE_LENGTH, digitsOf, groupsOf } from '../lib/exchange'
import { connect, erase, makeCode, stopSync, useSync, type SyncState } from '../lib/sync'
import { Back, Button, Dialog, LinkRow, Message, Section, Sign, Title } from './kit'
import './sync.css'

const FAR = 'The server cannot be reached. Try again later.'

/** One digit in each box. With `onChange`, it can be written in. */
function Code({ digits, onChange }: { digits: string; onChange?: (digits: string) => void }) {
  const full = digits.length === CODE_LENGTH
  return (
    <div className={`code g1 ${full ? 'full' : ''}`} role={onChange ? undefined : 'img'} aria-label={onChange ? undefined : `Your code: ${groupsOf(digits).join(' ')}`}>
      {[0, 5, 10, 15].map((start) => (
        <span key={start} className={`five ${digits.length < start + 5 ? 'open' : ''}`} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={start + i === digits.length ? 'next' : ''}>
              <span className="head">{digits[start + i]}</span>
            </span>
          ))}
        </span>
      ))}
      {onChange && (
        <input
          value={digits}
          onChange={(e) => onChange(digitsOf(e.target.value))}
          // Always goes on at the end, because that is where the blue box is.
          onSelect={(e) => {
            const { value, selectionStart, selectionEnd } = e.currentTarget
            if (selectionStart === selectionEnd && selectionEnd !== value.length) e.currentTarget.setSelectionRange(value.length, value.length)
          }}
          inputMode="numeric"
          {...NO_AUTOFILL}
          enterKeyHint="go"
          autoFocus
          aria-label={`The code, ${CODE_LENGTH} digits`}
        />
      )}
    </div>
  )
}

/** "today at 14:32" */
export function when(at: number, now = new Date()): string {
  const d = new Date(at)
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000)
  return `${days === 0 ? 'today' : days === 1 ? 'yesterday' : `on ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`} at ${time}`
}

/** One line for the settings. */
export const syncLine = ({ code, at, trouble, ended }: SyncState) => (!code ? (ended ? 'Off, the code was deleted' : 'Off') : trouble ? 'On, waiting' : `On, up to date ${when(at)}`)

export function SyncPage() {
  const sync = useSync()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const say = message || (sync.ended ? 'This code was deleted. Your progress is still on this device.' : '')

  if (sync.code) return <SyncOn sync={sync} code={sync.code} onEnd={setMessage} />
  return (
    <>
      <Back href="#/settings">Settings</Back>
      <Title>Sync</Title>
      {say && <Message>{say}</Message>}
      <p className="text g1">The same progress on your phone and your computer. No account, just a code.</p>
      <div className="pair g1">
        <Button
          w={6}
          disabled={busy}
          onClick={() => {
            setBusy(true)
            void makeCode().then((ok) => (setBusy(false), setMessage(ok ? '' : FAR)))
          }}
        >
          Make a code
        </Button>
        <Button kind="second" w={6} href="#/sync/enter">
          I have a code
        </Button>
      </div>
      <p className="small pencil g1">Your progress is then also kept on the server of this app, without your name. After a year without use it is deleted there.</p>
    </>
  )
}

function SyncOn({ sync, code, onEnd }: { sync: SyncState; code: string; onEnd: (message: string) => void }) {
  const [copied, setCopied] = useState(false)
  const [ask, setAsk] = useState<'stop' | 'erase' | null>(null)
  const [message, setMessage] = useState('')
  const copy = async () => {
    await navigator.clipboard.writeText(groupsOf(code).join(' '))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  const end = async () => {
    setAsk(null)
    if (ask === 'stop') await stopSync()
    else if (!(await erase())) return setMessage(FAR)
    onEnd(ask === 'stop' ? 'Sync is off on this device. Your progress stays here.' : 'Deleted from the server. Your progress stays on your devices.')
  }
  return (
    <>
      <Back href="#/settings">Settings</Back>
      <Title>Sync</Title>
      {message && <Message>{message}</Message>}
      <div className="syncstate g1" role="status">
        {!sync.trouble && <Sign ok />}
        <p className="text">{sync.trouble === 'old' ? 'Waiting for the new version of this app.' : sync.trouble ? `Waiting for a connection. Last time ${when(sync.at)}.` : `Up to date, ${when(sync.at)}`}</p>
      </div>
      <Section title="Your code">
        <Code digits={code} />
        <p className="text g1">Enter it on your other device: Settings, Sync, “I have a code”.</p>
        <div className="g1">
          <Button kind="second" w={6} onClick={() => void copy()}>
            {copied ? 'Copied' : 'Copy it'}
          </Button>
        </div>
        <p className="small pencil g1">Anyone with this code can see and change your progress.</p>
      </Section>
      <Section title="End it">
        <div className="g1">
          <LinkRow icon="stop" onClick={() => setAsk('stop')}>
            Stop on this device
          </LinkRow>
        </div>
        <div className="g1">
          <LinkRow icon="close" onClick={() => setAsk('erase')}>
            Delete from the server
          </LinkRow>
        </div>
      </Section>
      {ask && (
        <Dialog
          title={ask === 'stop' ? 'Stop on this device?' : 'Delete from the server?'}
          text={ask === 'stop' ? 'Your progress stays here. To connect again, you need the code.' : 'Sync ends on all your devices. Each one keeps the progress it has.'}
          keep={ask === 'stop' ? 'Go on' : 'Keep it'}
          drop={ask === 'stop' ? 'Stop' : 'Delete'}
          onKeep={() => setAsk(null)}
          onDrop={() => void end()}
        />
      )}
    </>
  )
}

export function EnterCodePage() {
  const [digits, setDigits] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const full = digits.length === CODE_LENGTH
  const go = async () => {
    if (!full || busy) return
    setBusy(true)
    const out = await connect(digits)
    setBusy(false)
    if (out === 'done') location.hash = '#/sync'
    else setMessage(out === 'gone' ? 'Nothing is kept under this code. Compare it digit by digit.' : out === 'old' ? 'Your other device has a newer version of this app. Close this one and open it again.' : FAR)
  }
  return (
    <>
      <Back href="#/sync">Sync</Back>
      <Title>Enter the code</Title>
      {message && <Message>{message}</Message>}
      <p className="text g1">You find it on your other device: Settings, then Sync.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void go()
        }}
      >
        <Code digits={digits} onChange={(d) => (setDigits(d), setMessage(''))} />
      </form>
      <p className="small pencil g1">Nothing gets lost. What you learned on either device counts on both.</p>
      <div className="g1">
        <Button disabled={!full || busy} onClick={() => void go()}>
          Connect
        </Button>
      </div>
    </>
  )
}
