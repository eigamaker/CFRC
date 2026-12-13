import type { Game } from './engine'
import { person, clamp } from './random'
import { states } from './schools'

export type Skill = 'evaluation' | 'pitch' | 'pipeline'
export type Skills = { evaluation: number; pitch: number; pipeline: number }
export const skillPoints = (g: Game) =>
  2 + Math.floor(g.xp / 60) - Object.values(g.skills ?? {}).reduce((a: number, b: number) => a + b, 0)
export function invest(g: Game, skill: Skill, state?: string) {
  if (g.fired || skillPoints(g) < 1) return false
  const skills = (g.skills ??= { evaluation: 0, pitch: 0, pipeline: 0 })
  if (skill === 'pipeline') {
    if (!state || !states.includes(state) || (g.pipeline[state] ?? 0) >= 15) return false
    const gain = Math.min(3, 15 - (g.pipeline[state] ?? 0))
    g.pipeline[state] = (g.pipeline[state] ?? 0) + gain
    for (const p of g.pool) if (p.state === state && p.chosen < 0) p.interest = clamp(p.interest + gain)
  } else if (skills[skill] >= 5) return false
  skills[skill]++
  return true
}

export type RecruiterRow = {
  school: number
  name: string
  count: number
  stars: number
  elite: number
  cost: number
  score: number
  rank: number
  efficiency: number
  valueRank: number
}
export type Review = { year: number; school: number; rows: RecruiterRow[] }
export function recruiters(g: Game): RecruiterRow[] {
  const groups = g.teams.map(() => [] as number[])
  const costs = g.teams.map(() => 0)
  for (const p of g.pool) {
    if (p.portal || p.chosen < 0) continue
    groups[p.chosen].push(p.stars)
    costs[p.chosen] += p.reservedCost ?? p.nil
  }
  const rows = groups.map((stars, school) => {
    stars.sort((a, b) => b - a)
    const score = stars.slice(0, 20).reduce((sum, n) => sum + [0, 1, 3, 8, 20, 40][n], 0)
    const cost = costs[school]
    // A small fixed base makes zero-NIL classes finite. No efficiency award
    // for tiny samples. Only the current high school class is scored.
    return {
      school,
      name: school === g.me ? g.name : person(g.seed + school * 719 + 31),
      count: stars.length,
      stars: stars.reduce((a, b) => a + b, 0),
      elite: stars.filter((n) => n >= 4).length,
      score,
      cost,
      rank: 0,
      valueRank: 0,
      efficiency: Math.round((score * 10000) / (1000 + cost)) / 10,
    }
  })
  function rank(list: RecruiterRow[], value: 'score' | 'efficiency', key: 'rank' | 'valueRank') {
    list.sort(
      (a, b) => b[value] - a[value] || b.elite - a.elite || a.cost - b.cost || a.school - b.school,
    )
    list.forEach((row, i) => {
      if (row.score) row[key] = i && row[value] === list[i - 1][value] ? list[i - 1][key] : i + 1
    })
  }
  rank(
    rows.filter((r) => r.count >= 5),
    'efficiency',
    'valueRank',
  )
  rank(rows, 'score', 'rank')
  return rows
}
export function seasonReview(g: Game) {
  const archive = (g.reviews ??= [])
  if (archive[0]?.year === g.year) return
  const rows = recruiters(g)
  archive.unshift({ year: g.year, school: g.me, rows })
  const own = rows.find((r) => r.school === g.me)!
  // A top-ten class or exceptional value on a substantial class opens
  // interviews regardless of the current school's prestige.
  const merit =
    own.rank === 1
      ? 99
      : own.rank && own.rank <= 10
        ? 97
        : own.valueRank && own.valueRank <= 10 && own.score >= 75
          ? 94
          : own.rank && own.rank <= 25
            ? 91
            : own.valueRank && own.valueRank <= 25 && own.score >= 50
              ? 86
              : 0
  const limit = Math.max(
    merit,
    Math.min(88, Math.floor(g.rep * 0.45 + 50 + Math.min(16, own.score / 12))),
  )
  g.jobs = own.score
    ? rows
        .filter((r) => r.school !== g.me && g.teams[r.school].rating <= limit)
        .sort((a, b) => g.teams[b.school].rating - g.teams[a.school].rating || a.score - b.score)
        .slice(0, 3)
        .map((r) => r.school)
    : []
  return own
}
