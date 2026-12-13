import { expect, test } from 'vitest'
import { create, advance, act, you, spots, changeJob } from '../src/engine'
import {
  backers,
  coachStaff,
  cultivate,
  fitsRequest,
  headlines,
  lead,
  meetBacker,
  pipeline,
  plan,
  playerStyle,
  requests,
  targets,
} from '../src/strategy'
import { seasonDate, date, deadline } from '../src/dates'
import { rules } from '../src/schools'

test('coach plans cover the full roster, replace seniors and subtract commitments', () => {
  const g = create(0, 'Coach', 18)
  const team = you(g)
  for (const t of g.teams) expect(targets(t).reduce((a, b) => a + b, 0)).toBe(rules.limit)
  const before = plan(g)
  expect(before[0].current).toBe(4)
  expect(before[0].need).toBe(1 + before[0].seniors)
  expect(requests(team, 0)).toBe('Pocket Passer')
  expect(spots(g)).toBe(rules.limit - team.players.length + before.reduce((n, r) => n + r.seniors, 0))
  const p = g.pool.find((p) => !p.pos && fitsRequest(team, p))!
  expect(playerStyle(p)).toBe(requests(team, 0))
  p.chosen = 0
  team.count++
  expect(plan(g)[0]).toMatchObject({ need: before[0].need - 1, commits: 1, matched: 1 })
  team.scheme = 3
  expect(targets(team)[1]).toBeGreaterThan(before[1].target)
  expect(fitsRequest(team, p)).toBe(false)
})
test('news uses national rank, decision timing and actual choices independent of board order and artwork', () => {
  const g = create(24, 'Coach', 49)
  expect(headlines(g)[0].rank).toBe(1)
  const p = g.pool.find((p) => p.rank === 8)!
  g.week = 6
  p.due = 7
  g.board = []
  p.face = 19
  g.pool.reverse()
  expect(headlines(g)[0]).toBe(p)
  p.chosen = 7
  g.week = 7
  expect(
    headlines(g)
      .map((p) => p.rank)
      .every((rank) => rank > 0 && rank <= 100),
  ).toBe(true)
  expect(new Set(headlines(g)).size).toBe(3)
})
test('portal deadlines, event dates and season rollover never run backwards', () => {
  for (let year = 2026; year <= 2035; year++) {
    let previous = 0
    for (let w = 1; w <= 52; w++) {
      for (let day = 1; day <= (w === 49 ? 10 : 1); day++) {
        const current = seasonDate(year, w, day).getTime()
        expect(current).toBeGreaterThan(previous)
        previous = current
      }
    }
    expect(seasonDate(year + 1, 1).getTime()).toBeGreaterThan(previous)
    expect(seasonDate(year, 1).getUTCDay()).toBe(1)
  }
  const g = create(0, 'Coach', 14)
  g.week = 49
  g.day = 4
  expect(date(g, false)).toEqual('Jan 7, 2027')
  expect(date(g, false, 49)).toEqual('Jan 4, 2027')
  expect(deadline(g, false, { ...g.pool[0], portal: true, due: 10 })).toBe('Jan 13')
})
test('staff scouting, region bonuses and personal connections follow their owners', () => {
  const g = create(0, 'Coach', 61)
  const [hc, oc, dc] = coachStaff(g)
  const st = oc.region
  const p = g.pool.find((p) => p.state === st && !p.scout)!
  const prior = p.interest
  expect(pipeline(g, st).oc).toBe(oc.bonus)
  expect(cultivate(g, st)).toBe(true)
  expect(cultivate(g, st)).toBe(false)
  expect(p.interest).toBe(prior + 1)
  expect(g.hours).toBe(22)
  act(g, p, 'scout')
  expect(p.scout).toBe(38 + [hc, oc, dc].find((c) => c.role === lead(p.pos))!.scout)
  g.jobs = [10]
  changeJob(g, 10)
  expect(coachStaff(g)[0].name).toBe(you(g).coach)
  expect(pipeline(g, st).personal).toBe(1)
})
test('booster meetings spend hours once per turn, bonuses settle at year-end and persist', () => {
  const g = create(0, 'Coach', 83)
  const amount = you(g).nil
  expect(meetBacker(g, 0)).toBe(true)
  expect(meetBacker(g, 0)).toBe(false)
  expect(g.hours).toBe(21)
  expect(you(g).nil).toBe(amount)
  expect(backers(g)[0].amount).toBe(Math.round(amount * 0.002))
  g.week = 52
  const p = g.pool.find((p) => p.id === g.demand)!
  p.chosen = g.me
  expect(backers(g)[0].done).toBe(true)
  const forecast = backers(g).reduce((s, b) => s + b.amount, 0)
  const copy = JSON.parse(JSON.stringify(g))
  advance(copy)
  expect(copy.boost).toBe(forecast)
  expect(backers(copy).map((b) => b.relationship)).toEqual([65, 40, 40])
  expect(backers(copy)[1].amount).toBeLessThan(0)
  expect(meetBacker(copy, 0)).toBe(true)
})
