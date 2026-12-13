import { test, expect } from 'vitest'
import {
  act,
  advance,
  create,
  locked,
  margin,
  you,
  spots,
  reviewDonors,
  rnd,
  type Game,
  type Player,
} from '../src/engine'
import { payment, onAid, reserved, restoreContracts } from '../src/contracts'
import { backers, plan } from '../src/strategy'
import { schools } from '../src/schools'

test('open roles balance returning styles and resolve the WR and LB examples', () => {
  const g = create(0, 'RC', 51)
  const t = you(g)
  t.coach = 'Kai Price'
  const wr = t.players.filter((p) => p.pos === 2)
  const lb = t.players.filter((p) => p.pos === 8)
  wr.forEach((p, i) => {
    p.year = i < 4 ? 4 : 2
    p.alternateStyle = i >= 9
  })
  lb.forEach((p, i) => (p.year = i < 3 ? 4 : 2))
  const rooms = plan(g)
  expect(rooms[2]).toMatchObject({ target: 17, need: 9, preferredOpen: 5, otherOpen: 4 })
  expect(rooms[8]).toMatchObject({ target: 15, need: 8 })
  for (const r of rooms) expect(r.preferredOpen + r.otherOpen).toBe(r.need)
  g.pool[0].chosen = 0
  g.pool[0].pos = 2
  g.pool[0].alternateStyle = true
  expect(plan(g)[2]).toMatchObject({ need: 8, preferredOpen: 5, otherOpen: 3 })
})
test('film is instant, costs time and does not populate an empty board', () => {
  const g = create(1, 'RC', 9)
  const p = g.pool.find((p) => p.id === g.films[0])!
  const old = p.scout
  act(g, p, 'film')
  expect(g.hours).toBe(39)
  expect(p.scout).toBeGreaterThan(old)
  expect(g.films).not.toContain(p.id)
  expect(g.board).toEqual([])
  expect(g.analyzed).toEqual([p.id])
})
test('scholarship is sufficient, NIL is separate, fixed for the signed term and expires independently', () => {
  const g = create(0, 'RC', 17)
  const p = g.pool[0],
    q = g.pool[1]
  const opening = margin(g),
    count = spots(g)
  expect(locked(g, p, 'nil', 250)).toBeTruthy()
  for (const player of [p, q]) {
    player.rivals = []
    player.due = 2
    act(g, player, 'offer')
    player.interest = 100
  }
  expect(p.offer).toBe(0)
  expect(locked(g, p, 'nil', 0, 4)).toBeTruthy()
  expect(locked(g, p, 'nil', 200, 5)).toBeTruthy()
  act(g, p, 'nil', 250, 0, 3)
  expect(margin(g)).toBe(opening)
  advance(g)
  expect(spots(g)).toBe(count - 2)
  expect(locked(g, p, 'nil', 250, 2)).toBeTruthy()
  expect(locked(g, p, 'nil', 260, 4)).toBeNull()
  expect(margin(g)).toBe(opening - 250)
  expect(reserved(g, 1)).toBe(you(g).used + 250)
  expect([1, 2, 3, 4].map((n) => payment(g, p, n))).toEqual([250, 250, 250, 0])
  g.week = 52
  advance(g)
  expect(onAid(q)).toBe(true)
  expect(q.nil).toBe(0)
  expect(p.deal).toBe(2029)
  for (let i = 0; i < 3; i++) {
    expect(p.nil).toBe(250)
    p.games = 10
    g.week = 52
    advance(g)
  }
  expect(onAid(p)).toBe(true)
  expect(p.nil).toBe(0)
  expect(you(g).players).toContain(p)
})
test('transfers cannot bid beyond eligibility and retention cannot shorten a signed deal', () => {
  const g = create(0, 'RC', 14)
  const p = g.pool[0]
  g.week = 49
  g.day = 1
  p.portal = true
  p.year = 2
  p.due = 7
  act(g, p, 'offer')
  expect(locked(g, p, 'nil', 100, 3)).toBeTruthy()
  act(g, p, 'nil', 100, 0, 2)
  expect(p.term).toBe(2)
  const q = you(g).players.find((p) => p.year === 1)!
  g.week = 45
  g.day = 0
  expect(locked(g, q, 'retain', 150, 1)).toBeTruthy()
  const old = q.nil
  act(g, q, 'retain', 500, 0, 3)
  expect(q.nil).toBe(old)
  expect(payment(g, q, 1)).toBe(old + 500)
})
function verbal(g: Game, p: Player, school: number) {
  const team = g.teams[school]
  p.chosen = school
  p.nil = 100
  p.due = 12
  p.rivals = [1, 2]
  team.cost += 100
  team.count++
  team.points += p.stars ** 2 + 1
}
test('a rival commitment can flip on signing day and both budgets are reconciled', () => {
  const g = create(0, 'RC', 14),
    p = g.pool[0]
  g.week = 43
  verbal(g, p, 1)
  p.ask = 250
  p.interest = 100
  p.motive = p.family = 4
  act(g, p, 'offer')
  act(g, p, 'nil', 600, 0, 4)
  expect(p.challenge).toBe(true)
  advance(g)
  expect(p.chosen).toBe(0)
  expect(g.teams[1]).toMatchObject({ cost: 0, count: 0, points: 0 })
  expect(you(g)).toMatchObject({ cost: 600, count: 1, points: p.stars ** 2 + 1 })
  expect(locked(g, p, 'nil', 700, 4)).toBeTruthy()
  expect(g.queue[0]).toMatchObject({ scene: 9, win: 0 })
})
test('rival and home commitments can reopen, freeing both seats and NIL', () => {
  const g = create(0, 'RC', 14)
  g.week = 17
  const candidates = g.pool.filter((p) => rnd(g.seed, g.year, p.id, 18, 827) < 0.0025)
  const [p, q] = candidates
  verbal(g, p, 0)
  p.interest = 15
  p.offer = 100
  verbal(g, q, 1)
  advance(g)
  for (const [i, player] of [p, q].entries()) {
    expect(player).toMatchObject({ chosen: -1, due: 20, reopenedFrom: i })
    expect(g.teams[i].cost).toBe(g.pool.filter((p) => p.chosen === i).reduce((v, p) => v + p.nil, 0))
  }
})
test('donors can enter and exit across schools and stable groups remain', () => {
  const g = create(0, 'RC', 71)
  reviewDonors(g)
  const idx = g.teams.findIndex((t) => !!t.patron)
  expect(idx).toBeGreaterThanOrEqual(0)
  g.me = idx
  expect(backers(g)).toHaveLength(4)
  expect(g.news.some((n) => n.title[0].includes(schools[idx].name))).toBe(true)
  const amount = you(g).patron!.pledge
  g.week = 52
  advance(g)
  expect(you(g).patronPaid).toBe(amount)
  for (let i = 0; i < 50 && you(g).patron; i++) {
    g.year++
    reviewDonors(g)
  }
  expect(you(g).patron).toBeUndefined()
  expect(backers(g)).toHaveLength(3)
})

