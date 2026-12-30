// The devices and the real server together, with the database in memory. Needs Node 24, like the server itself.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { after, before, beforeEach, test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { digitsOf, join, newCode, server as client, type Link } from '../src/lib/exchange'
import { merge, same, shared, stamp, type Shared } from '../src/lib/merge'
import { emptyProgress, isSecure, recall, type Progress } from '../src/lib/progress'

const old = Number(process.versions.node.split('.')[0]) < 24 && 'node:sqlite needs Node 24'
const test24 = (name: string, run: () => Promise<void>) => test(name, { skip: old }, run)

let time = +new Date(2027, 0, 1, 12)
let shelf: import('../server/shelf.ts').Shelf
let http: import('node:http').Server
let address = ''

before(async () => {
  if (old) return
  const [{ api }, { Shelf }] = await Promise.all([import('../server/api.ts'), import('../server/shelf.ts')])
  shelf = new Shelf(':memory:', () => time)
  http = api(shelf, () => time).listen(0, '127.0.0.1')
  await once(http, 'listening')
  address = `http://127.0.0.1:${(http.address() as AddressInfo).port}/api/progress`
})
after(() => (http?.close(), http?.closeAllConnections()))
// A new day, so that no limit is reached by accident.
beforeEach(() => void (time += 86_400_000))

class Device {
  p: Progress
  link: Link | null = null
  wire: typeof fetch = fetch
  constructor(name: string) {
    this.p = { ...emptyProgress(), device: name }
  }
  api = () => client(address, (...a) => this.wire(...a))
  mine = () => shared(this.p)
  take = (put: (a: Shared, b: Shared) => Shared) => (theirs: Shared) => void (this.p = { ...this.p, ...put(this.mine(), theirs) })
  learn(vi: string) {
    const now = new Date((time += 1000))
    this.p = stamp(this.p, recall(recall(this.p, vi, true, now), vi, true, now), time)
  }
  async make() {
    const out = await this.api().create(newCode(), this.mine())
    if (out.kind === 'done') this.link = out.link
    return this.link!.code
  }
  async sync(first?: string) {
    const out = await this.api().exchange(first ? { code: first, rev: 0, print: '' } : this.link!, this.mine, this.take(first ? join : merge))
    if (out.kind === 'done') this.link = out.link
    return out.kind
  }
  knows = (...words: string[]) => words.every((w) => isSecure(this.p, w))
}
async function pair() {
  const [phone, mac] = [new Device('phone'), new Device('mac')]
  phone.learn('bố')
  const code = await phone.make()
  assert.equal(await mac.sync(code), 'done')
  return { phone, mac, code }
}
const offline = (() => Promise.reject(new TypeError('no network'))) as typeof fetch
const ask = (method: string, code: string, headers: Record<string, string> = {}, body?: BodyInit) => fetch(address, { method, headers: { Authorization: `Bearer ${code}`, ...headers }, body })
const file = () => JSON.stringify(shared(emptyProgress()))

test24('the second device gets everything and gives what it has', async () => {
  const phone = new Device('phone')
  const mac = new Device('mac')
  phone.learn('bố')
  mac.learn('mẹ')
  await mac.sync(await phone.make())
  assert.ok(mac.knows('bố', 'mẹ'))
  await phone.sync()
  assert.ok(phone.knows('bố', 'mẹ') && same(phone.mine(), mac.mine()))
})

test24('both learn offline, and both have everything afterwards', async () => {
  const { phone, mac } = await pair()
  phone.wire = mac.wire = offline
  phone.learn('anh')
  mac.learn('chị')
  assert.equal(await phone.sync(), 'later')
  assert.equal(await mac.sync(), 'later')
  phone.wire = mac.wire = fetch
  for (const d of [phone, mac, phone]) assert.equal(await d.sync(), 'done')
  assert.ok(phone.knows('bố', 'anh', 'chị') && mac.knows('bố', 'anh', 'chị'))
  assert.ok(same(phone.mine(), mac.mine()))
})

test24('two devices that send in the same moment do not overwrite each other', async () => {
  const { phone, mac } = await pair()
  phone.learn('anh')
  mac.learn('chị')
  await Promise.all([phone.sync(), mac.sync()])
  await Promise.all([phone.sync(), mac.sync()])
  assert.ok(phone.knows('anh', 'chị') && mac.knows('anh', 'chị'))
})

test24('a lost answer or a break in the middle does no harm', async () => {
  const { phone, mac } = await pair()
  phone.learn('anh')
  phone.wire = async (url, init) => {
    const res = await fetch(url, init)
    if (init?.method === 'PUT') throw new TypeError('lost on the way back')
    return res
  }
  assert.equal(await phone.sync(), 'later')
  phone.wire = fetch
  phone.learn('chị')
  assert.equal(await phone.sync(), 'done')
  await mac.sync()
  assert.ok(mac.knows('bố', 'anh', 'chị') && same(phone.mine(), mac.mine()))
})

test24('without a change, one small question is enough', async () => {
  const { mac } = await pair()
  const calls: string[] = []
  mac.wire = async (url, init) => {
    const res = await fetch(url, init)
    calls.push(`${init?.method} ${res.status}`)
    return res
  }
  await mac.sync()
  assert.deepEqual(calls, ['GET 304'])
})

