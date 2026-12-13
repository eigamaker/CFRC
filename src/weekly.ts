import { type Act, type Game, type Player, range, time, you } from './engine'
import { potentialRange } from './stats'

type Task = Act | 'reply' | 'familyReply' | 'status'
export type Activity = {
  scout: number
  interest: number
  actions: Task[]
}

export function noteAction(g: Game, p: Player, action: Task) {
  const log = (g.activity ??= {})
  const entry = (log[p.id] ??= { scout: p.scout, interest: p.interest, actions: [] })
  entry.actions.push(action)
}

// Capture values, not live player references. A file opened from a recap can
// start next week's work without changing the result of the previous week.
export function summarize(before: Game, after: Game) {
  const log = before.activity ?? {}
  const tracked = new Set([...before.board, ...before.starred])
  const pool = new Map(after.pool.map((p) => [p.id, p]))
  const roster = new Map(you(after).players.map((p) => [p.id, p]))
  const sameClass = before.year === after.year
  const rows = []
  for (const old of [...before.pool, ...you(before).players]) {
    const entry = log[old.id]
    const p = pool.get(old.id) ?? roster.get(old.id)
    if (!p) continue
    const decision = sameClass && old.school < 0 && old.chosen !== p.chosen
    const involved =
      tracked.has(p.id) || old.offer >= 0 || old.chosen === before.me || p.chosen === before.me
    const gain = p.scout - (entry?.scout ?? old.scout)
    const change = p.interest - (entry?.interest ?? old.interest)
    if (!entry && (!involved || (!decision && !gain && !change))) continue
    rows.push({
      id: p.id,
      name: p.name,
      pos: p.pos,
      face: p.face,
      actions: entry?.actions ?? [],
      change,
      gain,
      scout: p.scout,
      interest: p.interest,
      ovr: range(p),
      peak: potentialRange(p),
      decision: decision ? p.chosen : undefined,
      retained: p.retained,
      hold: p.hold,
      offer: p.offer,
      priority: (decision ? 1000 : 0) + (entry ? 200 : 0) + Math.abs(change) + gain,
    })
  }
  rows.sort((a, b) => b.priority - a.priority)
  const items = after.mail.filter((e) => time(e) > time(before))
  const events = items.filter(
    (e) => e.topic || e.type === 'game' || e.type === 'portal' || e.type === 'coach',
  )
  const spotlight = [
    ...(before.officeNotes ?? []),
    ...(events.length ? events : items).slice(0, 3).map((e) => e.title),
  ]
  const next = after.pool
    .filter(
      (p) =>
        p.chosen < 0 &&
        (tracked.has(p.id) || p.offer >= 0 || log[p.id]) &&
        (p.portal ? !!after.day && p.due > after.day : after.week < 44 && p.due > after.week),
    )
    .sort((a, b) => a.due - b.due)[0]
  return {
    start: { year: before.year, week: before.week, day: before.day },
    end: { year: after.year, week: after.week, day: after.day },
    hours: (before.day ? 8 : 40) - before.hours,
    expenses: Math.max(
      0,
      (before.openingFunds ?? before.officeCap ?? before.expenses) - before.expenses,
    ),
    contacted: Object.keys(log).length,
    won: rows.filter((r) => r.decision === before.me).length,
    evaluated: rows.filter((r) => r.gain > 0).length,
    next: next && { id: next.id, name: next.name, due: next.due, portal: next.portal },
    rows,
    spotlight,
    mail: items.length,
  }
}
