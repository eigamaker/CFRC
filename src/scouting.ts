import type { Game, Player } from './engine'
import { clamp, rnd } from './random'
import { coachStaff, lead } from './strategy'

const referenceLimit = 45

// In thousands. The office allocation resets at kickoff, independently of NIL.
export const officeBudget = (rating: number) =>
  Math.round(25 + 300 * (clamp(rating - 40, 0, 60) / 60) ** 1.55)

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
  // Only reference calls have a ceiling. A weekly film review can finish
  // an evaluation without any travel, including after an in-person visit.
  const film = !field && gain === undefined
  const next = Math.min(field || film ? 100 : referenceLimit, p.scout + amount)
  if (next <= p.scout) return
  if (field || !p.inPerson) p.precision = Math.max(p.precision ?? 0, observer.precision)
  if (field) p.inPerson = true
  p.scout = next
  if (p.scout >= 100) g.films = g.films.filter((id) => id !== p.id)
}

export const observedInPerson = (p: Player) =>
  !!p.year || !!p.inPerson || (p.filmTurn === undefined && p.scout > referenceLimit)
export const hasProjection = (p: Player) => observedInPerson(p) || p.filmTurn !== undefined

function bounds(p: Player, value: number, key: number | 'peak') {
  const field = observedInPerson(p)
  const peak = key === 'peak'
  const uncertainty = (100 - (p.precision ?? 50)) / 100
  const spread = Math.round(
    (field ? 0 : 1) +
      (peak ? 3 : 2) +
      (100 - p.scout) * (field ? 0.075 : 0.1) +
      uncertainty * (field ? 3 : 6),
  )
  // Stable noise keeps the same report across views and save reloads.
  const noise = rnd(p.id, peak ? 501 : key, 14) - 0.5
  const center = value + Math.round((noise + (field ? 0 : 0.23)) * spread)
  const max = peak || key === -1 ? 99 : 100
  return [clamp(center - spread, 0, max), clamp(center + spread, 0, max)]
}
export function estimate(p: Player, value: number, key: number | 'peak') {
  if ((key === 'peak' && !hasProjection(p)) || (!p.year && !p.scout)) return '—'
  const verified = p.portal || p.scout === 100
  if (key === -1 && verified) return String(value)
  let [low, high] = bounds(p, value, key)
  // The player's peak includes the present. Keep both ends consistent
  // with the current estimate without exposing the underlying OVR.
  if (key === 'peak') {
    const current = verified ? [p.talent, p.talent] : bounds(p, p.talent, -1)
    low = Math.max(low, current[0])
    high = Math.max(high, current[1])
  }
  return low + '–' + high
}
