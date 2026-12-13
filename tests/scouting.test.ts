import { expect, test } from 'vitest'
import { act, advance, bids, create, locked, range, setHold, spots, you } from '../src/engine'
import { offerState } from '../src/contracts'
import { officeBudget } from '../src/scouting'
import { filmComparison, potentialRange, seasonRows } from '../src/stats'
import { summarize } from '../src/weekly'
import { restoreRecruiting, starsForRank } from '../src/classRatings'
import { schools } from '../src/schools'

const width = (s: string) => {
  const [low, high] = s.split('–').map(Number)
  return high - low
}

test('weekly free film projects the ceiling, compares production and can finish evaluations', () => {
  const g = create(
    schools.findIndex((s) => s.rating === 40),
    'Coach',
    140,
    0,
  )
  expect(g.expenses).toBe(25)
  expect(officeBudget(97)).toBe(302)
  const p = g.pool[6]
  p.due = 30
  g.expenses = 0
  expect(potentialRange(p)).toBe('—')
  expect(filmComparison(g, p)).toBeUndefined()
  act(g, p, 'film')
  expect(g.hours).toBe(39)
  expect(potentialRange(p)).toMatch(/–/)
  expect(filmComparison(g, p)?.rank).toBeGreaterThan(0)
  act(g, p, 'film')
  act(g, p, 'scout')
  expect(g.hours).toBe(39)
  for (let i = 0; i < 5 && p.scout < 100; i++) {
    advance(g)
    expect(locked(g, p, 'film')).toBeNull()
    act(g, p, 'film')
  }
  expect(g.expenses).toBe(0)
  expect(p.scout).toBe(100)
  expect(range(p)).toBe(String(p.talent))
  expect(potentialRange(p)).toMatch(/–/)
  expect(locked(g, p, 'film')).toBeTruthy()
  const q = g.pool[7]
  g.expenses = 2
  act(g, q, 'scout')
  act(g, q, 'scout')
  expect(q.scout).toBeLessThan(100)
  expect(filmComparison(g, q)).toBeUndefined()
  act(g, q, 'film')
  if (q.scout < 100) {
    advance(g)
    act(g, q, 'film')
  }
  expect(q.scout).toBe(100)
  expect(g.expenses).toBe(0)
})

test('specialists stay out of the top 380 and legacy careers keep their spend and ranks', () => {
  const g = create(0, 'RC', 16)
  function verify() {
    expect(new Set(g.pool.map((p) => p.rank)).size).toBe(5000)
    expect(g.pool.filter((p) => p.stars === 5)).toHaveLength(32)
    expect(g.pool.filter((p) => p.stars === 4)).toHaveLength(348)
    expect(g.pool.every((p) => p.stars === starsForRank(p.rank))).toBe(true)
    for (const pos of [11, 12]) {
      const players = g.pool.filter((p) => p.pos === pos)
      expect(Math.max(...players.map((p) => p.stars))).toBe(3)
      expect(players.every((p) => p.rank > 380)).toBe(true)
    }
  }
  verify()
  const first = g.pool.find((p) => p.rank === 1)!
  const kicker = g.pool.find((p) => p.pos === 11 && p.stars === 3)!
  ;[first.rank, kicker.rank] = [kicker.rank, first.rank]
  first.stars = 3
  kicker.stars = 5
  g.officeCap = 154
  g.expenses = 14
  restoreRecruiting(g)
  restoreRecruiting(g)
  verify()
  expect(g.expenses).toBe(officeBudget(97) - 140)
})

test('weekly report includes off-board work, actual deltas, and no previous-week actions', () => {
  const g = create(0, 'RC', 47)
  const [p, q] = g.pool.slice(6)
  act(g, p, 'film')
  act(g, p, 'call', p.motive)
  act(g, q, 'scout')
  const next = structuredClone(g)
  advance(next)
  const recap = summarize(g, next)
  expect(recap).toMatchObject({ hours: 4, expenses: 1, contacted: 2, evaluated: 2, won: 0 })
  expect(recap.rows.find((r) => r.id === p.id)).toMatchObject({
    actions: ['film', 'call'],
    gain: p.scout,
    change: p.interest - g.activity![p.id].interest,
  })
  expect(next.activity).toBeUndefined()
  expect(next.board).toHaveLength(0)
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
