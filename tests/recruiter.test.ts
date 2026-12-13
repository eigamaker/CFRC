import { expect, test } from 'vitest'
import { act, advance, batchPlan, bids, create, dealBreaker, locked, runBatch, you } from '../src/engine'
import { invest, skillPoints, recruiters, seasonReview } from '../src/recruiter'
import { schools } from '../src/schools'
import { broadcastFrame } from '../src/ceremony'

test('selection preview charges eligible players once and leaves skipped players alone', () => {
  const g = create(0, 'Alex', 75)
  const [full, p, q, r] = g.pool.slice(6)
  full.scout = 100
  g.hours = 5
  const office = g.expenses
  const selected = [full, p, p, q, r]
  const preview = batchPlan(g, selected, 'scout')
  expect(preview).toMatchObject({ hours: 4, cost: 2 })
  expect(g.hours).toBe(5)
  const result = runBatch(g, selected, 'scout')
  expect(result.skipped).toEqual([full, r])
  expect(g.hours).toBe(1)
  expect(g.expenses).toBe(office - 2)
  expect(g.board).toEqual([])
  expect(p.scout).toBeGreaterThan(0)
  expect(q.scout).toBeGreaterThan(0)
  expect(r.scout).toBe(0)
  expect(locked(g, full, 'scout')?.[0]).toBe('Fully evaluated')
  act(g, r, 'message')
  expect(g.hours).toBe(0)
  expect(batchPlan(g, [q], 'message').queue).toHaveLength(0)
})
test('annual results reward quality and budget efficiency and preserve past employer at rollover', () => {
  const g = create(105, 'Alex', 38)
  const team = g.me
  g.pool = g.pool.slice(0, 48)
  g.pool.forEach((p, i) => {
    p.stars = i < 8 ? 5 : i < 40 ? 2 : 4
    p.chosen = i < 8 ? 1 : i < 40 ? 2 : team
    p.nil = i < 8 ? 2000 : 10
  })
  const rows = recruiters(g)
  expect(rows[0].school).toBe(1)
  expect(rows[1].school).toBe(team)
  expect(rows[1].valueRank).toBe(1)
  expect(rows.find((r) => r.school === 2)!.score).toBe(60)
  g.week = 49
  g.day = 10
  advance(g)
  expect(g.reviews![0].rows).toEqual(rows)
  expect(g.jobs.some((i) => g.teams[i].rating >= 90)).toBe(true)
  expect(seasonReview(g)).toBeUndefined()
  g.nextJob = g.jobs[0]
  const next = g.nextJob
  g.week = 52
  advance(g)
  expect(g.me).toBe(next)
  expect(g.reviews![0].school).toBe(team)
  expect(g.reviews![0].rows[1].name).toBe(g.name)
  expect(recruiters(g).every((row) => !row.rank && !row.valueRank)).toBe(true)
})
test('efficiency alone can attract a high profile school, skills boost evaluations and local ties', () => {
  const g = create(122, 'Alex', 16)
  const player = g.pool.find((p) => !p.scout)!
  const before = structuredClone(g)
  const old = before.pool.find((p) => p.id === player.id)!
  expect(invest(g, 'evaluation')).toBe(true)
  act(g, player, 'scout')
  act(before, old, 'scout')
  expect(player.scout).toBe(old.scout + 3)
  expect(invest(g, 'pipeline', player.state)).toBe(true)
  expect(g.pipeline[player.state]).toBe(3)
  expect(invest(g, 'pitch')).toBe(false)
  g.xp = 60
  expect(skillPoints(g)).toBe(1)
  expect(invest(g, 'pitch')).toBe(true)
  g.pool.slice(0, 135).forEach((p, i) => {
    p.chosen = i < 130 ? Math.floor(i / 5) : g.me
    p.stars = i < 130 ? 5 : 4
    p.nil = i < 130 ? 1200 : 20
  })
  expect(seasonReview(g)).toMatchObject({ rank: 27, valueRank: 1 })
  expect(g.jobs.some((i) => g.teams[i].rating >= 90)).toBe(true)
})
test('elite QB market, regional restrictions and NIL minimums hold even with max interest', () => {
  const g = create(0, 'Alex', 16)
  const p = g.pool.find((p) => p.stars === 5 && p.pos === 0)!
  expect(p.ask).toBeGreaterThanOrEqual(2800)
  expect(p.rivals.filter((i) => g.teams[i].rating >= 85).length).toBeGreaterThanOrEqual(3)
  p.firm = true
  p.motive = 3
  p.state = 'FL'
  p.offer = 0
  p.interest = 100
  expect(bids(g, p).find((x) => x.i === g.me)!.available).toBe(false)
  p.state = schools[g.me].state
  expect(dealBreaker(g, p, g.me, 0)).toBeNull()
  p.motive = 4
  expect(bids(g, p).find((x) => x.i === g.me)!.available).toBe(false)
  p.offer = p.ask
  expect(bids(g, p).find((x) => x.i === g.me)!.available).toBe(true)
  expect(you(g).count).toBe(0)
})
test('a thrown decoy goes off stage before the real cap moves', () => {
  const event = {
    ...create(0, 'Alex', 16).mail[0],
    twist: { kind: 'switch' as const, first: 1 },
    win: 0,
    toss: true,
  }
  expect(broadcastFrame(event, 13).toss).toBeGreaterThan(0.25)
  expect(broadcastFrame(event, 14.4).target).toBe(0)
  expect(broadcastFrame(event, 16).phase).toBe('final')
})

test('well-funded rivals contest an aggressive national blue-chip campaign', () => {
  const g = create(0, 'Alex', 47)
  const targets = g.pool
    .filter((p) => p.stars >= 4 && !p.firm && p.ask < 1000)
    .sort((a, b) => b.stars - a.stars || b.interest - a.interest)
    .slice(0, 36)
  while (g.week < 44) {
    for (const p of targets)
      if (p.chosen === -1 && p.due > g.week && g.hours >= 2 && p.offer < 0) {
        act(g, p, 'offer')
        act(g, p, 'nil', p.ask, 0, 3)
      }
    for (const p of targets)
      if (p.chosen === -1 && p.offer >= 0 && p.interest < 96) act(g, p, 'call', p.motive)
    advance(g)
    g.queue = []
  }
  expect(targets.filter((p) => p.chosen === g.me).length).toBeGreaterThan(5)
  expect(targets.filter((p) => p.chosen > 0 && g.teams[p.chosen].rating >= 80).length).toBeGreaterThan(7)
}, 15000)
