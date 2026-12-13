import { hasOffer, eligibleYears, minRenewal, payment, renewalCost } from './contracts'
import { outreach, situations } from './stories'
import { schools as S, positions as P, states, need, rules } from './schools'
import { rnd, person, clamp, pick, first, last } from './random'
export { rnd, person, clamp } from './random'
import { date } from './dates'
import {
  coachStaff,
  pipeline,
  targets,
  fitsRequest,
  lead,
  turn,
  settleBackers,
  staffBrief,
  type Backer,
} from './strategy'
export type Pair = [string, string]
export interface Player {
  id: number
  name: string
  face: number
  alternateStyle?: boolean
  state: string
  pos: number
  rank: number
  stars: number
  talent: number
  growth: number
  school: number
  year: number
  nil: number
  games: number
  starts: number
  stats: number
  injury: number
  motive: number
  family: number
  ask: number
  due: number
  postponedAt?: number
  rivals: number[]
  interest: number
  trend: number
  scout: number
  scholarship?: boolean
  renewal?: number
  signedTerm?: number
  reopenedFrom?: number
  challenge?: boolean
  reservedCost?: number
  offer: number
  chosen: number
  calls: number
  met: number
  visit: number
  pledge: number
  promised?: number
  log?: Pair[]
  note?: string
  portal?: boolean
  retained?: boolean
  old?: number
  agent?: boolean
  term?: number
  bonus?: number
  deal?: number
  yearSigned?: number
  pro?: number
  proTeam?: string
  draft?: number
  dad?: string
  red?: boolean
  camp?: boolean
}
export interface Team {
  patron?: { name: string; pledge: number; since: number }
  patronPaid?: number
  rating: number
  nil: number
  used: number
  players: Player[]
  coach: string
  scheme: number
  wins: number
  loss: number
  points: number
  count: number
  cost: number
  power: number
}
export type Story = {
  day?: number
  topic?: keyof typeof situations
  reply?: number
  type: string
  title: Pair
  body: Pair
  year: number
  week: number
  pid?: number
  scene?: number
  read?: boolean
  win?: number
  finalists?: number[]
  twist?:
    | { kind: 'switch' | 'hesitate'; first: number }
    | { kind: 'interrupted'; first: number; concern: number }
  rescheduled?: boolean
  actor?: Pick<Player, 'id' | 'name' | 'face' | 'state' | 'pos' | 'stars'>
  program?: number
}
export type Match = {
  a: number
  b: number
  home: number
  away: number
  week: number
  key?: number
  stage: string
  drives?: Drive[]
}
export type CoachStyle = {
  hair: number
  skin: number
  dye: number
  glasses: boolean
  beard: boolean
  headset: boolean
}

export interface Game {
  avatar?: CoachStyle
  version: number
  seed: number
  year: number
  week: number
  day: number
  me: number
  name: string
  home: string
  alma: number
  bg: number
  level: number
  rep: number
  trust: number
  xp: number
  teams: Team[]
  pool: Player[]
  board: number[]
  mail: Story[]
  news: Story[]
  films: number[]
  analyzed?: number[]
  archive: Player[]
  history: Story[]
  games: Match[]
  queue: Story[]
  hours: number
  expenses: number
  outreachTurn?: number
  backers?: Record<number, Backer[]>
  pipeline: Record<string, number>
  jobs: number[]
  staff: string[]
  boost: number
  demand: number
  draft: Player[]
  playoffs: number[]
  auto: boolean
  fired?: boolean
  focus?: number
  starred: number[]
}
export const you = (g: Game) => g.teams[g.me]
export const hours = (g: Game) => 24 + g.level * 6 + g.staff.length * 2
export const money = (n: number) =>
  (n < 0 ? '−' : '') +
  '$' +
  (Math.abs(n) >= 1000 ? (Math.abs(n) / 1000).toFixed(2) + 'M' : Math.abs(n) + 'K')
export const time = turn
export const locate = (g: Game, id: number) =>
  g.pool.find((p) => p.id === id) ||
  g.archive.find((p) => p.id === id) ||
  g.teams.flatMap((t) => t.players).find((p) => p.id === id) ||
  g.draft.find((p) => p.id === id)
export const margin = (g: Game) => you(g).nil - you(g).used - you(g).cost
export const spots = (g: Game) =>
  rules.limit - you(g).players.filter((p) => p.year < 4).length - you(g).count
const group = (s: string) =>
  [
    'WA OR CA AK HI NV ID UT AZ MT WY CO NM',
    'ND SD IA MI MN IL WI OH IN KS NE MO',
    'TX OK AR LA MS AL TN FL GA KY SC NC',
    'PA NY MD NJ VA WV DE MA CT RI NH VT ME DC',
  ].findIndex((v) => v.split(' ').includes(s))
export const nearby = (a: string, b: string) => (a === b ? 2 : group(a) === group(b) ? 1 : 0)
export function fit(t: Team, pos: number, player?: Player) {
  const gap = targets(t)[pos] - t.players.filter((p) => p.pos === pos && p.year < 4).length
  return clamp(
    58 +
      (player && fitsRequest(t, player) ? 12 : 0) +
      gap * 5 +
      ([
        [0, 2, 4],
        [0, 1, 2, 8],
        [3, 5, 9, 10],
        [1, 4, 6, 7],
      ][t.scheme].includes(pos)
        ? 12
        : 0),
  )
}
const bucket = need.flatMap((n, i) => Array<number>(n).fill(i))
const salary = (r: number, i: number) =>
  Math.round(
    i < 68
      ? 8500 + Math.pow(Math.max(0, (r - 66) / 32), 1.65) * 41500
      : 1000 + Math.pow(Math.max(0, (r - 40) / 36), 1.8) * 9000,
  )
