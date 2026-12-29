import { useEffect, useSyncExternalStore } from 'react'
import { CHAPTERS } from '../content/index'
import { stop } from '../lib/audio'
import { chapterGate, steps } from '../lib/progress'
import { useCanSave, useProgress, useReady } from '../lib/store'
import { FamilyPage } from './FamilyPage'
import { FinalPage } from './FinalPage'
import { Icon, type IconName } from './icons'
import { Learn } from './Learn'
import { PatternPage } from './PatternPage'
import { ProofPage } from './ProofPage'
import { ReviewPage } from './ReviewPage'
import { SettingsPage } from './SettingsPage'
import { StoryPage } from './StoryPage'
import { ToneIntro } from './ToneIntro'
import { ToneTraining } from './ToneTraining'
import { ToneCurve } from './Vi'
import { LearnWords } from './WordSession'
import { WordsPage } from './WordsPage'

const subscribe = (l: () => void) => {
  addEventListener('hashchange', l)
  return () => removeEventListener('hashchange', l)
}
const useHash = () => useSyncExternalStore(subscribe, () => location.hash || '#/')

const TABS: { path: string; label: string; icon: IconName }[] = [
  { path: '#/', label: 'Learn', icon: 'learn' },
  { path: '#/words', label: 'Words', icon: 'words' },
  { path: '#/family', label: 'Family', icon: 'family' },
  { path: '#/settings', label: 'Settings', icon: 'settings' },
]

export function App() {
  const hash = useHash()
  const ready = useReady()
  const canSave = useCanSave()

  useEffect(() => {
    stop()
    scrollTo(0, 0)
  }, [hash])

  if (!ready) return null
  const lesson = <Lesson key={hash} hash={hash} />
  const tab = TABS.find((t) => t.path === hash)
  if (!tab && hash !== '#/proof') return lesson

  return (
    <div className="shell">
      <header className="top">
        <a href="#/" className="brand" lang="vi" aria-label="Học tiếng Việt">
          <span className="syllable"><ToneCurve tone="nang" />Học</span> <span className="syllable"><ToneCurve tone="sac" />tiếng</span> <span className="syllable"><ToneCurve tone="nang" />Việt</span>
        </a>
        <nav className="tabs" aria-label="Main">
          {TABS.map((t) => (
            <a key={t.path} href={t.path} aria-current={t.path === hash ? 'page' : undefined}>
              <Icon name={t.icon} />
              {t.label}
            </a>
          ))}
        </nav>
      </header>
      {!canSave && <p className="banner">This browser does not let the app save. Your progress is gone once you close this page. A normal window, not a private one, usually fixes it.</p>}
      <main>
        {hash === '#/words' ? <WordsPage /> : hash === '#/family' ? <FamilyPage /> : hash === '#/settings' ? <SettingsPage /> : hash === '#/proof' ? <ProofPage /> : <Learn />}
      </main>
    </div>
  )
}

function Lesson({ hash }: { hash: string }) {
  const p = useProgress()
  const [, a, kind, id] = hash.split('/')
  if (a === 'review') return <ReviewPage />
  const index = CHAPTERS.findIndex((c) => c.id === a)
  const chapter = CHAPTERS[index]
  const round = chapter?.rounds.find((r) => r.id === id)
  const gate = chapter && (kind === 'final' ? { open: true } : chapterGate(p, index))
  const step = chapter && steps(p, chapter).find((s) => s.path === hash)
  if (!chapter || !step) return <Lost text="This page does not exist." />
  // A step that was already done stays open, even if a word has slipped since.
  if (!gate.open || !(step.gate.open || step.done)) return <Lost text="This step is not open yet." />

  if (kind === 'tone-intro') return <ToneIntro chapter={chapter} />
  if (kind === 'words' && round) return <LearnWords chapter={chapter} round={round} />
  if (kind === 'pattern' && round) return <PatternPage chapter={chapter} round={round} />
  if (kind === 'tones') return <ToneTraining chapter={chapter} />
  if (kind === 'story') return <StoryPage chapter={chapter} />
  return <FinalPage chapter={chapter} />
}

const Lost = ({ text }: { text: string }) => (
  <div className="lesson">
    <div className="stage center">
      <p>{text}</p>
      <a className="button" href="#/">Back to the overview</a>
    </div>
  </div>
)
