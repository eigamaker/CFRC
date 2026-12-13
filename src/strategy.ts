import { offerState } from './contracts'
import type { Game, Player, Team, Pair } from './engine'
import { schools, positions, archetypes, schemes, rules, states } from './schools'
import { clamp, person, rnd } from './random'

// 53 on offense, 48 on defense and four specialists. A target is a
// recruiting priority, not a hard position cap.
const offenses = [
  [5, 5, 17, 4, 10, 12],
  [5, 8, 14, 5, 10, 11],
  [5, 7, 12, 7, 10, 12],
  [4, 10, 9, 8, 10, 12],
]
const defenses = [
  [10, 8, 10, 11, 9],
  [8, 7, 15, 9, 9],
  [9, 7, 9, 12, 11],
]
export const fronts = ['4–3', '3–4', '4–2–5']
const formations = offenses.map((o) => defenses.map((d) => [...o, ...d, 2, 2]))
export function front(team: Team) {
  let sum = 0
  for (let i = 0; i < team.coach.length; i++) sum += team.coach.charCodeAt(i)
  return sum % fronts.length
}
export const targets = (team: Team) => formations[team.scheme][front(team)]

const alternatives = [
  'Pocket Passer',
  'Power Back',
  'Possession',
  'Blocking',
  'Run Blocker',
  'Pass Protector',
  'Power Rusher',
  'Interior Rusher',
  'Coverage',
  'Zone Coverage',
  'Box Safety',
  'Power',
  'Accurate',
]
const standardJa =
  '司令塔 突破型 縦の脅威 レシーバー パス保護 パワー型 スピード型 ラン守備 司令塔 マン守備 ゾーン守備 精度型 飛距離型'.split(
    ' ',
  )
const alternateJa =
  'ポケットパサー パワー型 キャッチ重視 ブロック型 ラン重視 パス保護 パワー型 パスラッシュ カバー型 ゾーン守備 ラン守備 飛距離型 精度型'.split(
    ' ',
  )
const styleName = (pos: number, alt: boolean, ja: boolean) =>
  (ja ? (alt ? alternateJa : standardJa) : alt ? alternatives : archetypes)[pos]
const variant = (p: Player) => p.alternateStyle ?? rnd(p.id, 79) < 0.5
export const playerStyle = (p: Player, ja = false) => styleName(p.pos, variant(p), ja)
const offensivePreferences = [[0, 5], [5], [0, 1, 2, 3], [1, 2, 3, 4]]
const defensivePreferences = [
  [7, 8],
  [6, 9, 10],
  [7, 8, 9],
]
function preference(team: Team, pos: number) {
  if (pos < 6) return offensivePreferences[team.scheme].includes(pos)
  if (pos < 11) return defensivePreferences[front(team)].includes(pos)
  return team.scheme % 2 === pos % 2
}
export const fitsRequest = (team: Team, p: Player) => preference(team, p.pos) === variant(p)
export const requests = (team: Team, pos: number, ja = false) =>
  styleName(pos, preference(team, pos), ja)
export const lead = (pos: number) => (pos < 6 ? 'OC' : pos < 11 ? 'DC' : 'HC')
export function plan(g: Game) {
  const team = g.teams[g.me]
  const rooms = targets(team).map((target, pos) => ({
    pos,
    target,
    current: 0,
    seniors: 0,
    commits: 0,
    offers: 0,
    held: 0,
    preferredReturning: 0,
    preferredOpen: 0,
    otherOpen: 0,
    matched: 0,
    need: 0,
  }))
  for (const p of team.players) {
    rooms[p.pos].current++
    if (p.year >= 4) rooms[p.pos].seniors++
    else if (fitsRequest(team, p)) rooms[p.pos].preferredReturning++
  }
  for (const p of g.pool) {
    if (p.chosen === g.me) {
      rooms[p.pos].commits++
      if (fitsRequest(team, p)) rooms[p.pos].matched++
    } else if (offerState(g, p)) {
      if (p.hold) rooms[p.pos].held++
      else rooms[p.pos].offers++
    }
  }
  for (const r of rooms) {
    r.need = Math.max(0, r.target - r.current + r.seniors - r.commits)
    // Aim for a 60/40 mix across the whole room, including returning players.
    const preferredGoal = Math.round(r.target * 0.6)
    r.preferredOpen = clamp(preferredGoal - r.preferredReturning - r.matched, 0, r.need)
    r.otherOpen = r.need - r.preferredOpen
  }
  return rooms
}

