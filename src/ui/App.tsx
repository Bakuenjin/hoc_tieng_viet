import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { CHAPTERS, roundById, ROUNDS, WORDS } from '../content/index'
import { stop } from '../lib/audio'
import { recommend } from '../lib/recommend'
import { drillsOf } from '../lib/session'
import { secureIn, type Drill } from '../lib/progress'
import { current, useCanSave, useProgress, useReady } from '../lib/store'
import { FamilyPage } from './Family'
import { FixesPage } from './Fixes'
import { GrammarIndex, TopicPage } from './Grammar'
import { Button, Icon, Label, Message, Title, type IconName } from './kit'
import { ProofPage } from './Proof'
import { ReadingIndex, TextPage } from './Reading'
import { FixRun, GrammarRun, RefreshRun, TestRun, ToneRun, WordRun } from './run/runs'
import { StoryRun } from './run/story'
import { SettingsPage } from './Settings'
import { Today } from './Today'
import { PairsPage, TonesPage } from './Tones'
import { PackPage, WordPage, WordsIndex } from './Words'

type Tab = 'today' | 'words' | 'grammar' | 'tones' | 'reading'

const TABS: { id: Tab; label: string; color?: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'words', label: 'Words', color: 'm-yellow' },
  { id: 'grammar', label: 'Grammar', color: 'm-pink' },
  { id: 'tones', label: 'Tones', color: 'm-blue' },
  { id: 'reading', label: 'Reading', color: 'm-green' },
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
  today: () => <Today />,
  words: () => <WordsIndex />,
  grammar: () => <GrammarIndex />,
  tones: () => <TonesPage />,
  reading: () => <ReadingIndex />,
}

/** What lies open for an address. */
function view(hash: string): View {
  const path = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)
  const [a, b, c, d] = path
  const page = (tab: Tab, right: ReactNode): View => ({ tab, left: INDEX[tab](), right, main: 'right' })
  const p = current()

  if (a === 'words') {
    const round = roundById(b)
    if (round) return page('words', <PackPage round={round} />)
    const open = ROUNDS.find((r) => secureIn(p, r) < r.words.length) ?? ROUNDS[0]
    return { tab: 'words', left: <WordsIndex />, right: <PackPage round={open} />, main: 'left' }
  }
  if (a === 'word' && WORDS.has(b)) return page('words', <WordPage word={WORDS.get(b)!} />)
  if (a === 'family') return page('words', <FamilyPage />)
  if (a === 'grammar') {
    const round = roundById(b)
    if (round) return page('grammar', <TopicPage round={round} />)
    const tip = roundById(recommend(p, new Date()).page.split('/')[2] ?? '') ?? ROUNDS[0]
    return { tab: 'grammar', left: <GrammarIndex />, right: <TopicPage round={tip} />, main: 'left' }
  }
  if (a === 'tones') return b === 'pairs' ? page('tones', <PairsPage />) : { tab: 'tones', left: <TonesPage />, right: <PairsPage />, main: 'left' }
  if (a === 'reading') {
    const chapter = CHAPTERS.find((x) => x.id === b)
    return chapter ? page('reading', <TextPage chapter={chapter} />) : { tab: 'reading', left: <ReadingIndex />, right: <TextPage chapter={CHAPTERS[0]} />, main: 'left' }
  }
  if (a === 'fixes') return page('today', <FixesPage />)
  if (a === 'settings') return page('today', <SettingsPage />)
  if (a === 'proof') return page('today', <ProofPage />)

  if (a === 'run') {
    const run = (tab: Tab, right: ReactNode): View => ({ ...page(tab, right), run: true })
    const round = roundById(c)
    const chapter = CHAPTERS.find((x) => x.id === c)
    if (b === 'words' && round) return run('words', <WordRun round={round} />)
    if (b === 'refresh') return run('words', <RefreshRun />)
    if (b === 'grammar' && round && (d === 'mix' || drillsOf(round).includes(d as Drill))) return run('grammar', <GrammarRun round={round} kind={d as Drill | 'mix'} />)
    if (b === 'fix') return run(c?.startsWith('tone:') ? 'tones' : 'grammar', <FixRun only={c} />)
    if (b === 'tones') return run('tones', <ToneRun set={c === 'mix' ? null : Number(c)} />)
    if (b === 'test' && chapter) return run('grammar', <TestRun chapter={chapter} />)
    if (b === 'story' && chapter) return run('reading', <StoryRun chapter={chapter} part={d} />)
  }
  if (a) return page('today', <Lost />)
  return { tab: 'today', left: <Today />, right: <Suggested />, main: 'left' }
}

/** On a computer, the suggested page already lies open on the right. */
function Suggested() {
  const p = useProgress()
  const [, a, b] = recommend(p, new Date()).page.split('/')
  const round = roundById(b)
  if (a === 'words' && round) return <PackPage round={round} />
  if (a === 'grammar' && round) return <TopicPage round={round} />
  if (a === 'reading') return <TextPage chapter={CHAPTERS.find((c) => c.id === b) ?? CHAPTERS[0]} />
  if (a === 'tones') return <PairsPage />
  return <PackPage round={ROUNDS.find((r) => secureIn(p, r) < r.words.length) ?? ROUNDS[0]} />
}

const Lost = () => (
  <>
    <Title sub="Nothing is written here.">Empty page</Title>
    <div className="g1">
      <Button href="#/" w={7}>
        To Today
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
  useEffect(() => {
    stop()
    scrollTo(0, 0)
  }, [hash])

  if (!ready) return null
  const v = view(hash)
  const more: { href: string; icon: IconName; label: string }[] = [
    { href: '#/fixes', icon: 'fix', label: 'Corrections' },
    { href: '#/settings', icon: 'settings', label: 'Settings' },
  ]
  return (
    <div className="app">
      <nav className="tabs" aria-label="Main">
        <a href="#/" className="cover-label" aria-label="Tiếng Việt">
          <Label />
        </a>
        {TABS.map((t) => (
          <a key={t.id} className={t.color} href={t.id === 'today' ? '#/' : `#/${t.id}`} aria-current={t.id === v.tab ? 'page' : undefined}>
            <Icon name={t.id} />
            {t.label}
          </a>
        ))}
        <span className="more">
          {more.map((m) => (
            <a key={m.href} href={m.href}>
              <Icon name={m.icon} />
              {m.label}
            </a>
          ))}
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
