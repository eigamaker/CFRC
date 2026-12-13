import type { Game } from './engine'
import { officeBudget } from './scouting'
import { rnd } from './random'

export const starsForRank = (rank: number) =>
  rank <= 32 ? 5 : rank <= 380 ? 4 : rank <= 1750 ? 3 : rank <= 3400 ? 2 : rank <= 4600 ? 1 : 0

// Swap rather than clamp ranks, keeping exactly 32 five-stars and 348 four-stars.
// Each specialist exchanges places with a randomly drawn three-star field player.
export function rankClass(ranks: number[], positions: number[]) {
  const replacements = ranks
    .map((rank, i) => ({ rank, i }))
    .filter(({ rank, i }) => positions[i] < 11 && starsForRank(rank) === 3)
  for (let i = 0; i < ranks.length; i++) {
    if (positions[i] < 11 || ranks[i] > 380) continue
    const swap = replacements.pop()
    if (!swap) break
    ranks[swap.i] = ranks[i]
    ranks[i] = swap.rank
  }
}

export function askingPrice(seed: number, id: number, pos: number, rank: number) {
  const stars = starsForRank(rank)
  const roll = rnd(seed, id, 11)
  if (pos === 0 && stars === 5) return Math.round(2800 + roll * 1800 + (33 - rank) * 20)
  const multiplier = [
    stars === 4 ? 3.3 : 2.35,
    1,
    1.1,
    0.75,
    1.4,
    0.8,
    1.35,
    1,
    0.7,
    0.85,
    0.75,
    0.25,
    0.25,
  ][pos]
  return Math.round([0, 7, 25, 70, 265, 780][stars] * (0.6 + roll) * multiplier)
}

// Only the open class is re-rated. Keep prior player evaluations, signed
// amounts, recruiting actions and every dollar already spent.
export function restoreRecruiting(g: Game) {
  const rating = g.teams[g.me].rating
  const oldCap = g.officeCap ?? Math.round(30 + rating * 0.9)
  const budget = officeBudget(rating)
  if (budget > oldCap) {
    g.expenses += budget - oldCap
    g.officeCap = budget
  }
  g.openingFunds ??= g.expenses
  const players = g.pool.filter((p) => !p.portal)
  const reviewed = new Set(g.analyzed)
  for (const p of players)
    if (reviewed.has(p.id) && p.filmTurn === undefined) {
      if (p.scout > 45) p.inPerson = true
      p.filmTurn = 0
    }
  const ranks = players.map((p) => p.rank)
  rankClass(
    ranks,
    players.map((p) => p.pos),
  )
  const changed = new Set<number>()
  players.forEach((p, i) => {
    if (p.rank === ranks[i]) return
    const previous = p.stars
    p.rank = ranks[i]
    p.stars = starsForRank(p.rank)
    if (p.chosen < 0) p.ask = askingPrice(g.seed, p.id, p.pos, p.rank)
    else {
      g.teams[p.chosen].points += p.stars ** 2 - previous ** 2
      changed.add(p.chosen)
    }
  })
  for (const school of changed) {
    const best: number[] = []
    for (const p of players)
      if (p.chosen === school) best[p.pos] = Math.min(best[p.pos] ?? Infinity, p.rank)
    g.teams[school].bestRank = best
  }
  return g
}
