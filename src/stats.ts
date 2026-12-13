import type { Player, Game, Drive } from './engine'
import { clamp, rnd } from './random'

export const starters = [1, 1, 3, 1, 2, 3, 2, 2, 3, 2, 2, 1, 1]
export const categories = [
  ['Passing', 'パス', ['Pass Yds', 'Cmp', 'Att', 'Pass TD', 'INT thrown', 'Rush Yds', 'Rush TD']],
  ['Rushing', 'ラン', ['Rush Yds', 'Carries', 'Rush TD', 'Rec', 'Rec Yds', 'Rec TD']],
  ['Receiving', 'レシーブ', ['Rec Yds', 'Rec', 'Rec TD', 'Targets']],
  ['Blocking', 'ブロック', ['Pancakes', 'Snaps', 'Sacks allowed']],
  ['Defense', '守備', ['TKL', 'TFL', 'Sacks', 'INT', 'PBU', 'FF']],
  ['Kicking', 'キック', ['FG', 'FGA', 'XP', 'Long FG']],
  ['Punting', 'パント', ['Punts', 'Punt Yds', 'Inside 20', 'Long punt']],
] as const
export type Metric = (typeof categories)[number][2][number]
export type Box = Partial<Record<Metric, number>>
export type RecordLine = { school: number; games: number; starts: number; box: Box }
export const groupFor = (pos: number) => [0, 1, 2, 2, 3, 3, 4, 4, 4, 4, 4, 5, 6][pos]
export const columns = (pos: number) => categories[groupFor(pos)][2]
export const primary = (pos: number) => columns(pos)[0]
export const line = (p: Player): RecordLine => ({
  school: p.school,
  games: p.games,
  starts: p.starts,
  box: p.box ?? { [primary(p.pos)]: p.stats },
})

export function categoryIncludes(group: number, pos: number) {
  return groupFor(pos) === group || (group === 1 && pos === 0) || (group === 2 && pos === 1)
}

export function seasonRows(g: Game, year: number, group: number, pos = -1) {
  const rows: { p: Player; r: RecordLine }[] = []
  if (year !== g.year && year !== g.year - 1) return rows
  const previous = year === g.year - 1
  function add(p: Player, graduate = false) {
    if ((pos >= 0 && p.pos !== pos) || !categoryIncludes(group, p.pos)) return
    const r = previous && !graduate ? p.previous : p.portal ? { ...line(p), school: p.old! } : line(p)
    if (r) rows.push({ p, r })
  }
  for (const team of g.teams) for (const p of team.players) add(p)
  if (previous) {
    const grads = g.draft.length ? g.draft : g.draftYear === g.year ? (g.results ?? []) : []
    for (const p of grads) add(p, true)
  }
  for (const p of g.pool) if (p.portal) add(p)
  return rows
}

// Equal totals share a national rank. Filtering to one school retains it.
export function nationalRanks(rows: ReturnType<typeof seasonRows>, metric: Metric) {
  const totals = new Map<number, number>()
  for (const { r } of rows) {
    const n = r.box[metric]
    if (r.games && n) totals.set(n, (totals.get(n) ?? 0) + 1)
  }
  let rank = 1
  const ranks = new Map<number, number>()
  for (const n of Array.from(totals.keys()).sort((a, b) => b - a)) {
    ranks.set(n, rank)
    rank += totals.get(n)!
  }
  return ranks
}

