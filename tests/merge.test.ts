import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAPTERS } from '../src/content/index'
import { canonical, merge, readShared, same, shared, stamp, type Shared } from '../src/lib/merge'
import { emptyProgress, finishDrill, finishPart, finishTest, hearTone, isSecure, markSeen, recall, recordDrill, toneCount, topic, type Drill, type Progress } from '../src/lib/progress'
import { addMistake } from '../src/lib/spots'

const start = +new Date(2027, 0, 1, 12)
const at = (minute: number) => new Date(start + minute * 60_000)

/** A device that works like the store: every change is stamped, everything shared goes over the wire as text. */
class Device {
  p: Progress
  constructor(name: string) {
    this.p = { ...emptyProgress(), device: name }
  }
  do(minute: number, change: (p: Progress) => Progress) {
    this.p = stamp(this.p, change(this.p), +at(minute))
    return this
  }
  learn(minute: number, vi: string) {
    return this.do(minute, (p) => recall(recall(p, vi, true, at(minute)), vi, true, at(minute)))
  }
  get out(): Shared {
    return JSON.parse(JSON.stringify(shared(this.p)))
  }
  take(theirs: Shared) {
    this.p = { ...this.p, ...merge(shared(this.p), theirs) }
    return this
  }
}
const pair = () => [new Device('phone'), new Device('mac')] as const
const all = (...d: Device[]) => d.map((x) => x.out).reduce(merge)
const as = (s: Shared): Progress => ({ ...emptyProgress(), ...s })

test('two devices that learned apart both keep everything', () => {
  const [phone, mac] = pair()
  phone.learn(1, 'bố').do(2, (p) => finishPart(p, 'c1', 'listen')).do(3, (p) => finishDrill(p, 'c1r1', 'gap', ['gap', 'say']))
  mac.learn(1, 'mẹ').do(2, (p) => finishPart(p, 'c1', 'questions')).do(3, (p) => finishDrill(p, 'c1r1', 'say', ['gap', 'say']))
  const m = as(all(phone, mac))
  assert.ok(isSecure(m, 'bố') && isSecure(m, 'mẹ'))
  assert.deepEqual(m.stories.c1, { listen: true, questions: true })
  assert.deepEqual(topic(m, 'c1r1').parts, ['gap', 'say'])
})

test('of each word the newer state counts', () => {
  const [phone, mac] = pair()
  phone.learn(1, 'bố')
  mac.take(phone.out)
  phone.do(10, (p) => recall(p, 'bố', true, at(10)))
  mac.do(20, (p) => recall(p, 'bố', false, at(20)))
  assert.equal(all(phone, mac).words['bố'].streak, 0)
  phone.do(30, (p) => recall(p, 'bố', true, at(30)))
  assert.equal(all(phone, mac).words['bố'].streak, 4)
})

test('what is done stays done, even if the other device met it later', () => {
  const [phone, mac] = pair()
  phone.learn(1, 'bố').do(1, (p) => finishTest(p, CHAPTERS[0], 7, ['a'], at(1)))
  mac.do(50, (p) => markSeen(p, 'bố')).do(51, (p) => finishTest(p, CHAPTERS[0], 2, ['b'], at(51)))
  const m = as(all(phone, mac))
  assert.ok(isSecure(m, 'bố'))
  assert.deepEqual(m.tests.c1, { passed: true, best: 7, seen: ['a', 'b'] })
  assert.ok(topic(m, 'c1r1').passed)
})

test('the last answers are kept for each exercise by itself', () => {
  const [phone, mac] = pair()
  phone.do(1, (p) => recordDrill(p, 'c1r1', 'gap', false, 'x'))
  mac.do(2, (p) => recordDrill(p, 'c1r1', 'say', true, 'y'))
  const t = topic(as(all(phone, mac)), 'c1r1')
  assert.deepEqual(t.drills, { gap: [false], say: [true] })
  assert.deepEqual(t.seen, ['x', 'y'])
})

test('tones are added up, and counted once however often they are merged', () => {
  const [phone, mac] = pair()
  phone.do(1, (p) => hearTone(hearTone(p, 'hoi', true), 'hoi', false))
  mac.do(1, (p) => hearTone(p, 'hoi', true))
  for (let i = 0; i < 3; i++) (phone.take(mac.out), mac.take(phone.out))
  assert.deepEqual(toneCount(phone.p, 'hoi'), { right: 2, total: 3 })
  assert.deepEqual(toneCount(mac.p, 'hoi'), { right: 2, total: 3 })
})

