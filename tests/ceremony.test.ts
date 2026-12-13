import { expect, test } from 'vitest'
import { advance, act, create, you } from '../src/engine'
import { respond } from '../src/stories'
import { broadcastFrame, onHead } from '../src/ceremony'

// Isolate the two-school race from whichever recruits happen to be on the opening board.
function recruit(seed: number, index: number, interest = 71) {
  const g = create(0, 'Alex', seed)
  const p = g.pool.find((p) => p.id === g.year * 10000 + index + 1)!
  Object.assign(p, {
    pos: 0,
    stars: 4,
    interest,
    motive: 2,
    family: 3,
    met: 1,
    due: 12,
    ask: 100,
    rivals: [1],
  })
  g.pool = [p, ...g.pool.filter((q) => q !== p)]
  // Keep this animation fixture independent of the blue-chip AI bid premium.
  g.teams[1].rating = 74
  p.firm = false
  g.board = [p.id]
  act(g, p, 'offer')
  act(g, p, 'nil', p.ask)
  g.week = p.due - 1
  return { g, p }
}

test.each([
  [73, 0, 'switch', true],
  [81, 1, 'switch', false],
  [77, 0, 'hesitate', true],
] as const)(
  'a %i decision shows only eligible caps and replays without changing the result',
  (seed, index, kind, won) => {
    const { g, p } = recruit(seed, index, won ? 90 : 10)
    advance(g)
    const e = g.queue.find((e) => e.pid === p.id)!
    expect(e.twist?.kind).toBe(kind)
    expect(e.finalists).toContain(e.twist?.first)
    expect(e.finalists).toContain(e.win)
    expect(e.twist?.first).not.toBe(e.win)
    expect(e.win).toBe(p.chosen)
    expect(e.win === g.me).toBe(won)
    const before = JSON.stringify(e)
    const first = broadcastFrame(e, kind === 'switch' ? onHead : 9.6)
    expect(first.phase).toBe('pick')
    expect(first.target).toBe(e.twist!.first)
    expect(broadcastFrame(e, kind === 'switch' ? 13 : 11).phase).toBe('return')
    const last = broadcastFrame(e, first.end)
    expect(last.phase).toBe('final')
    expect(last.target).toBe(e.win)
    expect(broadcastFrame(JSON.parse(before), first.end)).toEqual(last)
    expect(JSON.stringify(e)).toBe(before)
  },
)

test('an interruption leaves the seat and NIL open, then uses fresh bids once', () => {
  const { g, p } = recruit(83, 4, 71)
  const due = p.due
  const { count, points, cost } = you(g)
  advance(g)
  const e = g.queue.find((e) => e.pid === p.id)!
  expect(e.twist).toEqual({ kind: 'interrupted', first: g.me, concern: p.family })
  expect(e.win).toBeUndefined()
  expect(broadcastFrame(e, 13).phase).toBe('protest')
  expect(broadcastFrame(e, 20).phase).toBe('final')
  expect(p.chosen).toBe(-1)
  expect(p.due).toBe(due + 1)
  expect(you(g)).toMatchObject({ count, points, cost })
  expect(g.news.some((n) => n.pid === p.id && n.week === due)).toBe(false)
  g.queue = []
  const other = structuredClone(g)
  other.pool[0].offer = -1
  advance(other)
  expect(other.pool[0].chosen).toBeGreaterThan(0)
  expect(other.queue.find((e) => e.pid === p.id)?.rescheduled).toBe(true)

  const follow = g.mail.find((m) => m.pid === p.id && m.topic === 'reconsider')!
  const interest = p.interest
  const hours = g.hours
  respond(g, p, follow, 0)
  respond(g, p, follow, 1)
  expect(g.hours).toBe(hours - 4)
  expect(p.interest).toBe(interest + 15)
  advance(g)
  expect(p.chosen).toBe(g.me)
  expect(you(g)).toMatchObject({
    count: count + 1,
    cost: cost + p.offer,
    points: points + p.stars ** 2 + 1,
  })
  expect(g.queue.find((e) => e.pid === p.id)).toMatchObject({ rescheduled: true, win: g.me })
  expect(e.win).toBeUndefined()
})

test('a successful family meeting, the last week or a single finalist prevents postponement', () => {
  const { g } = recruit(83, 4, 71)
  for (const change of ['met', 'late', 'alone']) {
    const copy = structuredClone(g)
    const p = copy.pool[0]
    if (change === 'met') p.met = p.family + 1
    if (change === 'late') {
      p.due = 43
      copy.week = 42
    }
    if (change === 'alone') p.rivals = []
    advance(copy)
    expect(p.postponedAt).toBeUndefined()
    expect(p.chosen).toBeGreaterThanOrEqual(0)
    if (change === 'alone') expect(copy.queue.find((e) => e.pid === p.id)?.twist).toBeUndefined()
  }
})