export type Room = ReturnType<typeof plan>[number]
export function breakdown(team: Team, r: Room, ja: boolean) {
  const secondary = styleName(r.pos, !preference(team, r.pos), ja)
  return (
    [
      r.preferredOpen && requests(team, r.pos, ja) + ' × ' + r.preferredOpen,
      r.otherOpen && secondary + ' × ' + r.otherOpen,
    ]
      .filter(Boolean)
      .join(' · ') || '—'
  )
}
export const fillsNeed = (t: Team, p: Player, r: Room) =>
  (fitsRequest(t, p) ? r.preferredOpen : r.otherOpen) > 0
export function priority(rooms: Room[], role: string) {
  return rooms
    .filter((r) => r.need && (role === 'HC' || lead(r.pos) === role))
    .sort((a, b) => b.need - a.need)[0]
}
const hotbeds = 'CA TX FL GA OH LA PA AL NC MI NJ AZ WA VA TN'.split(' ')
export function coachStaff(g: Game) {
  const team = g.teams[g.me]
  const seed = team.coach.split('').reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0), g.seed + g.me)
  const regions = hotbeds
    .filter((s) => s !== schools[g.me].state)
    .sort((a, b) => rnd(seed, hotbeds.indexOf(a)) - rnd(seed, hotbeds.indexOf(b)))
  return ['HC', 'OC', 'DC'].map((role, i) => {
    const roll = (n: number, k: number) => Math.floor(rnd(seed, i, k) * n)
    const network = 55 + roll(45, 1),
      evaluation = 55 + roll(45, 2)
    return {
      role,
      name: i ? person(seed + i) : team.coach,
      region: i ? regions[i - 1] : schools[g.me].state,
      scheme: [
        schemes[team.scheme] + ' / ' + fronts[front(team)],
        schemes[team.scheme],
        fronts[front(team)],
      ][i],
      network,
      evaluation,
      bonus: Math.floor(network / 15),
      scout: Math.floor(evaluation / 15),
      style: {
        hair: (roll(3, 3) + i * 3) % 8,
        skin: roll(8, 4),
        dye: roll(4, 5),
        glasses: roll(2, 6) === 1,
        beard: roll(2, 7) === 1,
        headset: true,
      },
    }
  })
}
export function staffBrief(g: Game): Pair {
  const team = g.teams[g.me]
  const rooms = plan(g).sort((a, b) => b.need - a.need)
  const lines = (ja: boolean) =>
    ['OC', 'DC', 'HC']
      .map((role) => {
        const r = rooms.find((r) => lead(r.pos) === role && r.need)
        return r
          ? role +
              ' · ' +
              positions[r.pos] +
              ' · ' +
              r.need +
              (ja ? '人' : ' total') +
              ' (' +
              breakdown(team, r, ja) +
              ')'
          : ''
      })
      .filter(Boolean)
      .join(' / ')
  const by = team.coach + ' · ' + coachStaff(g)[0].scheme + ' — '
  return [by + lines(false), by + lines(true)]
}
export function pipeline(g: Game, state: string, staff = coachStaff(g)) {
  const personal = g.pipeline[state] || 0,
    home = state === g.home ? 6 : 0
  const [hc, oc, dc] = staff.map((c) => (c.region === state ? c.bonus : 0))
  const scout = g.staff.includes(state) ? 4 : 0
  return { personal, home, hc, oc, dc, scout, total: personal + home + hc + oc + dc + scout }
}
export const turn = (g: { year: number; week: number; day?: number }) =>
  g.year * 1000 + g.week * 12 + (g.day ?? 0)