test('a cleared weak spot, an unticked box and a removed note do not come back', () => {
  const [phone, mac] = pair()
  phone.do(1, (p) => ({ ...addMistake(p, { key: 'polite:ạ', bad: '', good: 'ạ' }), tasks: { c1: true }, flags: { 'Yes/no|x': { text: 'x', note: '' } } }))
  mac.take(phone.out)
  mac.do(2, (p) => ({ ...p, spots: {}, tasks: { c1: false }, flags: {} }))
  const m = all(phone, mac)
  assert.deepEqual([m.spots, m.tasks, m.flags], [{}, { c1: false }, {}])
  phone.take(m).do(3, (p) => addMistake(p, { key: 'polite:ạ', bad: '', good: 'ạ' }))
  assert.ok(all(phone, mac).spots['polite:ạ'], 'but a new mistake opens it again')
})

test('a clock that runs late does not lose a change', () => {
  const [phone, mac] = pair()
  phone.do(100, (p) => markSeen(p, 'bố'))
  mac.take(phone.out).do(5, (p) => recall(p, 'bố', true, at(5)))
  assert.equal(all(phone, mac).words['bố'].streak, 1)
})

test('starting over counts on all devices, and what is learned afterwards stays', () => {
  const [phone, mac] = pair()
  phone.learn(1, 'bố')
  mac.take(phone.out).learn(2, 'mẹ')
  phone.p = { ...emptyProgress(), device: 'phone', since: +at(3) }
  phone.learn(4, 'anh')
  assert.deepEqual(Object.keys(all(phone, mac).words), ['anh'])
  assert.deepEqual(Object.keys(all(mac, phone).words), ['anh'])
})

test('settings and the name of the device are not shared', () => {
  const out = new Device('phone').out as object
  assert.ok(!('settings' in out) && !('device' in out))
})

// Two hundred random histories on three devices, with merges at any time.
test('order and repetition change nothing', () => {
  let seed = 7
  const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n
  const words = ['bố', 'mẹ', 'anh', 'chị']
  const drills: Drill[] = ['gap', 'say', 'mean']
  for (let round = 0; round < 200; round++) {
    const three = ['a', 'b', 'c'].map((n) => new Device(n))
    for (let i = 0; i < 25; i++) {
      const d = three[rnd(3)]
      const t = rnd(12)
      const w = words[rnd(4)]
      const drill = drills[rnd(3)]
      const right = rnd(3) > 0
      const what = [
        () => d.do(t, (p) => recall(p, w, right, at(t))),
        () => d.do(t, (p) => recordDrill(p, 'c1r1', drill, right, w)),
        () => d.do(t, (p) => finishDrill(p, 'c1r1', drill, drills)),
        () => d.do(t, (p) => hearTone(p, 'nga', right)),
        () => d.do(t, (p) => addMistake(p, { key: `self:${w}`, bad: w, good: w })),
        () => d.do(t, (p) => ({ ...p, spots: {} })),
        () => d.do(t, (p) => ({ ...p, tasks: { ...p.tasks, c1: right } })),
        () => d.do(t, (p) => finishTest(p, CHAPTERS[0], rnd(8), [w], at(t))),
        () => d.take(three[rnd(3)].out),
        () => rnd(12) === 0 && (d.p = { ...emptyProgress(), device: d.p.device, since: +at(t) }),
      ]
      what[rnd(what.length)]()
    }
    const [a, b, c] = three.map((d) => d.out)
    const abc = merge(merge(a, b), c)
    for (const other of [merge(a, merge(b, c)), merge(merge(c, b), a), merge(b, merge(a, c)), merge(abc, a), merge(abc, abc), merge(b, abc)]) assert.equal(canonical(other), canonical(abc))
    assert.ok(same(abc, merge(c, abc)))
    for (const s of [a, b, c])
      if (s.since === abc.since) {
        for (const [vi, w] of Object.entries(s.words)) assert.ok(!w.secureOn || abc.words[vi].secureOn, 'no learned word gets lost')
        for (const x of s.topics.c1r1?.parts ?? []) assert.ok(abc.topics.c1r1.parts.includes(x), 'no finished part gets lost')
        assert.ok(!s.tests.c1?.passed || abc.tests.c1.passed)
      }
  }
})

test('only progress of this version is accepted', () => {
  assert.ok(readShared(new Device('a').out))
  for (const bad of [null, 'x', {}, { ...new Device('a').out, version: 3 }, { ...new Device('a').out, times: undefined }]) assert.equal(readShared(bad), null)
})