test.each([0, 1])('signing day can take a verbal from school %i to an AI challenger', (from) => {
  const g = create(0, 'RC', 36)
  g.week = 43
  const p = g.pool.find((p) => rnd(g.seed, g.year, p.id, 901) < 0.055)!
  verbal(g, p, from)
  p.rivals = from === 0 ? [2] : [1, 2]
  p.offer = from === 0 ? 100 : -1
  p.interest = 0
  p.ask = 500
  p.motive = p.family = 4
  // Make the competing school's offer clearly stronger.
  g.teams[1].rating = 30
  g.teams[1].nil = 0
  g.teams[2].rating = 99
  g.teams[2].nil = 50000
  advance(g)
  expect(p.chosen).toBe(2)
  expect(g.teams[from]).toMatchObject({ cost: 0, count: 0, points: 0 })
  expect(g.teams[2]).toMatchObject({ cost: p.nil, count: 1, points: p.stars ** 2 + 1 })
})

test('loading a legacy save preserves the shortlist and releases expiring salaries', () => {
  const g = create(0, 'RC', 14)
  const team = you(g),
    p = team.players.find((p) => p.year === 2)!
  p.deal = g.year
  g.board = [g.pool[0].id]
  const old = team.used
  restoreContracts(g)
  expect(team.used).toEqual(old - p.nil)
  expect(g.board).toEqual([g.pool[0].id])
  expect(reserved(g, 1)).toBe(team.used)
})