// High school competition is simulated separately from the college schedule.
export function prepSeason(p: Player, seed: number): RecordLine {
  const roll = (n: number) => rnd(seed, p.id, n, 403)
  const games = 10 + Math.floor(roll(1) * 4)
  const starts = games
  const workload = starts * (0.7 + roll(3) * 0.55) * clamp((p.talent + 15) / 85, 0.45, 1.28)
  const n = (rate: number) => Math.round(workload * rate)
  let box: Box
  switch (groupFor(p.pos)) {
    case 0: {
      const att = n(26),
        cmp = Math.round(att * (0.48 + 0.23 * roll(4)))
      box = {
        Carries: n(7),
        Att: att,
        Cmp: cmp,
        'Pass Yds': Math.round(cmp * (10 + roll(5) * 6)),
        'Pass TD': n(1.4 + roll(7) * 1.6),
        'INT thrown': n(0.35 + roll(9)),
        'Rush Yds': n(7 + roll(6) * 51),
        'Rush TD': n(roll(8)),
      }
      break
    }
    case 1:
      box = {
        Carries: n(17),
        'Rush Yds': n(80 + roll(4) * 65),
        'Rush TD': n(0.7 + roll(5)),
        Rec: n(2),
        'Rec Yds': n(17),
        'Rec TD': n(0.2),
      }
      break
    case 2: {
      const rec = n((p.pos === 3 ? 2.5 : 4) + roll(4) * 2)
      box = {
        Rec: rec,
        'Rec Yds': Math.round(rec * (10 + roll(5) * 9)),
        Targets: Math.round(rec * 1.55),
        'Rec TD': n(0.3 + roll(6) * 0.8),
      }
      break
    }
    case 3:
      box = { Snaps: n(58), Pancakes: n(2 + roll(4) * 3), 'Sacks allowed': n(roll(5) * 0.45) }
      break
    case 4: {
      const front = p.pos < 8
      box = {
        TKL: n((p.pos === 8 ? 7 : 4) + roll(4) * 3),
        TFL: n((front ? 1 : 0.4) + roll(5)),
        Sacks: n(roll(6) * (front ? 1 : 0.4)),
        INT: n(roll(7) * (front ? 0.06 : 0.5)),
        PBU: n(roll(8) * (front ? 0.3 : 1)),
        FF: n(roll(9) * 0.35),
      }
      break
    }
    case 5:
      box = {
        FGA: n(1.5),
        FG: n(1.1),
        XP: n(3.2),
        'Long FG': n(1.1) ? Math.floor(35 + roll(4) * 19) : 0,
      }
      break
    default:
      box = {
        Punts: n(4),
        'Punt Yds': n(4) * Math.floor(36 + roll(4) * 10),
        'Inside 20': n(1.3),
        'Long punt': n(4) ? Math.floor(48 + roll(5) * 25) : 0,
      }
  }
  return { school: p.school, games, starts, box }
}

export const ceiling = (p: Player) =>
  Math.min(99, p.talent + Math.round((4 - Math.max(1, p.year)) * Math.max(1, 3 + p.growth * 0.65)))
export function potentialRange(p: Player) {
  if (!p.year && !p.scout) return '—'
  const error = Math.round((100 - p.scout) * 0.14) + 3
  const center = ceiling(p) + Math.round((rnd(p.id, 501) - 0.5) * error)
  return Math.max(30, center - error) + '–' + Math.min(99, center + error)
}

function add(p: Player | undefined, key: Metric, n = 1) {
  if (!p) return
  const box = (p.box ??= { [primary(p.pos)]: p.stats })
  box[key] = (box[key] ?? 0) + n
  if (key === primary(p.pos)) p.stats = box[key]!
}
function longest(p: Player | undefined, key: Metric, n: number) {
  if (p) add(p, key, Math.max(0, n - (p.box?.[key] ?? 0)))
}

