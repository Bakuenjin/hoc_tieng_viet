// A new version of the app is loaded in the background and then waits until nobody is in the middle of something.

export interface Moment {
  /** Where the learner is, for example "#/run/words/c1r1". */
  hash: string
  /** Something is typed, a question is open, or a voice is speaking. */
  engaged: boolean
  /** Without saving, starting again would lose everything. */
  saves: boolean
}

/** An exercise is never cut off. In the settings, a file may just be chosen, or a code copied. */
export const occupied = (hash: string) => /^#\/(run|settings|sync)(\/|$)/.test(hash)

export const goodMoment = ({ hash, engaged, saves }: Moment) => saves && !engaged && !occupied(hash)

/** An app on the home screen can stay open for days, so it asks again when it comes back. */
const EVERY = 5 * 60_000

interface App {
  saves: () => boolean
  saved: () => Promise<unknown>
  speaking: () => boolean
}

export function keepFresh({ saves, saved, speaking }: App) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  let reg: ServiceWorkerRegistration | undefined
  // On the very first visit there is nothing older to replace.
  let known = !!sw.controller
  let asked = false
  // The new version is in charge, here or because of another tab, but this page still shows the old one.
  let behind = false
  let place = location.hash
  let last = Date.now()

  const field = () => {
    const e = document.activeElement
    return (e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement) && e.value !== ''
  }
  const now = () => goodMoment({ hash: location.hash, engaged: speaking() || field() || !!document.querySelector('dialog[open]'), saves: saves() })

  const change = async () => {
    if (!now() || asked || !(behind || (known && reg?.waiting))) return
    asked = true
    await saved()
    asked = now()
    if (!asked) return
    if (behind) location.reload()
    else reg!.waiting?.postMessage({ type: 'SKIP_WAITING' })
  }

  sw.addEventListener('controllerchange', () => {
    if (!known) return void (known = true)
    asked = false
    behind = true
    void change()
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - last > EVERY) {
      last = Date.now()
      reg?.update().catch(() => {})
    }
    void change()
  })
  // From one quiet page to the next, nobody notices. After an exercise, the path first shows what was done.
  addEventListener('hashchange', () => {
    const from = place
    place = location.hash
    if (!occupied(from)) void change()
  })

  const watch = (w: ServiceWorker | null) => w?.addEventListener('statechange', () => w.state === 'installed' && void change())
  addEventListener('load', () => {
    sw.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .then((r) => {
        reg = r
        watch(r.installing)
        r.addEventListener('updatefound', () => watch(r.installing))
        void change()
      })
      .catch(() => {})
  })
}
