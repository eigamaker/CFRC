import { expect, test } from 'vitest'
import { act, advance, bids, create, locked, range, setHold, spots, you } from '../src/engine'
import { offerState } from '../src/contracts'
import { officeBudget, remoteLimit } from '../src/scouting'
import { potentialRange, seasonRows } from '../src/stats'
import { schools } from '../src/schools'

const width = (s: string) => {
  const [low, high] = s.split('–').map(Number)
  return high - low
}

test('reels cost time once, follow-ups and calls cannot unlock potential, field work verifies OVR', () => {
  const g = create(
    schools.findIndex((t) => t.rating === 40),
    'Coach',
    140,
    0,
  )
  expect(g.expenses).toBe(25)
  expect(officeBudget(97)).toBeGreaterThan(g.expenses * 5)
  const p = g.pool[6]
  g.expenses = 0
  act(g, p, 'film')
  expect(g.hours).toBe(39)
  expect(g.expenses).toBe(0)
  expect(range(p)).toMatch(/–/)
  expect(potentialRange(p)).toBe('—')
  act(g, p, 'film')
  act(g, p, 'scout')
  expect(g.hours).toBe(39)
  g.board.push(p.id)
  p.due = 30
  while (g.week < 4) advance(g)
  expect(g.films).toContain(p.id)
  act(g, p, 'film')
  act(g, p, 'coach')
  act(g, p, 'coach')
  expect(p.scout).toBe(remoteLimit)
  expect(potentialRange(p)).toBe('—')
  expect(locked(g, p, 'film')).toBeTruthy()
  g.expenses = 2
  act(g, p, 'scout')
  expect(potentialRange(p)).toMatch(/–/)
  expect(g.expenses).toBe(1)
  act(g, p, 'scout')
  expect(range(p)).toBe(String(p.talent))
  expect(potentialRange(p)).toMatch(/–/)
  expect(range(p, 1)).toMatch(/–/)
})

test('stronger evaluators give narrower reports and saved observations remain stable', () => {
  const g = create(0, 'RC', 35, 0)
  const p = g.pool[6]
  p.talent = 60
  const copy = { ...p, id: p.id + 1000000 }
  g.pool.push(copy)
  act(g, p, 'film')
  const before = range(p)
  g.skills = { evaluation: 5, pitch: 0, pipeline: 0 }
  g.staff.push(p.state)
  act(g, copy, 'film')
  expect(width(range(copy))).toBeLessThan(width(before))
  expect(range(JSON.parse(JSON.stringify(p)))).toEqual(before)
  expect(width(range({ ...copy, scout: p.scout }))).toBeLessThan(width(before))
})

test('a zero-office portal scholarship can be live or held pending a real departure', () => {
  const g = create(0, 'RC', 140)
  g.week = 48
  advance(g)
  g.expenses = 0
  g.hours = 4.5
  const [p, q] = g.pool.filter((p) => p.portal && p.due === 10)
  act(g, p, 'offer')
  expect(offerState(g, p)).toBe('live')
  you(g).count += spots(g)
  act(g, q, 'offer')
  expect(offerState(g, q)).toBe('hold')
  expect(g.hours).toBe(2.5)
  expect(g.expenses).toBe(0)
  setHold(g, q, false)
  expect(q.hold).toBe(true)
  expect(bids(g, q).find((b) => b.i === g.me)?.available).toBe(false)
  while (g.day < 8 && !spots(g)) advance(g)
  expect(spots(g)).toBeGreaterThan(0)
  setHold(g, q, false)
  expect(offerState(g, q)).toBe('live')
  while (g.day < 10) advance(g)
  expect(locked(g, q, 'offer')).toBeTruthy()
})

test('season leaders stay in range even when the coaching staff needs an emergency quarterback', () => {
  const g = create(0, 'RC', 140)
  const t = you(g)
  t.players = t.players.filter((p) => p.pos !== 0)
  g.week = 26
  while (g.week < 48) advance(g)
  const total = (key: 'Pass Yds' | 'Rush Yds' | 'Rec Yds') =>
    t.players.reduce((sum, p) => sum + (p.box?.[key] ?? 0), 0)
  expect(total('Pass Yds')).toBeGreaterThan(1000)
  expect(total('Pass Yds')).toBe(total('Rec Yds'))
  expect(total('Pass Yds') + total('Rush Yds')).toBe(
    g.games
      .flatMap((m) => m.drives ?? [])
      .filter((d) => d.side === g.me)
      .reduce((sum, d) => sum + d.yards, 0),
  )
  const rushing = seasonRows(g, g.year, 1)
  const passing = seasonRows(g, g.year, 0)
  const receiving = seasonRows(g, g.year, 2)
  expect(passing.some(({ p, r }) => p.school === g.me && r.box.Att)).toBe(true)
  expect(Math.max(...rushing.map(({ r }) => r.box.Carries ?? 0))).toBeLessThan(420)
  expect(Math.max(...rushing.map(({ r }) => r.box['Rush Yds'] ?? 0))).toBeLessThan(2700)
  expect(passing.filter(({ r }) => (r.box['Pass Yds'] ?? 0) >= 4000).length).toBeLessThanOrEqual(5)
  const leader = Math.max(...receiving.map(({ r }) => r.box['Rec Yds'] ?? 0))
  expect(leader).toBeGreaterThan(1100)
  expect(leader).toBeLessThan(2000)
})
