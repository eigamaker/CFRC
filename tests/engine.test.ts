import { expect, test } from 'vitest'
import {
  create,
  advance,
  act,
  margin,
  spots,
  locked,
  you,
  range,
  time,
  changeJob,
  locate,
} from '../src/engine'
import { schools, rules } from '../src/schools'
test('classes and uncertainty', () => {
  const g = create(0, 'Alex', 73)
  expect(schools.length).toEqual(138)
  expect(new Set(g.pool.map((p) => p.rank)).size).toBe(5000)
  const p = g.pool[6]
  expect(range(p)).toBe('—')
  act(g, p, 'scout')
  expect(range(p)).toMatch(/–/)
  expect(g.hours).toEqual(22)
  expect(locked(g, p, 'family')).toBeTruthy()
  expect(locked(g, p, 'offer', margin(g) + 1)).toBeTruthy()
  g.week = 22
  expect(locked(g, p, 'call')).toBeTruthy()
})
test('deterministic signing, replay, coaching and draft', () => {
  const g = create(0, 'Alex', 73),
    p = g.pool[0]
  p.due = 12
  p.interest = 90
  p.met = p.family + 1
  act(g, p, 'call', p.motive)
  act(g, p, 'offer', 0, 1)
  act(g, p, 'nil', p.ask)
  const copy = JSON.parse(JSON.stringify(g))
  for (let i = 0; i < 11; i++) {
    advance(g)
    advance(copy)
  }
  expect(g.queue).toEqual(copy.queue)
  expect(p.chosen).toBe(0)
  const id = p.id
  while (g.year < 2027) advance(g)
  expect(you(g).players.some((a) => a.id === id)).toBe(true)
  while (g.week < 41) advance(g)
  expect(Math.abs(p.promised!)).toBe(1)
  while (g.year < 2033) advance(g)
  expect(locate(g, id)).toBeTruthy()
}, 30000)
test('40 seasons of AI play stay within roster and budget limits', () => {
  const g = create(50, 'Alex', 73)
  let max = 0
  for (let n = 0; n < 40; n++) {
    const yr = g.year
    while (g.year === yr) {
      if (g.fired) changeJob(g, g.jobs[0])
      let prev = time(g)
      const start = performance.now()
      advance(g)
      g.queue = []
      max = Math.max(performance.now() - start, max)
      if (time(g) <= prev) throw new Error('calendar stuck')
    }
    const ids = new Set<number>()
    for (const team of g.teams) {
      if (team.players.length > rules.limit) throw new Error(yr + ' size ' + team.players.length)
      for (const p of team.players) {
        if (ids.has(p.id)) throw new Error('duplicate id ' + p.id)
        ids.add(p.id)
      }
      if (team.used > team.nil) throw new Error(yr + ' spend ' + team.used + ' of ' + team.nil)
    }
  }
  console.log(
    'max tick ms',
    max,
    'archive',
    g.archive.length,
    'save MB',
    JSON.stringify(g).length / 1000000,
  )
}, 120000)
test('contacts, deadlines, camp and projections', () => {
  const g = create(0, 'Alex', 73),
    p = g.pool[6]
  p.due = 31
  const old = p.interest
  act(g, p, 'camp')
  for (let i = 0; i < 6; i++) act(g, p, 'message')
  expect(p.interest).toBeLessThan(old)
  while (g.week < 20) advance(g)
  expect(p.scout).toBe(100)
  expect(locked(g, p, 'camp')).toBeTruthy()
  while (g.week < 26) advance(g)
  expect(locked(g, p, 'family')).toBeNull()
  act(g, p, 'family', p.family)
  expect(p.met).toBeGreaterThan(0)
})
test('each drive reconciles with its scoreboard, then retention and a ten-day portal', () => {
  const g = create(0, 'Alex', 73)
  while (g.week < 45) advance(g)
  const games = g.games.filter((m) => [m.a, m.b].includes(g.me) && m.stage === 'Regular')
  expect(games.length).toBe(12)
  for (const m of games) {
    const score = (i: number) => m.drives!.filter((d) => d.side === i).reduce((a, d) => a + d.pts, 0)
    expect(score(m.a)).toBe(m.home)
    expect(score(m.b)).toBe(m.away)
  }
  const p = you(g).players.find((p) => p.year < 4)!
  act(g, p, 'retain', 0)
  expect(p.retained).toBeFalsy()
  act(g, p, 'retain', 500)
  expect(p.retained).toBe(true)
  while (g.week < 49) advance(g)
  const q = g.pool.find((p) => p.portal)!
  expect(q).toBeDefined()
  expect(range(q)).toBe(String(q.talent))
  act(g, q, 'offer')
  act(g, q, 'nil', q.ask)
  for (let i = 1; i <= 10; i++) {
    expect(g.day).toBe(i)
    advance(g)
  }
  expect(g.week).toBe(50)
  expect(g.day).toBe(0)
  expect(you(g).players.includes(p)).toBe(true)
})
test('a weekly conversation charges once and closes after the deadline', async () => {
  const { respond } = await import('../src/stories')
  const g = create(0, 'Alex', 73)
  advance(g)
  advance(g)
  const e = g.mail[0],
    p = g.pool[6]
  expect(e.topic).toBe('film')
  respond(g, p, e, 0)
  respond(g, p, e, 1)
  expect(g.hours).toBe(22)
  expect(p.scout).toBe(35)
  expect(e.reply).toBe(0)
})

test('fresh worlds randomize recruits and rosters while an explicit seed reproduces the world', () => {
  const a = create()
  const b = create()
  expect(a.seed).not.toBe(b.seed)
  const replay = create(0, a.name, a.seed)
  expect(JSON.stringify(replay)).toBe(JSON.stringify(a))
  expect(a.board).toEqual([])
  expect(b.board).toEqual([])
  for (const key of ['name', 'face', 'state', 'pos', 'talent', 'growth', 'family', 'motive'] as const) {
    expect(a.pool.slice(0, 8).map((p) => p[key])).not.toEqual(b.pool.slice(0, 8).map((p) => p[key]))
    expect(you(a).players.map((p) => p[key])).not.toEqual(you(b).players.map((p) => p[key]))
  }
  expect(
    a.teams.every((team, i) => team.players.some((p, j) => p.name !== b.teams[i].players[j].name)),
  ).toBe(true)
})

test('annual leads draw from the new class, and inbox stories reference those players', () => {
  const g = create(0, 'Alex', 73)
  const initial = g.pool.slice(0, 8)
  const ids = new Set(g.pool.map((p) => p.id))
  while (g.year === 2026) advance(g)
  expect(g.pool.length).toBe(5000)
  expect(
    g.pool.every(
      (p) => !ids.has(p.id) && p.due >= 8 && p.due < rules.signing && rules.contact(p.due) !== 'Dead',
    ),
  ).toBe(true)
  const targets = g.pool.slice(0, 8)
  expect(g.board).toEqual([])
  expect(new Set(targets.map((p) => p.id)).size).toBe(8)
  expect(g.films).toContain(targets[6].id)
  expect(g.demand).toBe(targets[2].id)
  for (const key of ['name', 'rank', 'pos', 'talent', 'due'] as const) {
    expect(targets.map((p) => p[key])).not.toEqual(initial.map((p) => p[key]))
  }
  for (const p of [targets[2], targets[6]]) {
    const message = g.mail.find((e) => e.year === g.year && e.pid === p.id)!
    expect(message.body[0]).toContain(p.name)
    expect(message.body[1]).toContain(p.name)
  }
})
