// Keeps the progress of devices that share a sync code. It does not merge anything, the devices do that (src/lib/merge.ts).
//
//   GET    /api/progress   the progress under this code, 304 if the device has it already
//   PUT    /api/progress   If-None-Match: * puts it under a new code, If-Match: "rev" replaces what the device has seen
//   DELETE /api/progress   deletes it
//   GET    /api/health
//
// The code comes as "Authorization: Bearer <20 digits>", never in the address, because addresses end up in logs.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { gunzipSync, gzipSync } from 'node:zlib'
import type { Shelf } from './shelf.ts'

export const LIMITS = {
  /** Bytes on the way and on the disk. The whole A1 course takes 150 KB as text and a tenth of that packed. */
  packed: 256_000,
  text: 2_000_000,
  /** For each address. */
  perMinute: 60,
  newPerDay: 10,
  /** For the whole server, so that nobody can fill the disk. */
  codes: 10_000,
}

class Refusal extends Error {
  status: number
  constructor(status: number, reason: string) {
    super(reason)
    this.status = status
  }
}

/** Counts in memory only. Addresses are never written down. */
function counter(most: number, ms: number, now: () => number) {
  let since = now()
  let seen = new Map<string, number>()
  return (who: string) => {
    if (now() - since >= ms) {
      since = now()
      seen = new Map()
    }
    const n = (seen.get(who) ?? 0) + 1
    seen.set(who, n)
    if (n > most) throw new Refusal(429, 'too many')
  }
}

/** One home has countless IPv6 addresses, but only one first half. */
export const household = (ip: string) => (ip.includes(':') && !ip.includes('.') ? ip.split(':').slice(0, 4).join(':') : ip)

function body(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const parts: Buffer[] = []
    let size = 0
    req.on('data', (part: Buffer) => {
      size += part.length
      if (size <= LIMITS.text) parts.push(part)
      else reject(new Refusal(413, 'too large'))
    })
    req.on('end', () => resolve(Buffer.concat(parts)))
    req.on('error', reject)
  })
}

/** Checks that it is progress at all and returns it packed. */
async function packed(req: IncomingMessage): Promise<Uint8Array> {
  const sent = await body(req)
  let text: string
  try {
    text = (req.headers['content-encoding'] === 'gzip' ? gunzipSync(sent, { maxOutputLength: LIMITS.text }) : sent).toString('utf8')
  } catch (e) {
    throw (e as NodeJS.ErrnoException).code === 'ERR_BUFFER_TOO_LARGE' ? new Refusal(413, 'too large') : new Refusal(400, 'not progress')
  }
  try {
    const p = JSON.parse(text)
    if (typeof p.version !== 'number' || typeof p.words !== 'object') throw 0
  } catch {
    throw new Refusal(400, 'not progress')
  }
  const data = gzipSync(text)
  if (data.length > LIMITS.packed) throw new Refusal(413, 'too large')
  return data
}

const revision = (tag: string | undefined) => Number(/^(?:W\/)?"(\d+)"$/.exec(tag ?? '')?.[1] ?? NaN)

export function api(shelf: Shelf, now: () => number = Date.now) {
  const request = counter(LIMITS.perMinute, 60_000, now)
  const fresh = counter(LIMITS.newPerDay, 86_400_000, now)

  async function answer(req: IncomingMessage, res: ServerResponse) {
    const path = req.url?.split('?')[0]
    if (path === '/api/health' && req.method === 'GET') {
      shelf.has('')
      return void res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok')
    }
    if (path !== '/api/progress') throw new Refusal(404, 'no such address')

    const who = household(String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? ''))
    request(who)
    const code = /^Bearer (\d{20})$/.exec(req.headers.authorization ?? '')?.[1]
    if (!code) throw new Refusal(401, 'no code')

    if (req.method === 'GET') {
      const entry = shelf.get(code)
      if (!entry) throw new Refusal(404, 'unknown code')
      res.setHeader('ETag', `"${entry.rev}"`)
      if (revision(req.headers['if-none-match']) === entry.rev) return void res.writeHead(304).end()
      return void res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Encoding': 'gzip', 'Content-Length': entry.data.length }).end(entry.data)
    }

    if (req.method === 'PUT') {
      const data = await packed(req)
      if (req.headers['if-none-match'] === '*') {
        fresh(who)
        if (shelf.count() >= LIMITS.codes) throw new Refusal(507, 'full')
        if (!shelf.create(code, data)) throw new Refusal(412, 'taken')
        return void res.writeHead(201, { ETag: '"1"' }).end()
      }
      const rev = revision(req.headers['if-match'])
      if (!rev) throw new Refusal(428, 'which state?')
      if (!shelf.replace(code, rev, data)) throw shelf.has(code) ? new Refusal(412, 'newer state') : new Refusal(404, 'unknown code')
      return void res.writeHead(204, { ETag: `"${rev + 1}"` }).end()
    }

    if (req.method === 'DELETE') {
      shelf.remove(code)
      return void res.writeHead(204).end()
    }
    throw new Refusal(405, 'no such method')
  }

  return createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    answer(req, res).catch((e) => {
      const known = e instanceof Refusal
      if (!known) console.error(e)
      if (res.headersSent) return void res.destroy()
      if (known && e.status === 429) res.setHeader('Retry-After', '60')
      // The rest of a body that is too large is not read any more.
      if (known && e.status === 413) res.setHeader('Connection', 'close')
      res.writeHead(known ? e.status : 500, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: known ? e.message : 'server' }))
    })
  })
}
