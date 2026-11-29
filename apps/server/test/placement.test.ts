import { test } from 'node:test'
import assert from 'node:assert/strict'
import { placeAgent, passedBy, type Seat, type Placement } from '../src/placement.ts'

const NOW = 1_000_000_000
const seat = (id: string, busy: number | undefined, more: Partial<Seat> = {}): Seat => ({
  id, name: id.toUpperCase(), online: true, ...(busy !== undefined && { load: { busy, idleSec: 3600, at: NOW - 30_000 } }), ...more,
})
const to = (p: Placement) => ('to' in p ? p.to.id : 'outside' in p ? `outside:${p.outside.id}` : `none`)

test('the first team computer with room takes the agent, in the user order, and the others never do', () => {
  assert.equal(to(placeAgent(['mac', 'pc'], [seat('pc', 10), seat('mac', 40)], { now: NOW })), 'mac')
  assert.equal(to(placeAgent(['mac', 'pc'], [seat('pc', 10), seat('mac', 91)], { now: NOW })), 'pc')
  // A computer outside the list takes nothing, however idle
  assert.equal(to(placeAgent(['mac', 'pc'], [seat('pc', 92), seat('mac', 95), seat('work', 0)], { now: NOW })), 'pc')
  const p = placeAgent(['mac', 'pc'], [seat('pc', 10), seat('mac', 91)], { now: NOW })
  assert.ok('to' in p && /PC 10% busy; MAC 91% busy, over 90%/.test(p.why), JSON.stringify(p))
})

test('a computer the user paused takes no agent, even one for its app', () => {
  const p = placeAgent(['pc', 'mac'], [seat('pc', 0, { paused: true }), seat('mac', 50)], { now: NOW })
  assert.ok('to' in p && p.to.id === 'mac' && /PC paused by the user/.test(p.why), JSON.stringify(p))
  const studio = [{ id: 'roblox-studio', name: 'Roblox Studio' }]
  assert.deepEqual(placeAgent(['mac'], [seat('mac', 0), seat('pc', 0, { paused: true, apps: studio })], { app: 'Roblox Studio', now: NOW }), { none: 'No team computer online has Roblox Studio.' })
})

test('the user hears why the computers ahead of the chosen one were passed by', () => {
  const studio = [{ id: 'Roblox_Studio', name: 'Roblox Studio' }]
  const seats = [seat('mac', 0, { online: false }), seat('pc', 92, { load: { busy: 92, idleSec: 10, at: NOW } }), seat('work', 0, { paused: true }), seat('cloud', 0), seat('w2', 0, { apps: studio })]
  assert.deepEqual(passedBy(['mac', 'pc', 'work', 'cloud'], seats, 'cloud', { now: NOW }), [
    { name: 'MAC', why: 'offline' }, { name: 'PC', why: 'busy', busy: 92, userAt: true }, { name: 'WORK', why: 'paused' },
  ])
  assert.deepEqual(passedBy(['cloud', 'w2'], seats, 'w2', { app: 'Roblox Studio', now: NOW }), [{ name: 'CLOUD', why: 'no-app' }])
  assert.deepEqual(passedBy(['pc', 'mac'], seats, 'pc', { now: NOW }), [], 'the first one needs no reason')
})

test('offline and locked computers are skipped; with none left the head hears why', () => {
  assert.equal(to(placeAgent(['mac', 'pc'], [seat('pc', 50), seat('mac', 0, { online: false })], { now: NOW })), 'pc')
  assert.equal(to(placeAgent(['mac', 'pc'], [seat('pc', 50, { locked: true }), seat('mac', 0)], { now: NOW })), 'mac')
  const none = placeAgent(['mac', 'pc'], [seat('pc', 0, { online: false }), seat('mac', 0, { online: false })], { now: NOW })
  assert.deepEqual(none, { none: 'No team computer is online (MAC offline, PC offline).' })
})

test('the user at a computer keeps a third of it: full at 65% then, its place in the order the same', () => {
  const here = (busy: number) => seat('pc', busy, { load: { busy, idleSec: 20, at: NOW - 30_000 } })
  assert.equal(to(placeAgent(['pc', 'mac'], [here(60), seat('mac', 0)], { now: NOW })), 'pc')
  assert.equal(to(placeAgent(['pc', 'mac'], [here(70), seat('mac', 0)], { now: NOW })), 'mac')
  // Gone from it for a while: back to 90%
  assert.equal(to(placeAgent(['pc', 'mac'], [seat('pc', 85, { load: { busy: 85, idleSec: 600, at: NOW } }), seat('mac', 0)], { now: NOW })), 'pc')
})

test('agents placed since a computer last reported count as its load, so a burst spreads out', () => {
  assert.equal(to(placeAgent(['pc', 'mac'], [seat('pc', 50, { fresh: 2 }), seat('mac', 0)], { now: NOW })), 'pc')
  assert.equal(to(placeAgent(['pc', 'mac'], [seat('pc', 50, { fresh: 3 }), seat('mac', 0)], { now: NOW })), 'mac')
  // A stale report says nothing: only the fresh agents count
  assert.equal(to(placeAgent(['pc', 'mac'], [seat('pc', 99, { load: { busy: 99, at: NOW - 20 * 60_000 } }), seat('mac', 0)], { now: NOW })), 'pc')
})

test('all full: the least loaded for its limit, at once', () => {
  assert.equal(to(placeAgent(['mac', 'pc', 'cloud'], [seat('mac', 95), seat('pc', 92), seat('cloud', 99)], { now: NOW })), 'pc')
  const p = placeAgent(['mac', 'pc'], [seat('mac', 95), seat('pc', 95)], { now: NOW })
  assert.equal(to(p), 'mac', 'a tie goes by the order')
  assert.ok('to' in p && /every team computer is over its limit/.test(p.why))
})

test('a task for an app goes where the app is, even busy or lower in the order; outside the list it needs the user', () => {
  const studio = [{ id: 'roblox-studio', name: 'Roblox Studio' }]
  const seats = [seat('mac', 0), seat('pc', 95, { apps: studio })]
  assert.equal(to(placeAgent(['mac', 'pc'], seats, { app: 'Roblox Studio', now: NOW })), 'pc')
  assert.equal(to(placeAgent(['mac', 'pc'], seats, { app: 'roblox-studio', now: NOW })), 'pc')
  assert.equal(to(placeAgent(['mac'], seats, { app: 'Roblox Studio', now: NOW })), 'outside:pc')
  assert.deepEqual(placeAgent(['mac', 'pc'], seats, { app: 'Blender', now: NOW }), { none: 'No team computer online has Blender.' })
  // Studio driven only through its MCP server is listed by the server's name
  const byServer = [seat('mac', 0), seat('pc', 0, { apps: [{ id: 'Roblox_Studio', name: 'Roblox Studio' }] })]
  assert.equal(to(placeAgent(['mac', 'pc'], byServer, { app: 'Roblox Studio', now: NOW })), 'pc')
})
