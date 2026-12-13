import type { Game, Player } from './engine'

// A bid of zero is a scholarship without NIL. Negative means no scholarship.
// Keep the original wire format so in-progress careers can still be opened.
export const hasOffer = (p: Player) => p.offer >= 0
export const eligibleYears = (p: Player) => Math.max(0, 4 - p.year)
export const onAid = (p: Player) => p.scholarship ?? (p.nil > 0 || !!p.yearSigned)
export const expires = (g: Game, p: Player) => p.deal ?? g.year + eligibleYears(p)
export const minRenewal = (g: Game, p: Player) =>
  Math.max(1, Math.min(eligibleYears(p), expires(g, p) - g.year))

// All offers start next season. A raise changes future payments only.
// Contracts end on departure, even when a player transfers before the final year.
export function payment(g: Game, p: Player, offset: number) {
  if (p.year + offset > 4) return 0
  if (p.school < 0) return offset > 0 && offset <= (p.term || 1) ? p.nil : 0
  if (!offset) return p.nil
  return expires(g, p) >= g.year + offset ? (p.renewal ?? p.nil) : 0
}
export const renewalCost = (g: Game, p: Player, raise: number) => p.nil + raise - payment(g, p, 1)
export function reserved(g: Game, offset: number) {
  const team = g.teams[g.me]
  let total = team.players.reduce((v, p) => v + payment(g, p, offset), 0)
  for (const p of g.pool) if (p.chosen === g.me) total += payment(g, p, offset)
  return total
}

// Older careers reserved every returning player's current salary, even for
// agreements that end this season. Rebuild that forecast on load.
export function restoreContracts(g: Game) {
  for (const team of g.teams) {
    team.used = team.players.reduce((total, p) => total + payment(g, p, 1), 0)
  }
  return g
}
