import { useEffect, useLayoutEffect, useSyncExternalStore, type ReactNode } from 'react'
import { CHAPTERS, roundById, WORDS } from '../content/index'
import type { Round } from '../content/types'
import { stop } from '../lib/audio'
import { tr, type Text } from '../lib/lang'
import { grammarOpen, textOpen, wordsOpen } from '../lib/path'
import { topic, type Drill } from '../lib/progress'
import { drillsOf } from '../lib/session'
import { current, useCanSave, useProgress, useReady } from '../lib/store'
import { FamilyPage } from './Family'
import { FixesPage } from './Fixes'
import { TopicPage } from './Grammar'
import { Button, Icon, Label, Message, Title, type IconName } from './kit'
import { Chapters, Learn } from './Learn'
import { LookUp, MyGrammar, MyTexts, MyWords } from './LookUp'
import { Practise } from './Practise'
import { ProofPage } from './Proof'
import { TextPage } from './Reading'
import { FixRun, GrammarRun, MixedRun, RefreshRun, TestRun, ToneRun, WordRun } from './run/runs'
import { StoryRun } from './run/story'
import { TalkRun } from './run/talk'
import { SettingsPage } from './Settings'
import { EnterCodePage, SyncPage } from './Sync'
import { PairsPage, TonesPage } from './Tones'
import { PackPage, WordPage } from './Words'

type Tab = 'learn' | 'practise' | 'look' | 'settings'

const TABS: { id: Tab; label: Text; href: string; icon: IconName; color: string }[] = [
  { id: 'learn', label: 'Learn', href: '#/', icon: 'today', color: 'm-yellow' },
  { id: 'practise', label: 'Practise', href: '#/practise', icon: 'repeat', color: 'm-blue' },
  { id: 'look', label: 'Look up', href: '#/look', icon: 'search', color: 'm-green' },
]

const subscribe = (l: () => void) => {
  addEventListener('hashchange', l)
  return () => removeEventListener('hashchange', l)
}
const useHash = () => useSyncExternalStore(subscribe, () => location.hash || '#/')

interface View {
  tab: Tab
  page: ReactNode
  run?: boolean
}

/** What lies open for an address. */
function view(hash: string): View {
  const path = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)
  const [a, b, c, d] = path
  const open = (tab: Tab, page: ReactNode): View => ({ tab, page })
  const p = current()
  const chapterOf = (id?: string) => CHAPTERS.find((x) => x.id === id)
  /** A lesson belongs to the path until it is done, then to the things to look up. */
  const home = (r: Round): Tab => (topic(p, r.id).passed ? 'look' : 'learn')

  if (!a) return open('learn', <Learn />)
  if (a === 'practise') return open('practise', <Practise />)
  if (a === 'look') return open('look', b === 'words' ? <MyWords /> : b === 'grammar' ? <MyGrammar /> : b === 'texts' ? <MyTexts /> : <LookUp />)
  if (a === 'chapters') return open('learn', <Chapters />)
  if (a === 'chapter' && chapterOf(b)) return open('learn', <Learn chapter={chapterOf(b)} />)

  const round = roundById(a === 'run' ? c : b)
  const chapter = chapterOf(a === 'run' ? c : b)
  if (a === 'words' && round) return open(home(round), wordsOpen(p, round) ? <PackPage round={round} /> : <Shut />)
  if (a === 'grammar' && round) return open(home(round), grammarOpen(p, round) ? <TopicPage round={round} /> : <Shut />)
  if (a === 'reading' && chapter) return open(p.stories[chapter.id]?.questions ? 'look' : 'learn', textOpen(p, chapter) ? <TextPage chapter={chapter} /> : <Shut />)
  if (a === 'tones') return open(p.heard ? 'look' : 'learn', b === 'pairs' ? <PairsPage /> : <TonesPage />)
  if (a === 'word' && WORDS.has(b)) return open('look', <WordPage word={WORDS.get(b)!} />)
  if (a === 'family') return open('look', <FamilyPage />)
  if (a === 'fixes') return open('practise', <FixesPage />)
  if (a === 'settings') return open('settings', <SettingsPage />)
  if (a === 'sync') return open('settings', b === 'enter' ? <EnterCodePage /> : <SyncPage />)
  if (a === 'proof') return open('settings', <ProofPage />)

  if (a === 'run') {
    const run = (tab: Tab, page: ReactNode): View => ({ tab, page, run: true })
    if (b === 'words' && round) return wordsOpen(p, round) ? run(home(round), <WordRun round={round} />) : open('learn', <Shut />)
    if (b === 'grammar' && round && (d === 'mix' || drillsOf(round).includes(d as Drill))) return grammarOpen(p, round) ? run(home(round), <GrammarRun round={round} kind={d as Drill | 'mix'} />) : open('learn', <Shut />)
    if (b === 'refresh') return run('practise', <RefreshRun />)
    if (b === 'mixed') return run('practise', <MixedRun />)
    if (b === 'fix') return run('practise', <FixRun only={c} />)
    if (b === 'tones') return run('practise', <ToneRun set={c === 'mix' ? null : Number(c)} />)
    if (b === 'test' && chapter) return run('learn', <TestRun chapter={chapter} />)
    if (b === 'talk' && chapter?.talk) return textOpen(p, chapter) ? run('learn', <TalkRun chapter={chapter} />) : open('learn', <Shut />)
    if (b === 'story' && chapter) return run('learn', <StoryRun chapter={chapter} part={d} />)
  }
  return open('learn', <Lost />)
}

