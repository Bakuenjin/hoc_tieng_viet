import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { CHAPTERS, roundById, WORDS } from '../content/index'
import type { Round } from '../content/types'
import { stop } from '../lib/audio'
import { grammarOpen, textOpen, wordsOpen } from '../lib/path'
import { topic, type Drill } from '../lib/progress'
import { drillsOf } from '../lib/session'
import { current, useCanSave, useProgress, useReady } from '../lib/store'
import { FamilyPage } from './Family'
import { FixesPage } from './Fixes'
import { TopicPage } from './Grammar'
import { Button, Icon, Label, Message, Title, type IconName } from './kit'
import { Chapters, Learn, StepPage } from './Learn'
import { LookUp, MyGrammar, MyTexts, MyWords } from './LookUp'
import { Practise } from './Practise'
import { ProofPage } from './Proof'
import { TextPage } from './Reading'
import { FixRun, GrammarRun, MixedRun, RefreshRun, TestRun, ToneRun, WordRun } from './run/runs'
import { StoryRun } from './run/story'
import { TalkRun } from './run/talk'
import { useSide } from './fit'
import { SettingsMore, SettingsPage } from './Settings'
import { PairsPage, TonesPage } from './Tones'
import { PackPage, WordPage } from './Words'

type Tab = 'learn' | 'practise' | 'look' | 'settings'

const TABS: { id: Tab; label: string; href: string; icon: IconName; color: string }[] = [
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
  left: ReactNode
  right: ReactNode
  /** The page shown when there is only room for one. */
  main: 'left' | 'right'
  run?: boolean
}

const INDEX: Record<Tab, () => ReactNode> = {
  learn: () => <Learn />,
  practise: () => <Practise />,
  look: () => <LookUp />,
  settings: () => <SettingsPage whole />,
}

/** What lies open for an address. */
function view(hash: string): View {
  const path = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)
  const [a, b, c, d] = path
  const page = (tab: Tab, right: ReactNode): View => ({ tab, left: INDEX[tab](), right, main: 'right' })
  const overview = (tab: Tab, right: ReactNode): View => ({ tab, left: INDEX[tab](), right, main: 'left' })
  const p = current()
  const chapterOf = (id?: string) => CHAPTERS.find((x) => x.id === id)
  /** A lesson belongs to the path until it is done, then to the things to look up. */
  const home = (r: Round): Tab => (topic(p, r.id).passed ? 'look' : 'learn')

  if (!a) return overview('learn', <StepPage />)
  if (a === 'practise') return overview('practise', <FixesPage />)
  if (a === 'look') return b === 'words' ? page('look', <MyWords />) : b === 'grammar' ? page('look', <MyGrammar />) : b === 'texts' ? page('look', <MyTexts />) : overview('look', <MyWords />)
  if (a === 'chapters') return { tab: 'learn', left: <Chapters />, right: <Learn beside />, main: 'left' }
  if (a === 'chapter' && chapterOf(b)) return { tab: 'learn', left: <Chapters />, right: <Learn chapter={chapterOf(b)} beside />, main: 'right' }

  const round = roundById(a === 'run' ? c : b)
  const chapter = chapterOf(a === 'run' ? c : b)
  if (a === 'words' && round) return page(home(round), wordsOpen(p, round) ? <PackPage round={round} /> : <Shut />)
  if (a === 'grammar' && round) return page(home(round), grammarOpen(p, round) ? <TopicPage round={round} /> : <Shut />)
  if (a === 'reading' && chapter) return page(p.stories[chapter.id]?.questions ? 'look' : 'learn', textOpen(p, chapter) ? <TextPage chapter={chapter} /> : <Shut />)
  if (a === 'tones') return page(p.heard ? 'look' : 'learn', b === 'pairs' ? <PairsPage /> : <TonesPage />)
  if (a === 'word' && WORDS.has(b)) return page('look', <WordPage word={WORDS.get(b)!} />)
  if (a === 'family') return page('look', <FamilyPage />)
  if (a === 'fixes') return page('practise', <FixesPage />)
  if (a === 'settings') return { tab: 'settings', left: <SettingsPage />, right: <SettingsMore />, main: 'left' }
  if (a === 'proof') return page('settings', <ProofPage />)

  if (a === 'run') {
    const run = (tab: Tab, right: ReactNode): View => ({ ...page(tab, right), run: true })
    if (b === 'words' && round) return wordsOpen(p, round) ? run(home(round), <WordRun round={round} />) : page('learn', <Shut />)
    if (b === 'grammar' && round && (d === 'mix' || drillsOf(round).includes(d as Drill))) return grammarOpen(p, round) ? run(home(round), <GrammarRun round={round} kind={d as Drill | 'mix'} />) : page('learn', <Shut />)
    if (b === 'refresh') return run('practise', <RefreshRun />)
    if (b === 'mixed') return run('practise', <MixedRun />)
    if (b === 'fix') return run('practise', <FixRun only={c} />)
    if (b === 'tones') return run('practise', <ToneRun set={c === 'mix' ? null : Number(c)} />)
    if (b === 'test' && chapter) return run('learn', <TestRun chapter={chapter} />)
    if (b === 'talk' && chapter?.talk) return textOpen(p, chapter) ? run('learn', <TalkRun chapter={chapter} />) : page('learn', <Shut />)
    if (b === 'story' && chapter) return run('learn', <StoryRun chapter={chapter} part={d} />)
  }
  return page('learn', <Lost />)
}

/** Reached by an address, not by the path. */
const Shut = () => (
  <>
    <Title sub="This comes later on your path.">Not open yet</Title>
    <div className="g1">
      <Button href="#/" w={8}>
        To your path
      </Button>
    </div>
  </>
)

const Lost = () => (
  <>
    <Title sub="Nothing is written here.">Empty page</Title>
    <div className="g1">
      <Button href="#/" w={8}>
        To your path
      </Button>
    </div>
  </>
)

export function App() {
  const hash = useHash()
  const ready = useReady()
  const canSave = useCanSave()
  const wide = useSide()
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
  useEffect(() => {
    stop()
    scrollTo(0, 0)
  }, [hash])

  if (!ready) return null
  const v = view(hash)
  // On a phone there is no tab for the settings. They lie in Look up.
  const tab = v.tab === 'settings' && !wide ? 'look' : v.tab
  return (
    <div className="app">
      <nav className="tabs" aria-label="Main">
        <a href="#/" className="cover-label" aria-label="Tiếng Việt">
          <Label />
        </a>
        {TABS.map((t) => (
          <a key={t.id} className={t.color} href={t.href} aria-current={t.id === tab ? 'page' : undefined}>
            <Icon name={t.icon} />
            {t.label}
          </a>
        ))}
        <span className="more">
          <a href="#/settings" aria-current={tab === 'settings' ? 'page' : undefined}>
            <Icon name="settings" />
            Settings
          </a>
        </span>
      </nav>
      <div className="pages">
        {(['left', 'right'] as const).map((side) => {
          const main = v.main === side
          const Tag = main ? 'main' : 'aside'
          return (
            <Tag key={`${side}${side === 'right' || main ? hash : v.tab}`} className={`sheet ${side} ${main ? '' : 'other'} ${v.run && side === 'right' ? 'run' : ''}`}>
              <div className="col">
                {!canSave && main && <Message>This browser does not let the app save. A normal window, not a private one, usually fixes it.</Message>}
                {v[side]}
              </div>
            </Tag>
          )
        })}
      </div>
    </div>
  )
}