// Shuffle a copy so creating one career never changes another career's inputs.
function shuffled<T>(items: T[], ...seed: number[]) {
  const result = items.slice()
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rnd(...seed, i) * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function base(
  seed: number,
  id: number,
  pos: number,
  school: number,
  year: number,
  talent: number,
): Player {
  const trait = (n: number) => rnd(seed, id, 100 + n)
  return {
    id,
    name: pick(first, trait(1)) + ' ' + pick(last, trait(2)),
    face: Math.floor(trait(7) * 32),
    alternateStyle: trait(8) < 0.5,
    state: pick(states, trait(3)),
    pos,
    rank: 0,
    stars: 0,
    talent,
    growth: Math.floor(trait(4) * 10) - 1,
    school,
    year,
    nil: 0,
    games: 0,
    starts: 0,
    stats: 0,
    injury: 0,
    motive: Math.floor(trait(5) * 6),
    family: Math.floor(trait(6) * 6),
    ask: 0,
    due: 0,
    rivals: [],
    interest: 0,
    trend: 0,
    scout: 0,
    offer: -1,
    chosen: -1,
    calls: 0,
    met: 0,
    visit: 0,
    pledge: 0,
  }
}
function kickoffLeads(g: Game) {
  // Pick real recruits from the class, with a range of positions and plausible targets.
  const team = you(g)
  const needs = P.map((_, pos) => fit(team, pos))
  const level = clamp(Math.round(team.rating / 20), 2, 5)
  const leaders = new Map<number, { player: Player; score: number }>()
  for (const player of g.pool) {
    const { pos, stars, interest, id } = player
    // Gumbel sampling gives long shots a chance without always picking the most interested players.
    const weight = interest + needs[pos] * 0.45 + stars * 15 - Math.max(0, stars - level) * 24
    const score = weight - 10 * Math.log(-Math.log(rnd(g.seed, id, 51)))
    if (score > (leaders.get(pos)?.score ?? -Infinity)) leaders.set(pos, { player, score })
  }
  const targets = [...leaders.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((x) => x.player)
  // Keep the kickoff mail and the film story tied to their original players even if the board is edited.
  const selected = new Set(targets)
  g.pool = [...targets, ...g.pool.filter((p) => !selected.has(p))]
  g.board = []
  g.analyzed = []
  for (const p of targets.slice(0, 6)) p.scout = 30 + Math.floor(rnd(g.seed, p.id, 52) * 49)
  g.demand = targets[2].id
  const submissions = g.pool.filter((p) => !selected.has(p) && !p.dad && p.stars <= 3)
  const films = shuffled(submissions, g.seed, g.year, 53).slice(0, 3)
  g.films = [targets[6], ...films].map((p) => p.id)
}

function generate(g: Game) {
  const local = S[g.me].state
  const staff = coachStaff(g)
  const pipelines = S.map((s, i) => ({ i, s })).filter((x) => x.i !== g.me)
  const top = pipelines.filter((x) => x.i < 68)
  // National rank is a permutation, independent of the player's permanent ID.
  const ranks = shuffled(
    Array.from({ length: 5000 }, (_, i) => i + 1),
    g.seed,
    g.year,
    31,
  )
  const alumni = g.archive.filter((p) => p.yearSigned === g.year - 21 && p.draft)
  g.pool = ranks.map((rank, i) => {
    const id = g.year * 10000 + i + 1
    const r = (n: number) => rnd(g.seed, id, n)
    const pos = pick(bucket, r(1))
    const stars =
      rank <= 32 ? 5 : rank <= 380 ? 4 : rank <= 1750 ? 3 : rank <= 3400 ? 2 : rank <= 4600 ? 1 : 0
    const talent = clamp(
      Math.round(44 + stars * 7 + (r(2) - 0.5) * 21 + (r(4) < 0.055 ? 18 : 0)),
      36,
      94,
    )
    const p = base(g.seed, id, pos, -1, 0, talent)
    p.stars = stars
    p.rank = rank
    p.state =
      r(8) < 0.66
        ? pick('CA TX FL TX GA OH CA LA TX FL PA AL NC MI NJ AZ SC WA VA TN'.split(' '), r(9))
        : pick(states, r(9))
    // Weeks 8–43, excluding the four-week dead period.
    p.due = 8 + Math.floor(r(12) * 32)
    if (p.due >= 22) p.due += 4
    const dad = alumni[i]
    if (dad) {
      p.name = p.name.split(' ')[0] + ' ' + dad.name.split(' ')[1]
      p.dad = dad.name
      p.state = dad.state
      p.face = dad.face
    }
    p.ask = Math.round(
      [0, 7, 25, 70, 265, 780][p.stars] *
        (0.6 + r(11)) *
        [2, 1, 1.1, 0.75, 1.4, 0.8, 1.35, 1, 0.7, 0.85, 0.75, 0.25, 0.25][pos],
    )
    p.interest = clamp(
      Math.round(
        29 +
          (you(g).rating - 65) * 0.61 -
          p.stars * 4 +
          nearby(local, p.state) * 12 +
          r(14) * 24 +
          pipeline(g, p.state, staff).total +
          (p.dad ? 20 : 0) +
          g.trust / 12 +
          (g.alma === g.me ? 2 : 0),
      ),
      6,
      85,
    )
    p.trend = r(15) < 1 / 3 ? -1 : 1
    for (let k = 0; k < 7; k++) {
      const a = pick(k < 4 && p.stars >= 4 ? top : pipelines, r(22 + k)).i
      if (!p.rivals.includes(a)) p.rivals.push(a)
    }
    return p
  })
  kickoffLeads(g)
}
export function report(
  g: Game,
  type: string,
  title: Pair,
  body: Pair,
  p?: Player,
  scene?: number,
  global = false,
) {
  const e: Story = { day: g.day, type, title, body, pid: p?.id, year: g.year, week: g.week, scene }
  const list = global ? g.news : g.mail
  list.unshift(e)
  list.length = Math.min(list.length, 120)
  if (scene !== undefined) {
    e.program = g.me
    if (p) {
      const { id, name, face, state, pos, stars } = p
      e.actor = { id, name, face, state, pos, stars }
    }
    g.history.unshift(e)
    g.queue.push(e)
  }
  return e
}
export function memo(g: Game, p: Player, a: string, b: string) {
  ;(p.log ??= []).unshift([date(g, false) + ' · ' + a, date(g, true) + ' · ' + b])
}
function kickoff(g: Game) {
  generate(g)
  g.hours = hours(g)
  g.expenses = Math.round(30 + you(g).rating * 0.9)
  g.games = []
  g.playoffs = []
  g.jobs = []
  // Circle schedule, one opponent per team each round
  const order = S.map((_, i) => i).sort((a, b) => rnd(g.seed, g.year, a) - rnd(g.seed, g.year, b))
  for (let w = 27; w < 39; w++) {
    for (let j = 0; j < order.length / 2; j++) {
      const a = order[j],
        b = order[order.length - j - 1]
      g.games.push({ week: w, a: w % 2 ? a : b, b: w % 2 ? b : a, home: -1, away: -1, stage: 'Regular' })
    }
    order.splice(1, 0, order.pop()!)
  }
  report(g, 'coach', [you(g).coach + ' · Staff requests', you(g).coach + ' · 補強指示'], staffBrief(g))
  const p = g.pool[0],
    priority = g.pool[2],
    film = g.pool[6]
  for (const p of g.pool.filter((p) => p.dad)) {
    if (!g.films.includes(p.id)) g.films.push(p.id)
    report(
      g,
      'player',
      [p.dad + '’s son is in this class', p.dad + ' の息子が候補に'],
      [
        'My dad told me about you. Will you watch my tape?',
        '父から話を聞きました。僕の映像を見てくれますか？',
      ],
      p,
    )
  }
  report(
    g,
    'film',
    ['New film submissions', '新しい映像が届きました'],
    [
      'Four prospects sent tape. Take a look at ' +
        P[film.pos] +
        ' ' +
        film.name +
        ' from ' +
        film.state +
        '.',
      '候補4人から映像が到着。' + film.state + '州の' + P[film.pos] + '、' + film.name + 'に注目。',
    ],
    film,
  )
  report(
    g,
    'coach',
    ['Alumni Circle · Priority signing', '同窓会 · 獲得希望'],
    [
      'Our booster is backing ' +
        P[priority.pos] +
        ' ' +
        priority.name +
        '. Sign him for a budget boost next year.',
      '寄付者が推す' + P[priority.pos] + 'の' + priority.name + 'を獲得すれば来年の予算が増える。',
    ],
    priority,
  )
  report(
    g,
    'player',
    [p.name + ' checks in', p.name + ' からの連絡'],
    [
      'Coach, where would I fit on your team? Can we talk this week?',
      'コーチ、自分はどんな役割を任されますか？今週話せますか？',
    ],
    p,
  )
  report(
    g,
    'national',
    ['The new class is here', '新世代の高校生が登場'],
    ['5,000 high school prospects are on the radar.', '全米5,000名の選手が公開された。'],
    p,
    undefined,
    true,
  )
}
export function create(
  me = 0,
  name = 'Alex Morgan',
  seed = crypto.getRandomValues(new Uint32Array(1))[0],
  bg = 2,
  home = S[me].state,
  alma = me,
): Game {
  const teams = S.map(({ rating }, i): Team => {
    const nil = salary(rating, i)
    const positions = shuffled(bucket, seed, i, 32)
    const players = positions.map((pos, j) => {
      const id = 1000000 + i * 1000 + j
      const p = base(
        seed,
        id,
        pos,
        i,
        1 + Math.floor(rnd(seed, id, 33) * 4),
        Math.round(25 + rating * 0.5 + 16 * rnd(id, seed) - 5),
      )
      p.nil = Math.floor(nil * (0.003 + 0.008 * rnd(seed, id, 7)))
      p.ask = p.nil
      p.scholarship = true
      p.deal = rules.year + eligibleYears(p)
      return p
    })
    return {
      rating,
      nil,
      used: players.filter((p) => p.year < 4).reduce((a, p) => a + p.nil, 0),
      players,
      coach: person(i + seed),
      scheme: i % 4,
      wins: 0,
      loss: 0,
      points: 0,
      count: 0,
      cost: 0,
      power: rating,
    }
  })
  const g: Game = {
    version: 1,
    seed,
    year: 2026,
    week: 1,
    day: 0,
    me,
    name,
    bg,
    home,
    alma,
    level: 0,
    rep: 40,
    trust: 75,
    xp: 0,
    teams,
    pool: [],
    board: [],
    mail: [],
    news: [],
    films: [],
    archive: [],
    history: [],
    games: [],
    queue: [],
    hours: 24,
    expenses: 100,
    pipeline: {},
    jobs: [],
    staff: [],
    boost: 0,
    demand: 0,
    draft: [],
    playoffs: [],
    auto: false,
    starred: [],
  }
  kickoff(g)
  return g
}
export const actions = {
  scout: [2, 1, 'Scout', 'スカウト'],
  film: [1, 0, 'Analyze reel', 'リール分析'],
  call: [1, 0, 'Call player', '電話'],
  message: [0.5, 0, 'Message', 'メッセージ'],
  coach: [1, 0, 'Ask coach', '高校コーチ'],
  family: [3, 2, 'Home visit', '家庭訪問'],
  visit: [3, 4, 'Official visit', '公式訪問'],
  camp: [1, 1, 'Invite to camp', 'キャンプ招待'],
  offer: [1, 0, 'Offer scholarship', '奨学金を提示'],
  nil: [1, 0, 'Propose NIL', 'NILを提示'],
  retain: [2, 0, 'Retain', '引き留め'],
} as const
export type Act = keyof typeof actions
export const rate = (p: Player) => (p.offer < 0 ? 0 : p.offer + (p.bonus || 0))
export function locked(
  g: Game,
  p: Player,
  a: Act,
  value = 0,
  term = a === 'retain' ? minRenewal(g, p) : 1,
): Pair | null {
  if (g.fired) return ['Choose a job first', '就職先を選んでください']
  if (
    (a === 'nil' || a === 'retain') &&
    (!Number.isInteger(term) || term < 1 || term > eligibleYears(p))
  )
    return ['Check remaining eligibility', '残りの出場資格を確認してください']
  if (a === 'retain') {
    if (term < minRenewal(g, p)) return ['Cannot shorten a signed deal', '既存契約は短縮できません']
    if (value < 0 || !Number.isSafeInteger(value)) return ['Invalid amount', '無効な金額']
    if (g.week < 45 || g.week > 48 || p.retained || p.year === 4 || p.school !== g.me)
      return [
        'Returning players only · ' + date(g, false, 45, true) + ' – ' + date(g, false, 48, true),
        '在学生のみ · ' + date(g, true, 45, true) + ' – ' + date(g, true, 48, true),
      ]
    if (margin(g) < renewalCost(g, p, value)) return ['Over budget', '予算超過']
  } else {
    if (
      !g.pool.includes(p) ||
      p.school >= 0 ||
      (p.portal && p.chosen >= 0) ||
      (!p.portal && g.week >= 44) ||
      (p.portal && !g.day)
    )
      return ['Recruitment closed', '募集終了']
    if (p.chosen < 0 && p.due <= (p.portal ? g.day : g.week)) return ['Deadline passed', '期限終了']
    if (a === 'film' && p.scout === 100) return ['Fully evaluated', '評価完了']
    if (a === 'offer' && (p.chosen === g.me || hasOffer(p)))
      return ['Scholarship already offered', '奨学金は提示済み']
    if (a === 'offer' && value !== 0) return ['Use a separate NIL proposal', 'NILは別途提示してください']
    if (a === 'nil' && !hasOffer(p)) return ['Offer a scholarship first', '先に奨学金を提示してください']
    if ((a === 'nil' || a === 'offer') && p.chosen !== g.me && spots(g) <= 0)
      return ['No roster space', '空き枠なし']
    if (a === 'nil') {
      if (!Number.isSafeInteger(value) || value <= 0)
        return ['Enter a positive annual amount', '年額を1以上にしてください']
      if (value > margin(g) + (p.chosen === g.me ? rate(p) : 0))
        return ['Check your annual NIL budget', '年間予算を確認してください']
      if (p.chosen === g.me && (value < p.nil || term < (p.term || 1)))
        return ['Honor the agreed terms', '内定条件を維持してください']
    }
    const period = rules.contact(g.week)
    if (
      (period === 'Dead' && !['scout', 'film'].includes(a)) ||
      (a === 'family' && period !== 'Contact')
    )
      return ['Outside contact window', '接触期間外']
    if (a === 'camp' && (p.camp || g.week >= 20))
      return [
        'Camp closes ' + date(g, false, 20, true),
        '招待済みまたはキャンプ終了 · ' + date(g, true, 20, true),
      ]
    if (a === 'visit' && (p.visit || g.week < 17 || g.week > 41))
      return [
        'One visit · ' + date(g, false, 17, true) + ' – ' + date(g, false, 41, true),
        '公式訪問は1回 · ' + date(g, true, 17, true) + ' – ' + date(g, true, 41, true),
      ]
    if (a === 'family' && p.met) return ['Already visited', '訪問済み']
  }
  const [h, c] = actions[a]
  if (g.hours < h || g.expenses < c) return ['Not enough hours or travel funds', '時間または経費不足']
  return null
}
export function act(
  g: Game,
  p: Player,
  a: Act,
  value = 0,
  pledge = 0,
  term = a === 'retain' ? minRenewal(g, p) : 1,
): Pair {
  const err = locked(g, p, a, value, term)
  if (err) return err
  const [h, c, en, ja] = actions[a]
  g.hours -= h
  g.expenses -= c
  g.xp += g.bg === 4 ? 2 : 1
  if (a === 'retain') {
    const min = raiseNeeded(g, p)
    if (value < min) {
      memo(g, p, 'Counteroffer +' + money(min), '希望昇給額 +' + money(min))
      return ['Counteroffer: +' + money(min), '希望昇給額 +' + money(min)]
    }
    p.retained = true
    you(g).used += renewalCost(g, p, value)
    p.renewal = p.nil + value
    p.deal = g.year + term
    memo(g, p, en + ' +' + money(value), ja + ' +' + money(value))
    return ['Renewal agreed', '契約更新に合意']
  }
  if (a !== 'film' && !g.board.includes(p.id)) g.board.push(p.id)
  if (p.chosen >= 0 && p.chosen !== g.me && !['film', 'scout'].includes(a)) p.challenge = true
  let change = 0
  if (a === 'film' || a === 'scout') {
    const coach = coachStaff(g).find((c) => c.role === lead(p.pos))!
    p.scout = clamp(
      p.scout +
        coach.scout +
        (a === 'film' ? 18 : 32) +
        (g.bg === 2 ? 6 : 0) +
        (g.staff.includes(p.state) ? 10 : 0),
    )
    if (a === 'film' || p.scout === 100) g.films = g.films.filter((id) => id !== p.id)
    if (a === 'film') {
      g.analyzed = [p.id, ...(g.analyzed ?? []).filter((id) => id !== p.id)]
      const result: Pair = [
        p.name + ' · ' + range(p) + ' OVR · ' + p.scout + '% confidence',
        p.name + ' · OVR ' + range(p) + ' · 確度 ' + p.scout + '%',
      ]
      memo(g, p, ...result)
      return result
    }
  }
  if (a === 'camp') p.camp = true
  if (a === 'coach') {
    p.scout = clamp(p.scout + 12)
    change = g.bg === 1 ? 5 : 2
    g.pipeline[p.state] = clamp((g.pipeline[p.state] || 0) + 1, -12, 15)
  }
  if (['call', 'message', 'visit', 'family'].includes(a)) {
    const match = value === (a === 'family' ? p.family : p.motive)
    change =
      (a === 'message' ? 3 : a === 'call' ? 7 : 12) +
      (match ? 7 : 0) +
      (g.bg === 0 ? 2 : 0) -
      Math.max(0, p.calls - 1) * 9
    p.calls++
    if (a === 'family') p.met = value + 1
    if (a === 'visit') p.visit = value + 1
  }
  if (a === 'offer') {
    change = (p.offer < 0 ? 8 : 0) + (pledge && !p.pledge ? 9 : 0) + (g.bg === 3 ? 4 : 0)
    p.offer = 0
    p.term = 1
    p.bonus = 0
    p.pledge = pledge
  }
  if (a === 'nil') {
    if (p.chosen === g.me) {
      you(g).cost += value - (p.reservedCost ?? rate(p))
      p.signedTerm = term
      p.reservedCost = value
      p.nil = value
    }
    p.offer = value
    p.term = term
    p.bonus = 0
  }
  if (a === 'visit' && p.met && value === p.family) change += 4
  p.interest = clamp(p.interest + change)
  p.trend = change
  const detail = a === 'nil' ? ' ' + money(value) + ' × ' + term + ' = ' + money(value * term) : ''
  const delta = change ? ' · ' + (change > 0 ? '+' : '') + change : ''
  memo(g, p, en + detail + delta, ja + detail + delta)
  return change < 0
    ? ['Too much contact. Give me some space.', '少し考える時間をください。']
    : a === 'family' || a === 'call' || a === 'visit'
      ? change >= 14
        ? ['That’s exactly what we hoped to hear.', 'それがまさに聞きたかった話です。']
        : ['Thanks. We still have questions.', 'ありがとう。まだ気になることがあります。']
      : [en + detail + delta, ja + detail + delta]
}
export const aiOffer = (g: Game, p: Player, i: number) =>
  Math.min(Math.round(p.ask * (0.62 + rnd(g.seed, i, p.id) * 0.65)), Math.round(g.teams[i].nil * 0.09))
export function bids(g: Game, p: Player) {
  const all = [g.me, ...p.rivals]
  return all
    .map((i) => {
      const t = g.teams[i],
        mine = i === g.me,
        amount = mine ? p.offer : aiOffer(g, p, i)
      const distance = nearby(S[i].state, p.state)
      const shortage = fit(t, p.pos, p)
      const pull = mine
        ? p.interest
        : clamp(
            Math.round(
              t.rating * 0.46 +
                distance * 8 +
                14 * rnd(i, p.id, g.seed) +
                Math.min(g.week, 40) * 0.32 -
                (p.stars > 3 && t.rating < 70 ? 15 : 0),
            ),
          )
      const values = [
        shortage,
        45 + 50 * rnd(i, 70),
        t.power,
        40 + distance * 30,
        clamp(((amount + 1) * 75) / (p.ask + 1)),
        clamp(t.rating * 0.8 + t.wins * 2),
      ]
      const score =
        pull * 0.62 +
        values[p.motive] * 0.18 +
        values[p.family] * 0.1 +
        values[4] * 0.13 +
        shortage * 0.07 +
        (mine && p.pledge && p.motive === 0 ? 6 : 0) +
        (mine && amount > 0 && p.term ? p.term - 1 : 0)
      const available =
        amount >= 0 &&
        amount + (mine ? p.bonus || 0 : 0) <= t.nil - t.used - t.cost &&
        t.count + t.players.filter((q) => q.year < 4).length < rules.limit
      return { i, score, amount, pull, available, familyFit: values[p.family] }
    })
    .sort((a, b) => b.score - a.score)
}
// Press projections deliberately omit private motives and offer amounts.
export function forecast(g: Game, p: Player) {
  const table = [g.me, ...p.rivals]
    .map((i) => {
      const strength =
        (i === g.me ? p.interest : g.teams[i].rating * 0.65 + nearby(p.state, S[i].state) * 8) +
        rnd(p.id, i, g.year, Math.floor(g.week / 3)) * 25
      return { i, strength }
    })
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 3)
  const total = table.reduce((n, a) => n + Math.exp(a.strength / 20), 0)
  const shares = table.map((a) => ({
    i: a.i,
    pct: Math.floor((100 * Math.exp(a.strength / 20)) / total),
  }))
  shares[0].pct += 100 - shares.reduce((a, s) => a + s.pct, 0)
  return shares
}
export const ability = (p: Player, i: number) =>
  clamp(p.talent + (i < 0 ? 0 : Math.round(rnd(p.id, 31, i) * 24 - 10)))
export function range(p: Player, i = -1) {
  const v = ability(p, i)
  if ((p.portal || p.scout === 100) && i < 0) return String(v)
  const spread = Math.ceil((100 - p.scout) * 0.18) + 2
  const anchor = Math.round(v + (rnd(p.id, i, 14) - 0.5) * spread)
  return p.scout || p.year ? clamp(anchor - spread) + '–' + clamp(anchor + spread) : '—'
}
export const momentNames = [
  ['Hat ceremony', '帽子を選ぶ瞬間'],
  ['A second look', '迷いの先に'],
  ['A family divided', '家族の葛藤'],
  ['Legacy', '親子の夢'],
  ['Hometown hero', '地元の英雄'],
  ['Upset alert', '下馬評を覆す'],
  ['A private call', '一本の電話'],
  ['Friends reunited', '親友との再会'],
  ['For my family', '家族のために'],
  ['Last-minute flip', '最後の逆転'],
  ['Scholarship secured', '奨学金を獲得'],
  ['Commitment withdrawn', '内定撤回'],
]
function book(g: Game, p: Player, school: number, amount: number) {
  const t = g.teams[school]
  p.chosen = school
  p.nil = amount
  p.signedTerm =
    school === g.me ? p.term || 1 : 1 + Math.floor(rnd(p.id, g.year, 880) * eligibleYears(p))
  p.reservedCost = school === g.me ? rate(p) : amount
  t.count++
  t.cost += p.reservedCost
  t.points += p.stars ** 2 + 1
  p.challenge = false
}

function release(g: Game, p: Player) {
  const team = g.teams[p.chosen]
  team.count--
  team.cost -= p.reservedCost ?? (p.chosen === g.me ? rate(p) : p.nil)
  team.points -= p.stars ** 2 + 1
  p.chosen = -1
  p.nil = 0
  delete p.signedTerm
  delete p.reservedCost
}

function reconsider(g: Game, p: Player, watched: boolean) {
  if (p.portal || p.reopenedFrom !== undefined || g.week > 41 || rules.contact(g.week) === 'Dead') return
  const mine = p.chosen === g.me
  const chance = mine ? (p.interest < 68 ? 0.04 : p.interest < 85 ? 0.005 : 0) : 0.0025
  if (rnd(g.seed, g.year, p.id, g.week, 827) >= chance) return
  const from = p.chosen
  p.reopenedFrom = from
  release(g, p)
  p.due = g.week + 2
  if (rules.contact(p.due) === 'Dead') p.due = 27
  const title: Pair = [
    p.name + ' decommits from ' + S[from].name,
    p.name + ' が ' + S[from].name + ' への内定を撤回',
  ]
  const body: Pair = [
    'Open again · Decision ' + date(g, false, p.due),
    '再募集 · 発表 ' + date(g, true, p.due),
  ]
  memo(g, p, ...title)
  if (mine || watched) report(g, 'decision', title, body, p, mine ? 11 : undefined)
  if (mine || p.stars >= 4) report(g, 'national', title, body, p, undefined, true)
}

// Recheck competing offers against live budgets before locking the class.
// Verbal commitments carry a loyalty advantage. Only interested challengers
// get a second look. A failed challenge never releases the original seat.
function signingDay(g: Game, board: Set<number>) {
  for (const p of g.pool) {
    const from = p.chosen
    if (from < 0 || p.portal) continue
    const ours = from === g.me
    const push = !ours && p.challenge && hasOffer(p)
    const chance = ours ? (p.interest >= 85 ? 0.02 : p.interest >= 68 ? 0.12 : 0.48) : 0.055
    const contested = rnd(g.seed, g.year, p.id, 901) < chance
    if (!push && !contested) continue
    const offers = bids(g, p)
    const incumbent = offers.find((b) => b.i === from)
    if (!incumbent) continue
    const score = (b: typeof incumbent) => b.score + 12 * rnd(g.seed, g.year, p.id, b.i, 902)
    const best = offers
      .filter((b) => b.i !== from && b.available && (b.i === g.me ? push : contested))
      .sort((a, b) => score(b) - score(a))[0]
    if (!best || score(best) <= score(incumbent) + 4) {
      if (push)
        report(
          g,
          'decision',
          [p.name + ' stays with ' + S[from].name, p.name + ' は ' + S[from].name + ' に残留'],
          ['Signed with the original school.', '当初の内定先と契約。'],
          p,
        )
      continue
    }
    release(g, p)
    book(g, p, best.i, best.amount)
    const title = p.name + ' · ' + S[from].name + ' → ' + S[best.i].name
    const body: Pair = ['Signing Day flip · ' + P[p.pos], 'サイン日に進学先変更 · ' + P[p.pos]]
    memo(g, p, title, title)
    if (ours || best.i === g.me || board.has(p.id)) {
      const e = report(g, 'decision', [title, title], body, p, ours || best.i === g.me ? 9 : undefined)
      e.win = best.i
      e.finalists = [from, best.i]
    }
    report(g, 'national', [title, title], body, p, undefined, true)
  }
}
function commit(g: Game, p: Player) {
  const list = bids(g, p).filter((b) => b.available)
  const best = list
    .map((b) => ({ ...b, decision: b.score + 12 * rnd(g.seed, p.id, b.i, time(g)) }))
    .sort((a, b) => b.decision - a.decision)[0]
  if (!best) {
    if (g.board.includes(p.id) || p.postponedAt)
      report(
        g,
        'decision',
        [p.name + ' · No agreement', p.name + ' · 交渉決裂'],
        [
          'No eligible offer remained at the deadline.',
          '期限内に成立可能なオファーがありませんでした。',
        ],
        p,
      )
    return
  }
  const mine = best.i === g.me,
    t = g.teams[best.i]
  const watched = g.board.includes(p.id)
  const rescheduled = p.postponedAt === g.week - 1 && !p.portal
  const show =
    mine || rescheduled || (watched && (g.starred.includes(p.id) || g.board.indexOf(p.id) < 4))
  const finalists: number[] = []
  if (watched || mine || rescheduled) {
    for (const bid of list.slice(0, 3)) finalists.push(bid.i)
    if (!finalists.includes(best.i)) finalists[2] = best.i
    // The table layout shouldn't give away the highest bid.
    finalists.sort((a, b) => rnd(p.id, a, g.seed) - rnd(p.id, b, g.seed))
  }
  const contested = show && finalists.length > 1 && finalists.includes(g.me)
  const disagreement =
    contested && list.some((b) => finalists.includes(b.i) && b.familyFit > best.familyFit + 12)
  const missed = p.met > 0 && p.met !== p.family + 1
  if (
    contested &&
    !p.portal &&
    !p.postponedAt &&
    g.week + 1 < rules.signing &&
    rules.contact(g.week) !== 'Dead' &&
    p.met !== p.family + 1 &&
    (disagreement || (mine && missed)) &&
    rnd(g.seed, p.id, g.year, 811) < (missed ? 0.52 : 0.3)
  ) {
    // Nothing is reserved. Next week's decision must use live offers and capacity.
    p.postponedAt = g.week
    p.due = g.week + 1
    const title: Pair = [p.name + ' · Decision postponed', p.name + ' · 発表延期']
    const event = report(
      g,
      'decision',
      title,
      [
        'Mom stopped the ceremony. Reply in your inbox before the new decision on ' +
          date(g, false, p.due) +
          '.',
        '母親の反対で会見は中止。' + date(g, true, p.due) + 'の再発表までに受信箱から返信しよう。',
      ],
      p,
      2,
    )
    event.finalists = finalists
    event.twist = { kind: 'interrupted', first: best.i, concern: p.family }
    memo(g, p, ...title)
    const follow = situations.reconsider
    report(
      g,
      'player',
      [p.name + ' · ' + follow.title[0], p.name + ' · ' + follow.title[1]],
      follow.message,
      p,
    ).topic = 'reconsider'
    return
  }
  book(g, p, best.i, best.amount)
  if (watched || mine || rescheduled) {
    const friend =
      mine && t.count > 1 && g.pool.find((q) => q !== p && q.chosen === best.i && q.state === p.state)
    const scene =
      p.reopenedFrom !== undefined && best.i !== p.reopenedFrom
        ? 9
        : best.amount === 0
          ? 10
          : p.dad
            ? 3
            : p.met && p.met !== p.family + 1
              ? 2
              : p.old !== undefined
                ? 9
                : best.i !== list[0].i
                  ? 5
                  : friend
                    ? 7
                    : p.state === S[best.i].state
                      ? 4
                      : [0, 1, 6, 8][p.id % 4]
    const title = p.name + ' → ' + S[best.i].name
    const e = report(
      g,
      'decision',
      [title, title],
      [
        mine
          ? 'Our offer won. Stay in touch through signing.'
          : 'They chose a different program. Revisit your board.',
        mine ? '口頭合意。サインまで連絡を保とう。' : '他校に決定。候補を見直そう。',
      ],
      p,
      show ? scene : undefined,
    )
    e.win = best.i
    e.finalists = finalists
    const suspense = rnd(g.seed, p.id, g.year, 812)
    if (rescheduled) {
      e.rescheduled = true
      e.scene = 8
    } else if (contested && scene !== 6 && suspense < 0.42) {
      const first = mine ? list.find((b) => b.i !== g.me)!.i : g.me
      e.twist = { kind: suspense < 0.24 ? 'switch' : 'hesitate', first }
    }
    memo(g, p, title, title)
  }
  if (p.stars === 5 || mine)
    report(
      g,
      'national',
      [p.name + ' picks ' + S[best.i].name, p.name + ' が ' + S[best.i].name + ' を選択'],
      [P[p.pos] + ' · ' + p.state + ' · #' + p.rank, P[p.pos] + ' · ' + p.state + ' · #' + p.rank],
      p,
      undefined,
      true,
    )
}
export function standings(g: Game, classes = false) {
  return S.map((_, i) => i).sort((i, j) => {
    const f = (t: Team) => (classes ? t.points : t.wins * 10 - t.loss * 3 + t.power / 6)
    return f(g.teams[j]) - f(g.teams[i])
  })
}
export const grade = (p: Player, t: Team) =>
  p.talent + p.year * 1.5 + (fitsRequest(t, p) ? 5 : 0) - p.injury * 100
const starters = [1, 1, 3, 1, 2, 3, 2, 2, 3, 2, 2, 1, 1]
export function depth(t: Team, pos: number) {
  return t.players.filter((p) => p.pos === pos).sort((a, b) => grade(b, t) - grade(a, t))
}
export const stat = (pos: number) => (pos <= 3 ? 'YDS' : pos <= 5 ? 'BLK' : pos <= 10 ? 'TKL' : 'KICKS')
export interface Drive {
  side: number
  q: number
  yards: number
  pts: number
}
function simulateDrives(g: Game, m: Match) {
  const plays: Drive[] = []
  m.home = 0
  m.away = 0
  const run = (i: number, side: number) => {
    const offense = g.teams[side],
      defense = g.teams[side === m.a ? m.b : m.a]
    const roll = rnd(g.seed, g.year, m.week, i, side)
    const edge = clamp((offense.power - defense.power) * 0.007 + (side === m.a ? 0.023 : 0), -0.19, 0.27)
    const pts = roll < 0.255 + edge ? 7 : roll < 0.408 + edge ? 3 : 0
    const yards = Math.floor(
      (pts === 7 ? 61 : pts ? 39 : 3) + rnd(g.year, i, side, 14) * (pts ? 32 : 37),
    )
    plays.push({ side, q: Math.floor(i / 6) + 1, yards, pts })
    if (side === m.a) m.home += pts
    else m.away += pts
  }
  for (let i = 0; i < 24; i++) run(i, i % 2 ? m.b : m.a)
  if (m.home === m.away) {
    const side = rnd(g.seed, m.a, g.year, m.b) < 0.5 ? m.a : m.b
    plays.push({ side, q: 5, yards: 20, pts: 3 })
    if (side === m.a) m.home += 3
    else m.away += 3
  }
  if ([m.a, m.b].includes(g.me) || m.stage === 'Playoff') m.drives = plays
}
function simMatch(g: Game, m: Match) {
  const a = g.teams[m.a],
    b = g.teams[m.b]
  simulateDrives(g, m)
  const win = m.home > m.away ? m.a : m.b
  g.teams[win].wins++
  g.teams[win === m.a ? m.b : m.a].loss++
  for (const t of [a, b]) {
    let impact = -1
    for (let j = 0; j < P.length; j++)
      depth(t, j).forEach((p, i) => {
        if (p.injury) {
          p.injury--
          return
        }
        const starter = i < starters[j],
          r = rnd(g.seed, p.id, g.year, g.week)
        if (!starter && (i >= starters[j] * 2 || r < 0.5)) return
        p.games++
        if (starter) p.starts++
        const val = Math.round(
          (starter ? 1 : 0.3) *
            (0.3 + r) *
            p.talent *
            [4, 1.4, 1, 0.6, 0.1, 0.1, 0.07, 0.06, 0.12, 0.07, 0.08, 0.05, 0.06][j],
        )
        p.stats += val
        if (r < 0.013) p.injury = 2
        if (g.starred.includes(p.id) && !p.yearSigned && p.starts === 1 && starter)
          report(
            g,
            'game',
            [p.name + ' earns a starting job', p.name + ' が先発に昇格'],
            [S[p.school].name, S[p.school].name],
            p,
          )
        if (t === you(g)) {
          if (p.yearSigned && p.games === 1)
            report(
              g,
              'game',
              [p.name + ' makes his debut', p.name + ' がデビュー'],
              [P[j] + ' · ' + val + ' ' + stat(j), P[j] + ' · ' + val + ' ' + stat(j)],
              p,
            )
          const x = r + (p.yearSigned ? 1 : 0)
          if (x > impact) {
            m.key = p.id
            impact = x
          }
        }
      })
  }
  if ([m.a, m.b].includes(g.me)) {
    const title = S[m.a].name + ' ' + m.home + ' – ' + m.away + ' ' + S[m.b].name
    const featured = you(g).players.find((p) => p.id === m.key)
    report(
      g,
      'game',
      [title, title],
      [win === g.me ? 'Victory on Saturday!' : 'A tough loss.', win === g.me ? '勝利！' : '惜敗。'],
      featured,
    )
    for (const p of g.pool)
      if (p.visit && p.chosen < 0) p.interest = clamp(p.interest + (win === g.me ? 3 : -2))
  }
  return win
}
function football(g: Game) {
  if (g.week === 27)
    for (const t of g.teams)
      t.power = Math.round(
        (P.reduce((a, _, i) => a + (depth(t, i)[0]?.talent || 42), 0) / 13) * 0.84 + t.rating * 0.16,
      )
  if (g.week >= 27 && g.week < 39) {
    const games = g.games.filter((m) => m.week === g.week)
    games.forEach((m) => simMatch(g, m))
    const upset = games.sort((a, b) => Math.abs(b.home - b.away) - Math.abs(a.home - a.away))[0]
    const score = S[upset.a].name + ' ' + upset.home + ' – ' + upset.away + ' ' + S[upset.b].name
    report(
      g,
      'national',
      [score, score],
      ['Biggest margin of the week', '今週最大の点差'],
      undefined,
      undefined,
      true,
    )
  }
  const round = (arr: number[], stage: string) => {
    const winners: number[] = []
    for (let i = 0; i < arr.length / 2; i++) {
      const m = { week: g.week, a: arr[i], b: arr[arr.length - i - 1], home: -1, away: -1, stage }
      g.games.push(m)
      winners.push(simMatch(g, m))
    }
    return winners
  }
  if (g.week === 40) {
    const best = g.teams
      .flatMap((t) => t.players)
      .filter((p) => p.games > 0)
      .sort((a, b) => b.stats / (b.pos === 0 ? 3 : 1) - a.stats / (a.pos === 0 ? 3 : 1))[0]
    if (best)
      report(
        g,
        'trophy',
        [best.name + ' wins player of the year', best.name + ' が年間最優秀選手に'],
        [
          S[best.school].name + ' · ' + best.stats + ' ' + stat(best.pos),
          S[best.school].name + ' · ' + best.stats + ' ' + stat(best.pos),
        ],
        best,
        best.school === g.me ? 13 : undefined,
        true,
      )
  }
  if (g.week === 42) {
    const sorted = standings(g)
    for (const c of new Set(S.map((s) => s.conf)))
      if (c !== 'Independent') round(sorted.filter((i) => S[i].conf === c).slice(0, 2), 'Conference')
  }
  if (g.week === 45) {
    const top = standings(g).slice(0, 12)
    g.playoffs = [...top.slice(0, 4), ...round(top.slice(4), 'Playoff')]
  } else if ([47, 49, 51].includes(g.week)) {
    g.playoffs = round(g.playoffs, 'Playoff')
    if (g.week === 51) {
      const i = g.playoffs[0],
        t = S[i].name
      report(
        g,
        'trophy',
        [t + ' wins the national title', t + ' が全米制覇'],
        ['College Football Playoff · ' + g.year, '全米プレーオフ · ' + g.year],
        undefined,
        13,
        true,
      ).win = i
    }
  }
}
const proCities =
  'Atlanta Baltimore Boston Buffalo Charlotte Chicago Cincinnati Cleveland Dallas Denver Detroit Green_Bay Houston Indianapolis Jacksonville Kansas_City Las_Vegas Los_Angeles_A Los_Angeles_B Miami Minneapolis Nashville New_Orleans New_York_A New_York_B Philadelphia Phoenix Pittsburgh San_Francisco Seattle Tampa Washington'
    .split(' ')
    .map((x) => x.replaceAll('_', ' '))
function draft(g: Game) {
  const sorted = g.draft.sort((a, b) => b.talent + b.starts * 0.6 - a.talent - a.starts * 0.6)
  sorted.forEach((p, i) => {
    p.draft = i < 224 ? i + 1 : 0
    p.pro = 0
    if (p.yearSigned || (p.school === g.me && i < 224) || g.starred.includes(p.id)) {
      if (!g.archive.includes(p)) g.archive.push(p)
      const s = i < 224 ? 'Round ' + (1 + Math.floor(i / 32)) + ' · Pick ' + (i + 1) : 'Undrafted'
      memo(g, p, s, i < 224 ? '全体' + (i + 1) + '位' : '指名外')
      report(
        g,
        'draft',
        [p.name + ' · ' + s, p.name + ' · ' + (i < 224 ? '全体' + (i + 1) + '位' : '指名外')],
        ['From ' + S[p.school].name + ' to the next chapter.', '大学から次のステージへ。'],
        p,
        p.yearSigned && p.draft ? 12 : undefined,
      )
      if (p.yearSigned && p.draft) g.rep = clamp(g.rep + 2)
      if (p.draft) {
        p.proTeam = proCities[(i + g.year) % proCities.length]
        memo(g, p, p.proTeam + ' · Pick #' + p.draft, p.proTeam + ' · 全体' + p.draft + '位')
      }
    }
  })
  if (sorted[0])
    report(
      g,
      'draft',
      [sorted[0].name + ' goes first overall', sorted[0].name + ' が全体1位指名'],
      [S[sorted[0].school].name, S[sorted[0].school].name],
      undefined,
      undefined,
      true,
    )
  g.draft = []
}
export function risk(p: Player) {
  return p.retained
    ? 0
    : clamp((p.starts < 3 ? 50 : 10) + (p.promised === -1 ? 42 : 0) + (p.nil < p.ask ? 18 : 0))
}
export function raiseNeeded(g: Game, p: Player) {
  return Math.max(
    1,
    Math.floor((p.ask * 0.08 + 5) * (p.promised === -1 ? 2 : 1) * (p.deal && p.deal > g.year ? 0.4 : 1)),
  )
}
function openPortal(g: Game) {
  g.day = 1
  g.teams.forEach((t, i) => {
    t.players = t.players.filter((p) => {
      if (
        p.year >= 4 ||
        rnd(p.id, g.seed, g.year, 8) * 100 >= risk(p) * 0.16 * (p.deal && p.deal > g.year ? 0.5 : 1)
      )
        return true
      t.used -= payment(g, p, 1)
      delete p.deal
      delete p.renewal
      delete p.scholarship
      delete p.signedTerm
      delete p.reservedCost
      delete p.challenge
      delete p.reopenedFrom
      if (i === g.me)
        report(
          g,
          'portal',
          [p.name + ' enters the portal', p.name + ' が移籍市場へ'],
          ['A spot has opened up.', '補強枠が空きました。'],
          p,
        )
      p.old = i
      p.school = -1
      p.portal = true
      delete p.postponedAt
      p.chosen = -1
      p.scout = 100
      p.offer = -1
      p.pledge = 0
      p.term = 1
      p.bonus = 0
      p.retained = false
      p.visit = 0
      p.met = 0
      p.due = 3 + (p.id % 8)
      p.interest = 40 + (p.id % 25)
      p.ask = Math.max(20, Math.round(p.nil * 1.15))
      p.rivals = []
      for (let n = 1; n <= 7; n++) {
        const j = (i + Math.floor(rnd(p.id, n, g.year) * 137) + 1) % 138
        if (j !== g.me && !p.rivals.includes(j)) p.rivals.push(j)
      }
      g.pool.push(p)
      return false
    })
  })
  report(
    g,
    'portal',
    ['Portal opens for 10 days', '10日間の移籍市場が開幕'],
    ['Make your bids before individual deadlines.', '期限までにオファーしよう。'],
  )
}
function resolvePromise(g: Game, p: Player) {
  const ok = p.pledge === 1 ? p.games >= 4 : p.pledge === 2 ? p.starts >= 1 : p.nil >= p.offer
  p.promised = ok ? 1 : -1
  g.trust = clamp(g.trust + (ok ? 3 : -10))
  g.pipeline[p.state] = clamp((g.pipeline[p.state] || 0) + (ok ? 3 : -6), -12, 15)
  const s: Pair = ok ? ['Promise kept', '約束を守った'] : ['Broken promise', '約束違反']
  memo(g, p, ...s)
  report(
    g,
    'player',
    [p.name + ' · ' + s[0], p.name + ' · ' + s[1]],
    [
      ok ? 'My family trusts you.' : 'I’m thinking about leaving.',
      ok ? '家族も信頼しています。' : '移籍も考えています。',
    ],
    p,
  )
  p.pledge = 0
}
// Each summer a major donor may enter or leave any program. Core funds persist.
// Pledges affect next season only. Existing commitments are always funded.
export function reviewDonors(g: Game) {
  g.teams.forEach((team, i) => {
    const roll = rnd(g.seed, g.year, i, 990)
    const donor = team.patron
    const relationship = g.backers?.[i]?.[3]?.relationship ?? 50
    let title: Pair, body: Pair
    if (donor) {
      if (roll > 0.22 - (relationship - 50) * 0.002) return
      title = [S[i].name + ' loses ' + donor.name, S[i].name + ' · ' + donor.name + ' が撤退']
      const reason = rnd(g.seed, g.year, i, 993) < 0.5
      body = [
        (reason ? 'A business downturn ended the pledge.' : 'The donor retired from athletics giving.') +
          ' −' +
          money(donor.pledge) +
          ' next year.',
        (reason ? '経営不振により支援終了。' : '寄付活動を引退。') + ' 来季 −' + money(donor.pledge),
      ]
      delete team.patron
      if (g.backers?.[i]) g.backers[i] = g.backers[i].slice(0, 3)
    } else {
      if (roll >= 0.16) return
      const name = person(Math.floor(rnd(g.seed, g.year, i, 991) * 1e8))
      const pledge = Math.round(1500 + rnd(g.seed, g.year, i, 992) * 8500)
      team.patron = { name, pledge, since: g.year }
      title = [S[i].name + ' lands a major donor', S[i].name + ' に大型寄付']
      body = [
        name + ' sold a company and pledged ' + money(pledge) + ' per year starting next season.',
        '卒業生の' + name + ' が事業売却を機に来季から年' + money(pledge) + 'の支援を表明。',
      ]
    }
    if (i === g.me) report(g, 'booster', title, body)
    report(g, 'national', title, body, undefined, undefined, true)
  })
}

function turnover(g: Game) {
  const me = you(g)
  const gems = me.players.filter((p) => p.yearSigned && p.stars < 3 && p.starts >= 6).length
  const efficiency = me.points / Math.max(1, me.cost / 1000)
  g.rep = clamp(
    g.rep +
      Math.round(
        (me.wins - 6) * 0.7 +
          Math.min(8, me.points / 18) -
          3 +
          (g.trust - 60) / 15 +
          Math.min(4, gems) +
          Math.min(1, efficiency / 18),
      ),
  )
  settleBackers(g)
  g.level = g.rep >= 85 ? 2 : g.rep >= 55 ? 1 : 0
  for (const p of g.archive) {
    if (!p.draft || p.pro === undefined) continue
    p.pro++
    if (p.pro === 5 + (p.id % 10)) {
      const job = ['Scout', 'Coach', 'Analyst', 'Business'][p.id % 4]
      memo(g, p, 'Retired · ' + job, '引退 · ' + job)
    } else if (p.pro < 5 + (p.id % 10)) {
      const games = 4 + Math.floor(14 * rnd(g.year, p.id, g.seed))
      const award = games >= 16 && p.talent >= 85
      memo(
        g,
        p,
        p.proTeam + ' · ' + games + ' games' + (award ? ' · All-Star' : ''),
        p.proTeam + ' · ' + games + '試合' + (award ? ' · オールスター' : ''),
      )
      if (award)
        report(
          g,
          'national',
          [p.name + ' earns All-Star honors', p.name + ' がオールスターに選出'],
          [p.proTeam || '', p.proTeam || ''],
          p,
          undefined,
          true,
        )
    }
  }
  g.teams.forEach((t, i) => {
    const exits = t.players.filter((p) => p.year >= 4)
    g.draft.push(...exits)
    t.players = t.players.filter((p) => p.year < 4)
    for (const p of t.players) {
      if (i === g.me || p.yearSigned || g.starred.includes(p.id))
        memo(
          g,
          p,
          p.games + ' GP · ' + p.starts + ' GS · ' + p.stats + ' ' + stat(p.pos),
          p.games + '試合 · 先発' + p.starts + ' · ' + p.stats + ' ' + stat(p.pos),
        )
      const nextPay = payment(g, p, 1)
      if (p.school === g.me && p.nil > 0 && !nextPay) memo(g, p, 'NIL agreement expired', 'NIL契約満了')
      p.nil = nextPay
      delete p.renewal
      if (p.year === 1 && p.games <= 4 && !p.red) p.red = true
      else p.year++
      p.talent = clamp(p.talent + Math.floor(p.growth * 0.6 + p.games * 0.13 + t.rating * 0.016), 35, 99)
      if (p.bonus && p.starts && p.deal && p.deal > g.year) p.nil += p.bonus
      p.bonus = 0
      p.games = p.starts = p.stats = p.injury = 0
      p.retained = false
    }
    t.rating = clamp(t.rating + Math.round((t.wins - 6) * 0.4), 35, 99)
    if (t.wins <= 3) {
      t.coach = person(g.year * 317 + i)
      t.scheme = (t.scheme + 1) % 4
    }
    t.patronPaid = t.patron?.pledge ?? 0
    t.nil = Math.max(
      t.players.reduce((a, p) => a + p.nil, 0) + t.cost,
      salary(t.rating, i) + (i === g.me ? g.boost : t.patronPaid),
    )
    t.wins = t.loss = t.points = t.count = t.cost = 0
  })
  for (const p of g.pool) {
    if (p.chosen < 0) {
      if (p.yearSigned || g.starred.includes(p.id)) {
        memo(g, p, 'Unsigned · left the recruiting pool', '未契約で募集期間終了')
        g.archive.push(p)
      }
      continue
    }
    p.school = p.chosen
    p.scholarship = true
    p.deal = g.year + (p.nil ? Math.min(eligibleYears(p), p.signedTerm ?? p.term ?? 1) : 0)
    if (p.chosen !== g.me) {
      p.pledge = 0
      p.bonus = 0
    }
    p.year = p.portal ? p.year + 1 : 1
    p.games = p.starts = p.stats = p.injury = 0
    p.portal = false
    g.teams[p.school].players.push(p)
    if (p.chosen === g.me) {
      p.yearSigned ??= g.year
      memo(
        g,
        p,
        'Signed · ' + S[g.me].name + ' · ' + money(p.nil),
        '入学 · ' + S[g.me].name + ' · ' + money(p.nil),
      )
      g.pipeline[p.state] = clamp((g.pipeline[p.state] || 0) + 1, -12, 15)
    }
  }
  g.teams.forEach((t, i) => {
    // Fill thin position rooms with local walk-ons.
    for (let pos = 0; pos < P.length; pos++) {
      let count = t.players.filter((p) => p.pos === pos).length
      while (count < Math.ceil(need[pos] * 0.72) && t.players.length < rules.limit) {
        const id = 100000000 + g.year * 20000 + i * 120 + pos * 9 + count++
        t.players.push(base(g.seed, id, pos, i, 1, 40 + Math.floor(rnd(g.seed, id, 34) * 20)))
      }
    }
    t.used = t.players
      .filter((p) => p.year < 4 && (p.deal ?? Infinity) > g.year + 1)
      .reduce((a, p) => a + p.nil, 0)
  })
  g.year++
  g.week = 1
  g.day = 0
  g.staff = g.staff.slice(0, g.level)
  kickoff(g)
  if (g.rep < 12) {
    g.fired = true
    g.jobs = standings(g).slice(-3)
    report(
      g,
      'coach',
      ['Contract ended', '契約終了'],
      ['Select a job in Career.', 'キャリア画面から転職先を選択。'],
    )
  }
}
export function changeJob(g: Game, i: number) {
  if (!g.jobs.includes(i)) return
  const previous = g.me
  g.me = i
  g.boost = you(g).patronPaid ?? 0
  g.demand = g.pool.find((p) => p.chosen < 0 && p.due > g.week && !p.portal && p.stars >= 3)?.id ?? 0
  const staff = coachStaff(g)
  g.jobs = []
  g.fired = false
  g.rep = Math.max(30, g.rep)
  for (const p of g.pool) {
    p.rivals = [...new Set([...p.rivals, previous])].filter((v) => v !== i)
    p.offer = p.chosen === i ? p.nil : -1
    p.term = p.chosen === i ? (p.signedTerm ?? 1) : 1
    p.challenge = false
    p.bonus = 0
    p.pledge = 0
    p.interest = clamp(32 + nearby(p.state, S[i].state) * 12 + pipeline(g, p.state, staff).total)
  }
  g.board = []
  g.analyzed = []
  report(g, 'coach', ['Staff requests', '補強指示'], staffBrief(g))
  report(
    g,
    'coach',
    ['Welcome to ' + S[i].name, S[i].name + ' へようこそ'],
    ['Build a new shortlist.', '候補を選びましょう。'],
  )
}
export function advance(g: Game) {
  if (g.fired) return
  if (g.week === 52) {
    turnover(g)
    return
  }
  const wasDay = g.day > 0
  if (wasDay && g.day < rules.days) g.day++
  else {
    g.week++
    g.day = 0
  }
  if (g.week === 49 && !wasDay) openPortal(g)
  const board = new Set(g.board)
  if (!wasDay) {
    football(g)
    if (g.week === 45) {
      const leaving = you(g).players.filter((p) => p.year < 4 && risk(p) > 40)
      report(
        g,
        'portal',
        [
          'Retention opens · ' + leaving.length + ' at risk',
          '引き留め解禁 · ' + leaving.length + '人が移籍を検討',
        ],
        [
          'Use Roster to raise offers by ' + date(g, false, 48) + '.',
          date(g, true, 48) + 'までにロースターで契約を更新しよう。',
        ],
      )
    }
    if (g.week === 17)
      report(
        g,
        'coach',
        ['Open campus', 'キャンパス公開'],
        [
          'Invite priority recruits before camp on ' + date(g, false, 20) + '.',
          date(g, true, 20) + 'のキャンプ前に候補を招待しよう。',
        ],
      )
    if (g.week === 25)
      report(
        g,
        'coach',
        ['Kickoff is approaching', '開幕直前'],
        ['Your head coach will select starters automatically.', 'HCが自動で先発を決定します。'],
      )
    if (g.week === 26) reviewDonors(g)
    if (g.week === 11) draft(g)
    if (g.week === 40)
      you(g)
        .players.filter((p) => p.pledge && p.yearSigned)
        .forEach((p) => resolvePromise(g, p))
    if (g.week === 43) {
      g.jobs = standings(g)
        .filter((i) => i !== g.me && g.teams[i].rating < g.rep + 41)
        .slice(0, 3)
      if (g.jobs.length)
        report(
          g,
          'coach',
          ['Job offers arrived', '転職オファー'],
          ['Review in Career before February.', '2月までにキャリア画面で確認。'],
        )
    }
    if (g.week % 4 === 0 && g.week < 36) {
      const submissions = g.pool.filter(
        (p) =>
          p.chosen < 0 &&
          p.due > g.week &&
          p.stars <= 3 &&
          p.scout < 100 &&
          !g.films.includes(p.id) &&
          !g.analyzed?.includes(p.id),
      )
      if (submissions.length) {
        const p = pick(submissions, rnd(g.seed, g.year, g.week, 54))
        g.films.push(p.id)
        report(
          g,
          'film',
          [p.name + ' sent tape', p.name + ' から映像'],
          ['New submission in Film Room.', '映像室に新着。'],
          p,
        )
      }
    }
    if (g.week === 44) {
      signingDay(g, board)
      for (const p of g.pool)
        if (p.chosen < 0 && board.has(p.id) && p.offer >= 0)
          report(
            g,
            'decision',
            [p.name + ' · Offer expired', p.name + ' · 期限切れ'],
            ['No signing. Check available spots and total NIL.', '未契約。残り枠と予算を確認。'],
            p,
          )
    }
    if (g.week === 44)
      report(
        g,
        'decision',
        ['Signing Day · ' + you(g).count + ' signed', 'サイン日 · ' + you(g).count + '人入学確定'],
        ['Check your class on the Big Board.', 'ボードで結果を確認。'],
      )
  }
  for (const p of g.pool) {
    p.calls = 0
    if (p.portal ? !g.day : g.week >= 44) continue
    const now = p.portal ? g.day : g.week
    if (p.chosen >= 0) {
      reconsider(g, p, board.has(p.id))
      continue
    }
    if (board.has(p.id)) {
      if (p.camp && g.week === 20) {
        p.scout = 100
        p.interest = clamp(p.interest + 12)
        report(
          g,
          'coach',
          [p.name + ' · Camp report', p.name + ' · キャンプ評価'],
          ['Projection ' + range(p), '評価 ' + range(p)],
          p,
        )
      }
      if (now === p.due - 2)
        report(
          g,
          'player',
          [p.name + ' names finalists', p.name + ' が最終候補を発表'],
          [
            bids(g, p)
              .slice(0, 3)
              .map((b) => S[b.i].name)
              .join(' · '),
            bids(g, p)
              .slice(0, 3)
              .map((b) => S[b.i].name)
              .join(' · '),
          ],
          p,
        )
      p.trend = Math.round(rnd(p.id, time(g), g.seed) * 6 - 3)
      p.interest = clamp(p.interest + p.trend)
    }
    if (now === p.due) commit(g, p)
  }
  g.hours = g.day ? 8 : hours(g)
  if (!g.day) outreach(g)
  if (g.auto)
    for (const p of g.pool.filter((p) => board.has(p.id) && p.chosen < 0).slice(0, 4)) {
      if (p.scout < 65) act(g, p, 'film')
      else if (p.interest < 85) act(g, p, 'message')
    }
}
