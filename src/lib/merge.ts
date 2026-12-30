// Puts the progress of two devices together. Pure functions, no storage, no network.
// Whatever is merged in whatever order, and however often: the result is the same, and nothing that was done gets lost.
import { type Drill, type Progress, type TopicState, type WordState } from './progress'

/** What all devices share. How the app looks and sounds is up to each of them. */
export type Shared = Omit<Progress, 'settings' | 'device'>

export function shared({ settings: _, device: __, ...rest }: Progress): Shared {
  return rest
}

const LISTS = ['words', 'spots', 'tasks', 'flags'] as const
type Table = Record<string, unknown>

/** Notes the time of everything that differs between two states. A clock that runs late never makes a change look older than what was there. */
export function stamp(old: Progress, next: Progress, now: number): Progress {
  if (next.since !== old.since) return next
  const times = { ...next.times }
  const compare = (area: string, a: Table = {}, b: Table = {}) => {
    if (a === b) return
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const id = `${area}/${key}`
      if (a[key] !== b[key]) times[id] = Math.max(now, (old.times[id] ?? 0) + 1)
    }
  }
  for (const area of LISTS) compare(area, old[area], next[area])
  if (old.topics !== next.topics) for (const [id, t] of Object.entries(next.topics)) compare(`topics/${id}`, old.topics[id]?.drills, t.drills)
  return { ...next, times }
}

/** The same text for the same content, whatever the order of its keys. */
export const canonical = (x: unknown): string =>
  JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v)) ?? ''

const union = (a: string[] = [], b: string[] = []) => [...new Set([...a, ...b])].sort()

export function merge(a: Shared, b: Shared): Shared {
  // Started over on one device: what was there before is gone on all of them.
  if (a.since !== b.since) {
    const later = a.since > b.since ? a : b
    return merge(later, later)
  }
  const times: Record<string, number> = {}

  /** The newer one of each. `first` can put something above the time. */
  function newer<T>(area: string, x: Record<string, T> = {}, y: Record<string, T> = {}, first: (v: T | undefined) => number = () => 0): Record<string, T> {
    const out: Record<string, T> = {}
    const start = `${area}/`
    const timed = [a, b].flatMap((s) => Object.keys(s.times).filter((id) => id.startsWith(start)))
    for (const id of new Set([...Object.keys(x), ...Object.keys(y)].map((key) => start + key).concat(timed))) {
      const key = id.slice(start.length)
      const [one, two] = [
        { v: x[key] as T | undefined, at: a.times[id] ?? 0 },
        { v: y[key] as T | undefined, at: b.times[id] ?? 0 },
      ]
      // With the same time, any rule will do, as long as both devices follow it.
      const best = first(one.v) - first(two.v) || one.at - two.at || (canonical(one.v) > canonical(two.v) ? 1 : -1)
      const { v, at } = best > 0 ? one : two
      if (v !== undefined) out[key] = v
      if (at) times[id] = at
    }
    return out
  }

  const keys = (x: Table, y: Table) => [...new Set([...Object.keys(x), ...Object.keys(y)])]
  const both = <T>(x: Record<string, T>, y: Record<string, T>, put: (one: T | undefined, two: T | undefined, key: string) => T) => Object.fromEntries(keys(x, y).map((key) => [key, put(x[key], y[key], key)]))

  return {
    version: a.version,
    // A word that was learned stays learned, even if the other device met it later and is not that far yet.
    words: newer<WordState>('words', a.words, b.words, (w) => (w?.secureOn ? 1 : 0)),
    topics: both<TopicState>(a.topics, b.topics, (x, y, id) => ({
      passed: !!(x?.passed || y?.passed),
      parts: union(x?.parts, y?.parts) as Drill[],
      seen: union(x?.seen, y?.seen),
      drills: newer(`topics/${id}`, x?.drills as Record<string, boolean[]>, y?.drills as Record<string, boolean[]>),
    })),
    heard: a.heard || b.heard,
    spots: newer('spots', a.spots, b.spots),
    // Each device only ever adds to its own count, so the higher one is the later one.
    tones: both(a.tones, b.tones, (x, y) => (!x || (y && (y.total - x.total || y.right - x.right) > 0) ? y! : x)),
    stories: both(a.stories, b.stories, (x, y) => ({ ...x, ...y })),
    tests: both(a.tests, b.tests, (x, y) => ({ passed: !!(x?.passed || y?.passed), best: Math.max(x?.best ?? 0, y?.best ?? 0), seen: union(x?.seen, y?.seen) })),
    tasks: newer('tasks', a.tasks, b.tasks),
    flags: newer('flags', a.flags, b.flags),
    times,
    since: a.since,
  }
}

/** Whether two states say the same. */
export const same = (a: Shared, b: Shared) => a === b || canonical(merge(a, a)) === canonical(merge(b, b))

/** Accepts what the server sends only if it looks like ours. */
export function readShared(data: unknown): Shared | null {
  const d = data as Shared | null
  if (!d || typeof d !== 'object' || d.version !== 2) return null
  const tables = [d.words, d.topics, d.spots, d.tones, d.stories, d.tests, d.tasks, d.flags, d.times]
  return tables.every((t) => t && typeof t === 'object') && typeof d.since === 'number' ? d : null
}
