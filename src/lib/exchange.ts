// How a device talks to the sync server (server/api.ts). No storage and no timing, those are in lib/sync.ts.
import { canonical, merge, readShared, type Shared } from './merge'

export const CODE_LENGTH = 20

/** Digits only: a Vietnamese keyboard turns letters like "dd" into others while typing. */
export function newCode(): string {
  let code = ''
  // 250 is the last round number, so every digit is equally likely.
  while (code.length < CODE_LENGTH) for (const n of crypto.getRandomValues(new Uint8Array(32))) if (n < 250 && code.length < CODE_LENGTH) code += n % 10
  return code
}

export const digitsOf = (text: string) => text.replace(/\D/g, '').slice(0, CODE_LENGTH)
export const groupsOf = (code: string) => code.match(/.{1,5}/g) ?? []

/**
 * What this device knows about the server. It is never saved: the number says that everything up to there is included here,
 * and after a crash that might not be true. So the app fetches everything once each time it starts.
 */
export interface Link {
  code: string
  /** The state on the server this device has seen last. 0: none yet. */
  rev: number
  /** What was the same on both sides then. */
  print: string
}

export type Outcome =
  | { kind: 'done'; link: Link }
  /** Deleted on the server, by another device or after a year. */
  | { kind: 'gone' }
  /** No connection, no server, or too much at once. Trying again later helps. */
  | { kind: 'later' }
  /** Another device has a newer version of the app. */
  | { kind: 'old' }

type Fetch = typeof fetch

const WAIT = 15_000
/** The browser finishes small requests even if the app is closed in this moment, but refuses to do that with large ones. */
const SMALL = 60_000

async function pack(text: string): Promise<{ body: BodyInit; headers: Record<string, string> }> {
  const headers = { 'Content-Type': 'application/json' }
  if (!('CompressionStream' in globalThis)) return { body: text, headers }
  const packed = await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()
  return { body: packed, headers: { ...headers, 'Content-Encoding': 'gzip' } }
}

/** A short print of the content, to see whether something changed since the last time. */
export function printOf(s: Shared): string {
  let [a, b] = [0xdeadbeef, 0x41c6ce57]
  for (const c of canonical(merge(s, s))) {
    a = Math.imul(a ^ c.codePointAt(0)!, 2654435761)
    b = Math.imul(b ^ c.codePointAt(0)!, 1597334677)
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36)
}

export function server(address: string, fetcher: Fetch = fetch) {
  const ask = async (code: string, method: string, headers: Record<string, string> = {}, body?: BodyInit) =>
    fetcher(address, { method, headers: { Authorization: `Bearer ${code}`, ...headers }, body, signal: AbortSignal.timeout(WAIT), cache: 'no-store', keepalive: !body || (body instanceof ArrayBuffer && body.byteLength < SMALL) })
  const revOf = (res: Response) => Number(/"(\d+)"/.exec(res.headers.get('ETag') ?? '')?.[1])
  /** Only our own server says this. A missing page of some other server must not end the sync. */
  const unknown = async (res: Response) => res.status === 404 && (await res.json().catch(() => null))?.error === 'unknown code'

  /** Puts the progress under a new code. */
  async function create(code: string, mine: Shared): Promise<Outcome> {
    try {
      const { body, headers } = await pack(JSON.stringify(mine))
      const res = await ask(code, 'PUT', { ...headers, 'If-None-Match': '*' }, body)
      return res.status === 201 ? { kind: 'done', link: { code, rev: 1, print: printOf(mine) } } : { kind: 'later' }
    } catch {
      return { kind: 'later' }
    }
  }

  /**
   * Fetches what is new, puts it together with what is here, and sends the result back if the server lacks something.
   * It can break off at any point: whatever was done already is right by itself, and the next time finishes the rest.
   */
  async function exchange(link: Link, mine: () => Shared, take: (theirs: Shared) => void): Promise<Outcome> {
    let { code, rev, print } = link
    try {
      // Again and again only if another device writes in the same moment.
      for (let i = 0; i < 6; i++) {
        const got = await ask(code, 'GET', rev ? { 'If-None-Match': `"${rev}"` } : {})
        if (await unknown(got)) return { kind: 'gone' }
        if (got.status === 200) {
          const data = await got.json()
          const theirs = readShared(data)
          if (!theirs) return { kind: typeof data?.version === 'number' ? 'old' : 'later' }
          rev = revOf(got)
          if (!rev) return { kind: 'later' }
          take(theirs)
          print = printOf(theirs)
        } else if (got.status !== 304) return { kind: 'later' }

        const now = mine()
        const next = printOf(now)
        if (next === print) return { kind: 'done', link: { code, rev, print } }
        const { body, headers } = await pack(JSON.stringify(now))
        const put = await ask(code, 'PUT', { ...headers, 'If-Match': `"${rev}"` }, body)
        if (put.ok) return { kind: 'done', link: { code, rev: revOf(put) || rev + 1, print: next } }
        if (await unknown(put)) return { kind: 'gone' }
        if (put.status !== 412) return { kind: 'later' }
      }
      return { kind: 'later' }
    } catch {
      return { kind: 'later' }
    }
  }

  /** Whether it is deleted now. */
  const erase = (code: string) => ask(code, 'DELETE').then((res) => res.status === 204, () => false)

  return { create, exchange, erase }
}

/** For the first time under a code. Whatever was started over on this device before does not count against the others. */
export const join = (mine: Shared, theirs: Shared): Shared => merge({ ...mine, since: theirs.since }, theirs)
