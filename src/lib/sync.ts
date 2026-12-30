// Keeps this device in step with the others that know the same code. Freely chosen: without a code, nothing leaves the device.
// The device always works with its own progress. Whatever goes wrong here only means that the others hear of it later.
import { del, get, set } from 'idb-keyval'
import { useSyncExternalStore } from 'react'
import { join, newCode, server, type Link, type Outcome } from './exchange'
import { merge, same, shared, type Shared } from './merge'
import { current, loaded, subscribe as onChange, take } from './store'

const KEY = 'sync'
/** After a change, the next ones are waited for, so that not every single answer is sent. */
const SOON = 10_000
const RETRY = 60_000
/** Switching to the app fires several events at once. */
const JUST_NOW = 1_000
/** A window that stays open all day looks again when it is used again. */
const A_WHILE = 60_000

export interface SyncState {
  code: string | null
  /** When this device and the server last had the same. */
  at: number
  trouble: null | 'later' | 'old'
  /** The code was deleted from another device, or after a year. */
  ended: boolean
}

const OFF: SyncState = { code: null, at: 0, trouble: null, ended: false }
let state = OFF
let link: Link | null = null
const listeners = new Set<() => void>()

function show(next: Partial<SyncState>) {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}
const keep = () => (state.code || state.ended ? set(KEY, { code: state.code, at: state.at, ended: state.ended }) : del(KEY)).catch(() => {})

const api = server(`${import.meta.env.BASE_URL}api/progress`)
const mine = () => shared(current())

let receiving = false
function receive(put: (mine: Shared, theirs: Shared) => Shared) {
  return (theirs: Shared) => {
    const next = put(mine(), theirs)
    if (same(mine(), next)) return
    receiving = true
    take((p) => ({ ...p, ...next }))
    receiving = false
  }
}

let running: Promise<void> | null = null
let again = false
let soon: ReturnType<typeof setTimeout> | undefined
let retry: ReturnType<typeof setTimeout> | undefined

/** Only one tab at a time. */
const alone = <T>(work: () => Promise<T>): Promise<T> => (navigator.locks ? (navigator.locks.request('hoc-tieng-viet-sync', work) as Promise<T>) : work())

async function once() {
  // Another tab may have stopped it, or started it with another code.
  const kept = await get<Partial<SyncState>>(KEY).catch(() => state)
  if ((kept?.code ?? null) !== state.code) show({ ...OFF, ...kept })
  const { code } = state
  if (!code) return
  if (link?.code !== code) link = { code, rev: 0, print: '' }
  const out = await api.exchange(link, mine, receive(merge))
  if (state.code !== code) return
  if (out.kind === 'done') {
    link = out.link
    show({ at: Date.now(), trouble: null })
  } else if (out.kind === 'gone') {
    link = null
    show({ ...OFF, ended: true })
  } else show({ trouble: out.kind })
  await keep()
}

export function syncNow(): Promise<void> {
  if (!state.code) return Promise.resolve()
  clearTimeout(soon)
  clearTimeout(retry)
  soon = retry = undefined
  if (running) {
    again = true
    return running
  }
  running = alone(async () => {
    do {
      again = false
      await once()
    } while (again && state.code && !state.trouble)
  })
    .catch(() => show({ trouble: 'later' }))
    .finally(() => {
      running = null
      if (state.trouble) retry = setTimeout(() => !document.hidden && void syncNow(), RETRY)
    })
  return running
}

/** Sends what still waits, and resolves when nothing is on its way. Never waits forever, because whatever is cut off is simply done again. */
export const settled = () => Promise.race([soon ? syncNow() : (running ?? Promise.resolve()), new Promise<void>((done) => setTimeout(done, RETRY))])

function on(next: Link) {
  link = next
  show({ code: next.code, at: Date.now(), trouble: null, ended: false })
  return keep()
}

/** Puts the progress of this device under a new code. */
export async function makeCode(): Promise<boolean> {
  const out = await api.create(newCode(), mine())
  if (out.kind === 'done') await on(out.link)
  return out.kind === 'done'
}

/** Joins the devices that know this code. */
export async function connect(code: string): Promise<Outcome['kind']> {
  const out = await api.exchange({ code, rev: 0, print: '' }, mine, receive(join))
  if (out.kind === 'done') await on(out.link)
  return out.kind
}

/** This device goes on alone, the others stay together. */
export function stopSync() {
  link = null
  show(OFF)
  return keep()
}

/** Deletes the progress on the server. The other devices notice it and stop by themselves. */
export async function erase(): Promise<boolean> {
  if (!state.code || !(await api.erase(state.code))) return false
  await stopSync()
  return true
}

export async function startSync() {
  // Never before the progress is here, or an empty one would be compared with the server.
  await loaded
  show({ ...OFF, ...(await get<Partial<SyncState>>(KEY).catch(() => null)) })
  void syncNow()
  onChange(() => {
    if (state.code && !receiving) soon ??= setTimeout(() => void syncNow(), SOON)
  })
  const look = () => {
    if (soon || state.trouble || Date.now() - state.at > JUST_NOW) void syncNow()
  }
  // Also when the app is left: this may be the last moment for a long time.
  document.addEventListener('visibilitychange', () => (document.hidden ? soon && void syncNow() : look()))
  addEventListener('focus', look)
  addEventListener('online', look)
  addEventListener('pointerdown', () => !state.trouble && Date.now() - state.at > A_WHILE && void syncNow())
  // After an exercise there is no need to wait.
  addEventListener('hashchange', () => soon && void syncNow())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useSync = () => useSyncExternalStore(subscribe, () => state)
