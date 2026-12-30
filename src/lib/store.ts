// Progress lives in this browser only (IndexedDB). No account, no server.
import { get, set } from 'idb-keyval'
import { useSyncExternalStore } from 'react'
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
  ready = true
  emit()
}

// Another tab saved something newer.
channel?.addEventListener('message', () => void load())
void load()

let writing: Promise<unknown> = Promise.resolve()
/** Resolves when everything so far is stored. */
export const saved = () => writing
export const saves = () => canSave

export function update(change: (p: Progress) => Progress) {
  state = change(state)
  emit()
  writing = set(KEY, state)
    .then(() => channel?.postMessage('saved'))
    .catch(() => {
      canSave = false
      emit()
    })
}

export const current = () => state

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useProgress = () => useSyncExternalStore(subscribe, () => state)
export const useReady = () => useSyncExternalStore(subscribe, () => ready)
export const useCanSave = () => useSyncExternalStore(subscribe, () => canSave)

/** Asks the browser not to clear the data when space runs low. */
export const keepData = () => void navigator.storage?.persist?.().catch(() => {})
