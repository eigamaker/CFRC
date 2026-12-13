import { expect, test } from 'vitest'
import {
  act,
  advance,
  bids,
  create,
  margin,
  movePriority,
  priorityOrder,
  respondToFamily,
  rnd,
  setHold,
  spots,
  you,
  proCities,
  benefits,
} from '../src/engine'
import { offerState } from '../src/contracts'
import { plan } from '../src/strategy'
import {
  nationalRanks,
  seasonRows,
  draftBoard,
  potentialRange,
  prepSeason,
  type Metric,
} from '../src/stats'

test('40 hours, scouting, follow, held and active offers are independent of the board', () => {
  const g = create(0, 'RC', 92)
  const [p, q, r] = g.pool.slice(6)
  g.pool = [p, q, r]
  p.pos = q.pos = 0
  r.pos = 2
  expect(g.hours).toBe(40)
  expect(potentialRange(p)).toBe('—')
  act(g, p, 'scout')
  expect(g.hours).toBe(38)
  expect(potentialRange(p)).toMatch(/–/)
  expect(prepSeason(p, g.seed).box.Att).toBeGreaterThan(0)
  g.starred.push(p.id)
  for (const player of [p, q]) {
    player.rivals = []
    player.due = 2
    act(g, player, 'offer', 0, 0, 1, true)
    act(g, player, 'nil', 100)
    player.interest = 100
  }
  expect(g.board).toEqual([])
  expect(plan(g)[0]).toMatchObject({ offers: 0, held: 2 })
  expect(bids(g, p)[0].available).toBe(false)
  setHold(g, q, false)
  expect(plan(g)[0]).toMatchObject({ offers: 1, held: 1 })
  expect(bids(g, q)[0].available).toBe(true)
  setHold(g, q, true)
  expect(q.interest).toBe(94)
  expect(bids(g, q)[0].available).toBe(false)
  setHold(g, q, false)
  g.board = [p.id, r.id, q.id]
  movePriority(g, q, -1)
  expect(priorityOrder(g).get(0)).toEqual([q.id, p.id])
  expect(g.board).toEqual([q.id, r.id, p.id])
  advance(g)
  expect(g.hours).toBe(40)
  expect(offerState(g, p)).toBeUndefined()
  expect(p.chosen).toBe(-1)
  expect(q.chosen).toBe(g.me)
  expect(plan(g)[0]).toMatchObject({ offers: 0, held: 0, commits: 1 })
})
test('a playing-time QB reopens when a higher ranked QB commits and frees his seat and NIL', () => {
  const g = create(0, 'RC', 51)
  const [p, q] = g.pool
  g.pool = [p, q]
  g.week = 10
  const before = spots(g),
    budget = margin(g)
  for (const player of [p, q]) {
    player.pos = 0
    player.rank = player === p ? 225 : 4
    player.motive = 0
    player.due = player === p ? 11 : 12
    player.rivals = []
    act(g, player, 'offer')
    act(g, player, 'nil', 100)
    player.interest = 100
  }
  advance(g)
  expect(p.chosen).toBe(0)
  advance(g)
  expect(p).toMatchObject({ chosen: -1, blockedBy: 0, due: 14 })
  expect(q.chosen).toBe(0)
  expect(margin(g)).toBe(budget - 100)
  expect(spots(g)).toBe(before - 1)
  expect(you(g).count).toBe(1)
  expect(offerState(g, p)).toBeUndefined()
  expect(bids(g, p)[0].available).toBe(false)
})
test('only a home visit unlocks family requests, and benefits can trigger a sanction without changing NIL', () => {
  const g = create(0, 'RC', 12)
  g.week = 17
  const p = g.pool.find(
    (p) => rnd(g.seed, g.year, p.id, 801) < 0.21 && rnd(g.seed, p.id, g.year, 846) < 0.24 && p.due > 20,
  )!
  const budget = margin(g)
  respondToFamily(g, p, 'accepted', 'car')
  expect(p.perk).toBeUndefined()
  act(g, p, 'family')
  expect(p.demandType).toBeDefined()
  const before = g.expenses
  respondToFamily(g, p, 'accepted')
  expect(g.expenses).toBe(before - benefits[p.demandType!][2])
  const h = g.hours
  respondToFamily(g, p, 'accepted')
  expect(g.hours).toBe(h)
  advance(g)
  expect(g.violations).toBe(1)
  expect(margin(g)).toBe(budget)
})
test('mock board, results, and nationwide offensive and defensive totals reconcile', () => {
  const g = create(0, 'RC', 97)
  const previous = seasonRows(g, g.year - 1, 0)
  const ranks = nationalRanks(previous, 'Pass Yds')
  expect(ranks.get(Math.max(...previous.map(({ r }) => r.box['Pass Yds'] ?? 0)))).toBe(1)
  const mock = draftBoard(g, g.draft, g.year)
  g.week = 10
  advance(g)
  expect(seasonRows(g, g.year - 1, 0)).toHaveLength(previous.length)
  expect(g.results?.filter((p) => p.draft)).toHaveLength(224)
  expect(mock[0].mockPick).toBe(1)
  const tied = [90, 80, 90, 40, 0].map((n) => ({
    p: mock[0],
    r: { school: 0, games: 4, starts: 3, box: { TKL: n } },
  }))
  expect([...nationalRanks(tied, 'TKL')]).toEqual([
    [90, 1],
    [80, 3],
    [40, 4],
  ])
  expect(new Set(g.results!.slice(0, 32).map((p) => p.proTeam)).size).toBe(proCities.length)
  g.week = 26
  advance(g)
  const sum = (i: number, key: Metric) => g.teams[i].players.reduce((v, p) => v + (p.box?.[key] ?? 0), 0)
  const games = g.games.filter((m) => m.week === 27)
  expect(games.length).toBeGreaterThan(0)
  for (const m of games) {
    for (const [a, b, pts] of [
      [m.a, m.b, m.home],
      [m.b, m.a, m.away],
    ]) {
      expect(sum(a, 'Pass Yds')).toBe(sum(a, 'Rec Yds'))
      expect(sum(a, 'Cmp')).toBe(sum(a, 'Rec'))
      expect(sum(a, 'Pass TD')).toBe(sum(a, 'Rec TD'))
      expect(sum(a, 'INT thrown')).toBe(sum(b, 'INT'))
      expect(sum(a, 'Sacks allowed')).toBe(sum(b, 'Sacks'))
      expect(sum(b, 'TKL')).toBeGreaterThan(0)
      expect((sum(a, 'Pass TD') + sum(a, 'Rush TD')) * 7 + sum(a, 'FG') * 3).toBe(pts)
    }
  }
})