test24('a device that was started over before joining takes nothing away', async () => {
  const { phone, code } = await pair()
  const tablet = new Device('tablet')
  tablet.p = { ...tablet.p, since: time + 5 }
  tablet.learn('em')
  await tablet.sync(code)
  await phone.sync()
  assert.ok(tablet.knows('bố', 'em') && phone.knows('bố', 'em'))
})

test24('starting over reaches the other devices', async () => {
  const { phone, mac } = await pair()
  mac.p = { ...emptyProgress(), device: 'mac', since: time + 1 }
  await mac.sync()
  await phone.sync()
  assert.deepEqual(phone.p.words, {})
})

test24('an unknown code creates nothing, a deleted one ends the sync everywhere', async () => {
  const before = shelf.count()
  assert.equal(await new Device('x').sync('12345678901234567890'), 'gone')
  assert.equal(shelf.count(), before)
  const { phone, mac, code } = await pair()
  assert.ok(await phone.api().erase(code))
  mac.learn('anh')
  assert.equal(await mac.sync(), 'gone')
  assert.ok(mac.knows('bố', 'anh'), 'the device keeps what it has')
  assert.equal(shelf.count(), before)
})

test24('a web server without sync never ends it', async () => {
  const { phone } = await pair()
  for (const res of [() => new Response('<h1>Not found</h1>', { status: 404 }), () => new Response('<html>', { status: 200 }), () => new Response('', { status: 502 }), () => new Response('{"words":{}}', { status: 200 })]) {
    phone.wire = async () => res()
    assert.equal(await phone.sync(), 'later')
  }
  phone.wire = fetch
  assert.equal(await phone.sync(), 'done')
})

test24('progress of a newer app is left alone', async () => {
  const { mac, code } = await pair()
  const got = await ask('GET', code)
  await ask('PUT', code, { 'If-Match': got.headers.get('etag')! }, JSON.stringify({ version: 3, words: {} }))
  assert.equal(await mac.sync(), 'old')
  assert.equal(((await (await ask('GET', code)).json()) as Progress).version, 3)
})

test24('the code is not in the database, and the data is packed', async () => {
  const { DatabaseSync } = await import('node:sqlite')
  const { Shelf } = await import('../server/shelf.ts')
  const { mkdtempSync, readFileSync, rmSync } = await import('node:fs')
  const dir = mkdtempSync(`${(await import('node:os')).tmpdir()}/shelf-`)
  const s = new Shelf(`${dir}/x.sqlite`)
  const code = newCode()
  s.create(code, gzipSync(file()))
  s.close()
  assert.ok(!readFileSync(`${dir}/x.sqlite`).includes(code))
  const row = new DatabaseSync(`${dir}/x.sqlite`).prepare('SELECT * FROM progress').get() as object
  assert.deepEqual(Object.keys(row), ['code', 'rev', 'used', 'data'], 'nothing else is stored')
  rmSync(dir, { recursive: true })
})

test24('what nobody uses for a year is deleted, what is only read stays', async () => {
  const [a, b] = [newCode(), newCode()]
  for (const c of [a, b]) await ask('PUT', c, { 'If-None-Match': '*' }, file())
  time += 300 * 86_400_000
  await ask('GET', a)
  time += 100 * 86_400_000
  shelf.tidy()
  assert.equal((await ask('GET', a)).status, 200)
  assert.equal((await ask('GET', b)).status, 404)
})

test24('the server refuses what is wrong, too large or too much', async () => {
  const code = newCode()
  const status = async (...a: Parameters<typeof ask>) => (await ask(...a)).status
  const fresh = { 'If-None-Match': '*' }
  assert.equal(await status('GET', '123'), 401)
  assert.equal(await status('PUT', code, fresh, 'hello'), 400)
  assert.equal(await status('PUT', code, fresh, '[1]'), 400)
  assert.equal(await status('PUT', code, { ...fresh, 'Content-Encoding': 'gzip' }, 'not packed'), 400)
  assert.equal(await status('PUT', code, { ...fresh, 'Content-Encoding': 'gzip' }, gzipSync(Buffer.alloc(9_000_000, 32))), 413, 'also if it only gets large when unpacked')
  const noise = Array.from({ length: 400_000 }, () => Math.random().toString(36)[3]).join('')
  assert.equal(await status('PUT', code, fresh, JSON.stringify({ ...emptyProgress(), noise })), 413)
  assert.equal(await status('PUT', code, {}, file()), 428)
  assert.equal(await status('PUT', code, { 'If-Match': '"1"' }, file()), 404)
  assert.equal(await status('PUT', code, fresh, file()), 201)
  assert.equal(await status('PUT', code, fresh, file()), 412)
  assert.equal(await status('POST', code), 405)
  time += 86_400_000
  for (let i = 0; i < 10; i++) assert.equal(await status('PUT', newCode(), fresh, file()), 201)
  assert.equal(await status('PUT', newCode(), fresh, file()), 429, 'ten new codes a day')
  let last = 0
  for (let i = 0; i < 60; i++) last = await status('GET', code)
  assert.equal(last, 429)
  time += 60_000
  assert.equal(await status('GET', code), 200)
})

test('a code is twenty digits, however it is typed', () => {
  for (let i = 0; i < 50; i++) assert.match(newCode(), /^\d{20}$/)
  assert.equal(digitsOf(' 38204 71956\n60318-24597 9'), '38204719566031824597')
})
