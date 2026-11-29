// Where a head's next agent goes, among the computers the user chose for the team, in the user's order
// (docs/agent-placement.md). Load is what the computers report; an agent placed since a computer's last report counts
// as load of its own, or several agents started in a row would all land on the first computer before it says it is busy

export const BUSY_MAX = 90
// The user at the computer keeps a third of it for their own work
export const PRESENT_MAX = 65
export const PRESENT_IDLE_SEC = 120
export const START_COST = 15
// A report older than this says nothing about now
export const LOAD_FRESH_MS = 10 * 60_000

export type Seat = {
  id: string
  name: string
  online: boolean
  locked?: boolean
  // Taken by the user for themselves: no agent goes there
  paused?: boolean
  apps?: { id: string, name: string }[]
  load?: { busy: number, idleSec?: number, at: number }
  // Agents placed there after its last load report
  fresh?: number
}

export type Placement =
  | { to: Seat, why: string }
  | { outside: Seat, why: string }
  | { none: string }

const loadNow = (s: Seat, now: number) => (s.load && now - s.load.at < LOAD_FRESH_MS ? s.load : undefined)
export const userAt = (s: Seat, now = Date.now()) => {
  const idle = loadNow(s, now)?.idleSec
  return idle !== undefined && idle < PRESENT_IDLE_SEC
}
export const capOf = (s: Seat, now = Date.now()) => (userAt(s, now) ? PRESENT_MAX : BUSY_MAX)
export const busyOf = (s: Seat, now = Date.now()) => (loadNow(s, now)?.busy ?? 0) + (s.fresh ?? 0) * START_COST
const hasApp = (s: Seat, app: string) => {
  const want = app.trim().toLowerCase()
  return !!s.apps?.some(a => a.id.toLowerCase() === want || a.name.toLowerCase() === want)
}
const describe = (s: Seat, now: number) => `${s.name} ${busyOf(s, now)}% busy${userAt(s, now) ? ' with the user at it' : ''}`

// Why the computers ahead of the chosen one in the order were passed by: for the user's line about the start
export type Passed = { name: string, why: 'offline' | 'locked' | 'paused' | 'busy' | 'no-app', busy?: number, userAt?: boolean }
export function passedBy(order: string[], seats: Seat[], chosen: string, { app, now = Date.now() }: { app?: string, now?: number } = {}): Passed[] {
  const byId = new Map(seats.map(s => [s.id, s]))
  const ahead = order.slice(0, Math.max(0, order.indexOf(chosen))).map(id => byId.get(id)).filter((s): s is Seat => !!s)
  return ahead.map((s): Passed => !s.online ? { name: s.name, why: 'offline' }
    : s.locked ? { name: s.name, why: 'locked' }
      : s.paused ? { name: s.name, why: 'paused' }
        : app && !hasApp(s, app) ? { name: s.name, why: 'no-app' }
          : { name: s.name, why: 'busy', busy: busyOf(s, now), userAt: userAt(s, now) })
}

// order: the team's computer ids, first preferred. seats: every computer known, online or not
export function placeAgent(order: string[], seats: Seat[], { app, now = Date.now() }: { app?: string, now?: number } = {}): Placement {
  const byId = new Map(seats.map(s => [s.id, s]))
  const team = order.map(id => byId.get(id)).filter((s): s is Seat => !!s)
  const ready = team.filter(s => s.online && !s.locked && !s.paused)
  const skipped = team.filter(s => !ready.includes(s)).map(s => `${s.name} ${!s.online ? 'offline' : s.locked ? 'locked' : 'paused by the user'}`)
  const pool = app ? ready.filter(s => hasApp(s, app)) : ready
  if (!pool.length) {
    if (app) {
      const outside = seats.find(s => s.online && !s.locked && !s.paused && !order.includes(s.id) && hasApp(s, app))
      if (outside) return { outside, why: `${app} is on ${outside.name}, which is not one of the team's computers` }
      return { none: `No team computer online has ${app}${skipped.length ? ` (${skipped.join(', ')})` : ''}.` }
    }
    return { none: `No team computer is online${skipped.length ? ` (${skipped.join(', ')})` : ''}.` }
  }
  const room = pool.find(s => busyOf(s, now) < capOf(s, now))
  const passed = (upTo: Seat) => pool.slice(0, pool.indexOf(upTo)).map(s => `${describe(s, now)}, over ${capOf(s, now)}%`)
  const notes = (extra: string[]) => [...extra, ...skipped].join('; ')
  if (room) {
    const before = notes(passed(room))
    return { to: room, why: `${describe(room, now)}${app ? `, has ${app}` : ''}${before ? `; ${before}` : ''}` }
  }
  // Everyone is full: the least loaded for its limit, the user's order breaking ties
  const least = pool.reduce((a, b) => (busyOf(b, now) - capOf(b, now) < busyOf(a, now) - capOf(a, now) ? b : a))
  const rest = notes([])
  return { to: least, why: `every team computer${app ? ` with ${app}` : ''} is over its limit, ${least.name} the least (${describe(least, now)})${rest ? `; ${rest}` : ''}` }
}
