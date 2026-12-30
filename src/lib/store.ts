// Progress lives in this browser (IndexedDB). It works without any server, lib/sync.ts can add one.
import { get, set } from 'idb-keyval'
import { useSyncExternalStore } from 'react'
import { merge, same, shared, stamp } from './merge'
import { emptyProgress, readProgress, type Progress } from './progress'

const KEY = 'progress'

let state: Progress = emptyProgress()
let ready = false
let canSave = true
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const channel = 'BroadcastChannel' in globalThis ? new BroadcastChannel('hoc-tieng-viet') : null

async function load() {
  try {
    state = readProgress(await get(KEY)) ?? emptyProgress()
  } catch {
    canSave = false
  }
  if (!state.device) state = { ...state, device: Math.random().toString(36).slice(2, 8) }
  ready = true
  emit()
}

/** Another tab saved something. Both may have changed at once, so nothing is simply replaced. */
async function meet() {
  const theirs = readProgress(await get(KEY).catch(() => null))
  if (!theirs || !ready) return
  state = { ...theirs, ...merge(shared(state), shared(theirs)) }
  emit()
  if (!same(shared(state), shared(theirs))) write()
}

channel?.addEventListener('message', () => void meet())
/** Resolves when the saved progress is here. */
export const loaded = load()

let writing: Promise<unknown> = Promise.resolve()
/** Resolves when everything so far is stored. */
export const saved = () => writing
export const saves = () => canSave

/** Every change by the learner goes through here and gets its time, so that two devices can be put together later. */
export const update = (change: (p: Progress) => Progress) => take((p) => stamp(p, change(p), Date.now()))

/** Starts over or loads a file. Everything older stops counting, also on the other devices. */
export const replace = (p: Progress) => take((old) => ({ ...p, device: old.device, since: Math.max(Date.now(), old.since + 1) }))

/** Takes over a state as it is, with the times it brings along. */
export function take(change: (p: Progress) => Progress) {
  state = change(state)
  emit()
  write()
}

function write() {
  writing = set(KEY, state)
    .then(() => channel?.postMessage('saved'))
    .catch(() => {
      canSave = false
      emit()
    })
}

export const current = () => state

export const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useProgress = () => useSyncExternalStore(subscribe, () => state)
export const useReady = () => useSyncExternalStore(subscribe, () => ready)
export const useCanSave = () => useSyncExternalStore(subscribe, () => canSave)

/** Asks the browser not to clear the data when space runs low. */
export const keepData = () => void navigator.storage?.persist?.().catch(() => {})