/** Reached by an address, not by the path. */
const Shut = () => (
  <>
    <Title sub={tr('This comes later on your path.')}>{tr('Not open yet')}</Title>
    <div className="g1">
      <Button href="#/" w={8}>
        {tr('To your path')}
      </Button>
    </div>
  </>
)

const Lost = () => (
  <>
    <Title sub={tr('Nothing is written here.')}>{tr('Empty page')}</Title>
    <div className="g1">
      <Button href="#/" w={8}>
        {tr('To your path')}
      </Button>
    </div>
  </>
)

export function App() {
  const hash = useHash()
  const ready = useReady()
  const canSave = useCanSave()
  const { theme } = useProgress().settings

  useEffect(() => {
    if (theme === 'auto') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
    // The browser bar takes the colour of the paper, also when it was chosen by hand.
    const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()
    document.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]').forEach((m) => {
      m.dataset.auto ??= m.content
      m.content = theme === 'auto' ? m.dataset.auto : paper
    })
  }, [theme])
  // Before the effects of the new page, or it would silence what that page just began to say. In development this goes unnoticed: there every effect runs twice.
  useLayoutEffect(() => {
    stop()
    scrollTo(0, 0)
  }, [hash])

  if (!ready) return null
  const v = view(hash)
  return (
    <div className="app">
      <nav className="tabs" aria-label={tr('Main')}>
        <a href="#/" className="cover-label" aria-label="Tiếng Việt">
          <Label />
        </a>
        {TABS.map((t) => (
          <a key={t.id} className={t.color} href={t.href} aria-current={t.id === v.tab ? 'page' : undefined}>
            <Icon name={t.icon} />
            {tr(t.label)}
          </a>
        ))}
        <span className="more">
          <a href="#/settings" aria-current={v.tab === 'settings' ? 'page' : undefined}>
            <Icon name="settings" />
            {tr('Settings')}
          </a>
        </span>
      </nav>
      <div className="pages">
        <main key={hash} className={`sheet ${v.run ? 'run' : ''}`}>
          <div className="col">
            {!canSave && <Message>{tr('This browser does not let the app save. A normal window, not a private one, usually fixes it.')}</Message>}
            {v.page}
          </div>
        </main>
      </div>
    </div>
  )
}
