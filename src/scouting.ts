import type { Game, Player } from './engine'
import { clamp, rnd } from './random'
import { coachStaff, lead } from './strategy'

export const remoteLimit = 45

// In thousands. The office allocation resets at kickoff, independently of NIL.
export const officeBudget = (rating: number) =>
  Math.round(25 + 140 * (clamp(rating - 40, 0, 60) / 60) ** 1.55)

export function evaluator(g: Game, p: Player) {
  const coach = coachStaff(g).find((c) => c.role === lead(p.pos))!
  const level = g.skills?.evaluation ?? 0
  const bonus = level * 3 + (g.bg === 2 ? 6 : 0) + (g.staff.includes(p.state) ? 10 : 0)
  return {
    role: coach.role,
    evaluation: coach.evaluation,
    level,
    precision: clamp(Math.round(coach.evaluation * 0.7) + bonus),
    field: 32 + coach.scout + bonus,
    film: 18 + coach.scout + bonus,
  }
}

// Store precision with the report. Changing staff or buying a skill does not
// retroactively improve a previous observation.
export function evaluate(g: Game, p: Player, field: boolean, gain?: number) {
  const observer = evaluator(g, p)
  const amount = gain ?? (field ? observer.field : observer.film)
  const next = Math.min(field ? 100 : remoteLimit, p.scout + amount)
  if (next <= p.scout) return
  if (field || !p.inPerson) p.precision = Math.max(p.precision ?? 0, observer.precision)
  if (field) p.inPerson = true
  p.scout = next
  if (p.scout >= remoteLimit) g.films = g.films.filter((id) => id !== p.id)
}

export const hasProjection = (p: Player) => !!p.year || !!p.inPerson || p.scout > remoteLimit

export function estimate(p: Player, value: number, key: number | 'peak') {
  const field = hasProjection(p)
  const peak = key === 'peak'
  if ((peak && !field) || (!p.year && !p.scout)) return '—'
  if (key === -1 && (p.portal || p.scout === 100)) return String(value)
  const uncertainty = (100 - (p.precision ?? 50)) / 100
  const spread = Math.round(
    (peak ? 3 : 2) + (100 - p.scout) * (field ? 0.105 : 0.15) + uncertainty * (field ? 4 : 8),
  )
  // Highlight selections skew optimistic. A stable error avoids rerolling
  // the same report when switching views or reloading the save.
  const noise = rnd(p.id, peak ? 501 : key, 14) - 0.5
  const center = value + Math.round((noise + (field ? 0 : 0.32)) * spread)
  return clamp(center - spread) + '–' + clamp(center + spread, 0, peak || key === -1 ? 99 : 100)
}