// Allocate the simulated drive's yardage and points exactly once. A completed
// pass is credited to both the passer and receiver. Interceptions are paired.
export function recordGame(g: Game, side: number, drives: Drive[], off: Player[][], def: Player[][]) {
  let seq = 0
  const roll = () => rnd(g.year, g.seed, g.week, side, ++seq, 566)
  // Build the snap distribution once per unit. Rotation players get fewer
  // opportunities, even in games where they make an appearance.
  function distribution(unit: Player[][], roles: [number, number][], inverse = false) {
    const athletes: Player[] = [],
      cutoffs: number[] = []
    let total = 0
    for (const [pos, weight] of roles) {
      unit[pos].forEach((p, index) => {
        const ability = clamp(1 + (p.talent - 70) * 0.02, 0.4, 1.65)
        total += weight * (index < starters[pos] ? 1 : 0.26) * (inverse ? 1 / ability : ability)
        athletes.push(p)
        cutoffs.push(total)
      })
    }
    return () => {
      const draw = roll() * total
      for (let i = 0; i < cutoffs.length; i++) if (draw < cutoffs[i]) return athletes[i]
    }
  }
  const tackle = distribution(def, [
    [6, 1],
    [7, 0.9],
    [8, 2.2],
    [9, 0.8],
    [10, 1.2],
  ])
  const rush = distribution(def, [
    [6, 2.4],
    [7, 1.2],
    [8, 0.55],
  ])
  const coverage = distribution(def, [
    [9, 1.3],
    [10, 1],
    [8, 0.55],
  ])
  const receive = distribution(off, [
    [2, 1.6],
    [3, 1.3],
    [1, 1],
  ])
  const block = distribution(off, [
    [4, 1],
    [5, 1],
  ])
  const beaten = distribution(
    off,
    [
      [4, 1.25],
      [5, 1],
    ],
    true,
  )
  const scheme = [0.74, 0.57, 0.48, 0.31][g.teams[side].scheme]
  const k = off[11][0] ?? off[12][0],
    punter = off[12][0] ?? k
  const hasReceivers = off[2].length + off[3].length + off[1].length > 0
  let snaps = 0
  for (const drive of drives) {
    if (drive.side !== side) continue
    const td = drive.pts === 7
    const qb = off[0][1] && drive.q === 4 ? off[0][1] : off[0][0]
    const passing = !!(qb && hasReceivers) && (!off[1].length || roll() < scheme)
    const yds = drive.yards
    const air =
      qb && hasReceivers ? Math.round(yds * (passing ? 0.55 + roll() * 0.45 : roll() * 0.55)) : 0
    const catches = air ? Math.max(1, Math.round(air / (10 + roll() * 5))) : 0
    const attempts = qb && hasReceivers ? catches + Math.floor(roll() * 3) : 0
    for (let j = 0; j < attempts; j++) {
      const wr = receive()
      add(qb, 'Att')
      add(wr, 'Targets')
      if (j < catches) {
        const n = Math.floor(air / catches) + Number(j < air % catches)
        add(qb, 'Cmp')
        add(qb, 'Pass Yds', n)
        add(wr, 'Rec')
        add(wr, 'Rec Yds', n)
        if (td && passing && !j) {
          add(qb, 'Pass TD')
          add(wr, 'Rec TD')
        }
      } else if (roll() < 0.37) add(coverage(), 'PBU')
    }
    const runs = Math.max(1, Math.round((yds - air) / (3 + roll() * 3)))
    const runner = roll() < 0.16 ? qb : off[1][roll() < 0.76 ? 0 : 1]
    const rb = runner ?? off[1][0] ?? qb ?? receive()
    add(rb, 'Carries', runs)
    add(rb, 'Rush Yds', yds - air)
    if (td && !passing) add(rb, 'Rush TD')
    snaps += attempts + runs
    for (let j = 0; j < runs + catches - Number(td); j++) {
      const defender = tackle()
      add(defender, 'TKL')
      if (roll() < 0.073) add(defender, 'TFL')
    }
    const rusher = rush()
    const pressure = clamp(0.07 + ((rusher?.talent ?? 70) - 70) * 0.0013, 0.025, 0.105)
    if (rusher && roll() < 1 - (1 - pressure) ** attempts) {
      snaps++
      add(rusher, 'Sacks')
      add(rusher, 'TKL')
      add(rusher, 'TFL')
      add(beaten(), 'Sacks allowed')
    }
    add(block(), 'Pancakes')
    if (td) add(k, 'XP')
    else if (drive.pts === 3) {
      add(k, 'FGA')
      add(k, 'FG')
      longest(k, 'Long FG', Math.min(57, 93 - yds))
    } else if (attempts > catches && roll() < 0.24) {
      add(qb, 'INT thrown')
      add(coverage(), 'INT')
    } else if (roll() < 0.105) add(rush(), 'FF')
    else if (yds > 29 && roll() < 0.24) add(k, 'FGA')
    else {
      const n = Math.floor(32 + roll() * 23)
      add(punter, 'Punts')
      add(punter, 'Punt Yds', n)
      longest(punter, 'Long punt', n)
      if (n + yds >= 65) add(punter, 'Inside 20')
    }
  }
  for (const pos of [4, 5]) {
    const unit = off[pos]
    const backups = Math.max(0, unit.length - starters[pos])
    const share = 1 - (0.16 * backups) / starters[pos]
    unit.forEach((p, i) => add(p, 'Snaps', Math.round(snaps * (i < starters[pos] ? share : 0.16))))
  }
}

export function draftBoard(g: Game, candidates: Player[], year: number, actual = false) {
  const score = (p: Player) => {
    const s = line(p).box
    const value = p.stats / [800, 380, 330, 300, 12, 12, 32, 32, 35, 28, 28, 6, 16][p.pos]
    return (
      p.talent +
      p.starts * 0.27 +
      Math.min(6, value + (s.Sacks ?? 0) * 0.19 + (s.INT ?? 0) * 0.48) +
      [4, -1, 1, 0, 3, 0, 3, 2, 0, 2, 0, -10, -10][p.pos] +
      rnd(g.seed, p.id, year, actual ? 721 : 720) * 7
    )
  }
  return candidates
    .map((p) => ({ p, score: score(p) }))
    .sort((a, b) => b.score - a.score || a.p.id - b.p.id)
    .map((row) => row.p)
}