export function cultivate(g: Game, state: string) {
  if (
    g.fired ||
    g.hours < 2 ||
    g.outreachTurn === turn(g) ||
    (g.pipeline[state] || 0) >= 15 ||
    !states.includes(state) ||
    rules.contact(g.week) === 'Dead'
  )
    return false
  g.hours -= 2
  g.outreachTurn = turn(g)
  g.pipeline[state] = (g.pipeline[state] || 0) + 1
  let reached = 0
  for (const p of g.pool)
    if (p.state === state && p.chosen < 0 && p.interest < 100) {
      p.interest++
      reached++
    }
  ;(g.officeNotes ??= []).push([
    state + ' pipeline +1 · Interest rose for ' + reached + ' prospects',
    state + '州の人脈 +1 · ' + reached + '人の関心が上昇',
  ])
  return true
}

export type Backer = { relationship: number; last?: number }
export function backers(g: Game) {
  const team = g.teams[g.me]
  const signed = g.pool.filter((p) => p.chosen === g.me)
  const focus = g.pool.find((p) => p.id === g.demand)
  const local = signed.filter((p) => p.state === schools[g.me].state).length
  const system = plan(g).reduce((sum, r) => {
    const left = Math.max(0, r.target - r.current + r.seniors)
    const preferred = clamp(Math.round(r.target * 0.6) - r.preferredReturning, 0, left)
    return sum + Math.min(preferred, r.matched) + Math.min(left - preferred, r.commits - r.matched)
  }, 0)
  const goals = [focus?.chosen === g.me, local >= 2, system >= 4]
  const names = ['Alumni Circle', 'Home State Fund', 'Gridiron Partners']
  if (team.patron) {
    names.push(team.patron.name)
    goals.push(signed.some((p) => p.stars >= 4))
  }
  return names.map((name, i) => {
    const contact = g.backers?.[g.me]?.[i] ?? { relationship: 50 }
    const pct = [10, 5, 5, 5][i]
    const done = goals[i]
    const progress = [Number(done), local, system, Number(done)][i]
    const rate = (done ? pct : 0) + (contact.relationship - 50) / 25
    return {
      ...contact,
      name,
      id: i,
      done,
      pct,
      progress,
      goal: [1, 2, 4, 1][i],
      amount: Math.round((team.nil * rate) / 100) + (i === 3 ? team.patron!.pledge : 0),
      met: contact.last === turn(g),
    }
  })
}
export function meetBacker(g: Game, id: number) {
  const b = backers(g)[id]
  if (!b || b.met || g.fired || g.hours < 3 || b.relationship >= 100) return false
  g.hours -= 3
  g.backers ??= {}
  g.backers[g.me] ??= []
  const relationship = clamp(b.relationship + 5)
  g.backers[g.me][id] = { relationship, last: turn(g) }
  const delta = ' +' + (relationship - b.relationship) + ' · ' + relationship + '/100'
  ;(g.officeNotes ??= []).push([b.name + ' relationship' + delta, b.name + ' 関係' + delta])
  return true
}
export function settleBackers(g: Game) {
  const group = backers(g)
  g.boost = group.reduce((n, b) => n + b.amount, 0)
  g.backers ??= {}
  g.backers[g.me] = group.map((b) => ({ relationship: clamp(b.relationship + (b.done ? 10 : -10)) }))
}

// Select real national stories independently of board ordering or available artwork.
export function headlines(g: Game) {
  const top = g.pool
    .filter((p) => !p.portal && p.rank > 0 && p.rank <= 100)
    .sort((a, b) => a.rank - b.rank)
  const open = top.filter((p) => p.chosen < 0 && p.due > g.week)
  const upcoming = open.filter((p) => p.due <= g.week + 2).sort((a, b) => a.due - b.due)
  const recent = top.filter((p) => p.chosen >= 0 && p.due === g.week)
  const leaders = open.length ? open : top
  const rotate = leaders.slice(0, 10)
  const featured = rotate[(g.week - 1) % rotate.length]
  return [...new Set([...upcoming, ...recent, featured, ...leaders, ...top])].slice(0, 3)
}
