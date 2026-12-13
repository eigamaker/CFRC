import { noteAction, type Activity, type summarize } from './weekly'
import { rankClass, starsForRank, askingPrice } from './classRatings'
import { estimate, evaluate, officeBudget } from './scouting'
import { recruiters, seasonReview, type Skills, type Review } from './recruiter'
import {
  potentialRange,
  starters,
  recordGame,
  line,
  primary,
  draftBoard,
  type Box,
  type RecordLine,
} from './stats'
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
  box?: Box
  previous?: RecordLine
  proSeason?: number
  mockPick?: number
  hold?: boolean
  blockedBy?: number
  rivalSeen?: number
  demandType?: 'cash' | 'car' | 'house'
  response?: 'refused' | 'accepted' | 'reported'
  perk?: 'cash' | 'car' | 'house'
  investigation?: number
  injury: number
  firm?: boolean
  motive: number
  family: number
  ask: number
  due: number
  postponedAt?: number
  rivals: number[]
  interest: number
  trend: number
  scout: number
  precision?: number
  inPerson?: boolean
  filmTurn?: number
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
  bestRank?: number[]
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
  toss?: boolean
  post?: boolean
  line?: number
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
  skills?: Skills
  reviews?: Review[]
  nextJob?: number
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
  results?: Player[]
  draftYear?: number
  fixedWeek?: boolean
  activity?: Record<number, Activity>
  officeNotes?: Pair[]
  lastWeek?: ReturnType<typeof summarize>
  openingFunds?: number
  officeCap?: number
  violations?: number
  playoffs: number[]
  auto: boolean
  fired?: boolean
  focus?: number
  starred: number[]
}
export const you = (g: Game) => g.teams[g.me]
export const hours = (_g: Game) => 40
export const money = (n: number) =>
  (n < 0 ? '−' : '') +
  '$' +
  (Math.abs(n) >= 1000 ? (Math.abs(n) / 1000).toFixed(2) + 'M' : Math.abs(n) + 'K')
export const time = turn
export const locate = (g: Game, id: number) =>
  g.pool.find((p) => p.id === id) ||
  g.archive.find((p) => p.id === id) ||
  g.teams.flatMap((t) => t.players).find((p) => p.id === id) ||
  g.draft.find((p) => p.id === id) ||
  g.results?.find((p) => p.id === id)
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
const regions = new Map<string, number>()
function region(s: string) {
  if (!regions.has(s)) regions.set(s, group(s))
  return regions.get(s)
}
export const nearby = (a: string, b: string) => (a === b ? 2 : region(a) === region(b) ? 1 : 0)
export function fit(t: Team, pos: number, player?: Player, returning?: number) {
  const gap =
    targets(t)[pos] - (returning ?? t.players.filter((p) => p.pos === pos && p.year < 4).length)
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
  for (const p of targets.slice(0, 6)) p.scout = 20 + Math.floor(rnd(g.seed, p.id, 52) * 21)
  g.demand = targets[2].id
  const submissions = g.pool.filter((p) => !selected.has(p) && !p.dad && p.stars <= 3)
  const films = shuffled(submissions, g.seed, g.year, 53).slice(0, 3)
  g.films = [targets[6], ...films].map((p) => p.id)
}

function generate(g: Game) {
  const local = S[g.me].state
  const staff = coachStaff(g)
  const pipelines = S.map((s, i) => ({ i, s })).filter((x) => x.i !== g.me)
  const top = pipelines.filter((x) => g.teams[x.i].rating >= 80)
  const elite = pipelines
    .slice()
    .sort((a, b) => g.teams[b.i].rating - g.teams[a.i].rating)
    .slice(0, 18)
  const regional = new Map(states.map((st) => [st, pipelines.filter((x) => nearby(st, x.s.state) > 0)]))
  // National rank is a permutation, independent of the player's permanent ID.
  const ranks = shuffled(
    Array.from({ length: 5000 }, (_, i) => i + 1),
    g.seed,
    g.year,
    31,
  )
  const positions = ranks.map((_, i) => pick(bucket, rnd(g.seed, g.year * 10000 + i + 1, 1)))
  rankClass(ranks, positions)
  const alumni = g.archive.filter((p) => p.yearSigned === g.year - 21 && p.draft)
  g.pool = ranks.map((rank, i) => {
    const id = g.year * 10000 + i + 1
    const r = (n: number) => rnd(g.seed, id, n)
    const pos = positions[i]
    const stars = starsForRank(rank)
    const talent = clamp(
      Math.round(40 + stars * 6.5 + (r(2) - 0.5) * 17 + (r(4) < 0.05 ? 11 : 0)),
      36,
      84,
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
    p.firm =
      (p.motive === 3 && r(76) < 0.56) ||
      (p.motive === 4 && stars >= 2 && r(76) < 0.6) ||
      (p.motive === 5 && stars >= 4 && r(76) < 0.36)
    p.ask = askingPrice(g.seed, id, pos, rank)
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
    const localPool = regional.get(p.state)
    for (let k = 0; k < 8; k++) {
      const tier =
        k < 2 && localPool?.length
          ? localPool
          : k < (stars === 5 ? 6 : stars === 4 ? 4 : 0)
            ? elite
            : k < 7 && stars >= 4 && top.length
              ? top
              : pipelines
      const start = Math.floor(r(22 + k) * tier.length)
      for (let j = 0; j < tier.length; j++) {
        const school = tier[(start + j) % tier.length].i
        if (!p.rivals.includes(school)) {
          p.rivals.push(school)
          break
        }
      }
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
function schedule(g: Game) {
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
}

function kickoff(g: Game) {
  generate(g)
  g.hours = hours(g)
  g.openingFunds = g.expenses = g.officeCap = officeBudget(you(g).rating)
  g.games = []
  g.playoffs = []
  g.jobs = []
  schedule(g)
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
      p.talent = clamp(p.talent - 5 + (p.year - 1) * 4, 35, 96)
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
    hours: 40,
    fixedWeek: true,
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
  previousSeason(g)
  kickoff(g)
  return g
}
// Give returning players and the first draft class a shared season. The
// temporary rosters keep prior games, injuries and scores out of the new year.
function previousSeason(g: Game) {
  const teams = g.teams.map((team, i) => {
    const players = team.players
      .filter((p) => p.year > 1)
      .map((p) => ({ ...p, year: p.year - 1, talent: Math.max(35, p.talent - 4) }))
    const outgoing = [0, 1, 2, 2, 2, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 8, 9, 9, 10, 10, 11, 12]
    outgoing.forEach((pos, j) => {
      const id = 2000000 + i * 100 + j
      const p = base(
        g.seed,
        id,
        pos,
        i,
        4,
        clamp(Math.round(25 + team.rating * 0.48 + rnd(g.seed, id, 21) * 22), 40, 97),
      )
      players.push(p)
      g.draft.push(p)
    })
    return { ...team, players }
  })
  const past = { ...g, me: -1, teams, year: g.year - 1, games: [] as Match[] }
  schedule(past)
  for (const m of past.games) {
    past.week = m.week
    simMatch(past, m)
  }
  teams.forEach((team, i) => {
    const byId = new Map(team.players.map((p) => [p.id, p]))
    for (const p of g.teams[i].players) if (p.year > 1) p.previous = line(byId.get(p.id)!)
  })
}

export const actions = {
  scout: [2, 1, 'Scout', 'スカウト'],
  film: [1, 0, 'Analyze reel', 'リール分析'],
  call: [1, 0, 'Call player', '電話'],
  message: [1, 0, 'Message', 'メッセージ'],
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
    if ((a === 'film' || a === 'scout') && p.scout >= 100) return ['Fully evaluated', '評価完了']
    if (a === 'film' && p.filmTurn === time(g))
      return ['Reviewed this week · more film next week', '今週は分析済み。翌週に追加分析できます']
    if (a === 'offer' && (p.chosen === g.me || hasOffer(p)))
      return ['Scholarship already offered', '奨学金は提示済み']
    if (a === 'offer' && value !== 0) return ['Use a separate NIL proposal', 'NILは別途提示してください']
    if ((a === 'nil' || a === 'offer') && p.blockedBy === g.me)
      return ['Ruled us out over playing time', '出場機会を理由に辞退']
    if (a === 'nil' && !hasOffer(p)) return ['Offer a scholarship first', '先に奨学金を提示してください']
    if ((a === 'nil' || a === 'offer') && !p.portal && p.chosen !== g.me && spots(g) <= 0)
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
  if (g.hours < h) return ['Not enough hours', '残り時間が不足しています']
  if (c && g.expenses < c) return ['Insufficient office funds', '活動予算が不足しています']
  return null
}
// Treat the selection as a queue. Preview and execution use identical limits.
export function batchPlan(g: Game, players: Player[], action: 'scout' | 'film' | 'message') {
  const [h, c] = actions[action]
  const queue: Player[] = []
  const skipped: Player[] = []
  let reason: Pair | null = null
  for (const p of new Set(players)) {
    const err = locked(g, p, action)
    if (err || h * (queue.length + 1) > g.hours || c * (queue.length + 1) > g.expenses) {
      skipped.push(p)
      reason ??= err ?? ['Not enough hours or office funds', '時間または活動費不足']
    } else queue.push(p)
  }
  return { queue, skipped, reason, hours: h * queue.length, cost: c * queue.length }
}
export function runBatch(g: Game, players: Player[], action: 'scout' | 'film' | 'message') {
  const result = batchPlan(g, players, action)
  for (const p of result.queue) act(g, p, action)
  return result
}

export function act(
  g: Game,
  p: Player,
  a: Act,
  value = 0,
  pledge = 0,
  term = a === 'retain' ? minRenewal(g, p) : 1,
  hold = false,
): Pair {
  const err = locked(g, p, a, value, term)
  if (err) return err
  noteAction(g, p, a)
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

  if (p.chosen >= 0 && p.chosen !== g.me && !['film', 'scout'].includes(a)) p.challenge = true
  let change = 0
  if (a === 'film' || a === 'scout') {
    evaluate(g, p, a === 'scout')
    if (a === 'film') {
      p.filmTurn = time(g)
      g.films = g.films.filter((id) => id !== p.id)
      g.analyzed = [p.id, ...(g.analyzed ?? []).filter((id) => id !== p.id)]
      const result: Pair = [
        p.name + ' · ' + range(p) + ' OVR · POT ' + potentialRange(p) + ' · ' + p.scout + '% confidence',
        p.name + ' · OVR ' + range(p) + ' · 将来性 ' + potentialRange(p) + ' · 確度 ' + p.scout + '%',
      ]
      memo(g, p, ...result)
      return result
    }
  }
  if (a === 'camp') p.camp = true
  if (a === 'coach') {
    evaluate(g, p, false, 12)
    change = g.bg === 1 ? 5 : 2
    g.pipeline[p.state] = clamp((g.pipeline[p.state] || 0) + 1, -12, 15)
  }
  if (['call', 'message', 'visit', 'family'].includes(a)) {
    const match = value === (a === 'family' ? p.family : p.motive)
    change =
      (a === 'message' ? 3 : a === 'call' ? 7 : 12) +
      (match ? 7 : 0) +
      (g.bg === 0 ? 2 : 0) +
      (a === 'message' ? 0 : (g.skills?.pitch ?? 0)) -
      Math.max(0, p.calls - 1) * 9
    p.calls++
    if (a === 'family') {
      p.met = value + 1
      if (!p.perk && rnd(g.seed, g.year, p.id, 801) < (p.family === 4 ? 0.62 : 0.21)) {
        p.demandType = benefitKinds[Math.floor(rnd(g.seed, g.year, p.id, 802) * 3)]
        const kind = benefits[p.demandType]
        const title: Pair = [p.name + ' · Parent acting as agent', p.name + ' · 保護者が代理交渉']
        const body: Pair = [
          'After your home visit the family asked for ' + kind[0] + '. Review the Family tab.',
          '家庭訪問後に' + kind[1] + 'を要求。家族タブで対応。',
        ]
        memo(g, p, ...body)
        report(g, 'player', title, body, p)
      }
    }
    if (a === 'visit') p.visit = value + 1
  }
  if (a === 'offer') {
    if (p.portal && spots(g) <= 0) hold = true
    p.hold = hold
    change = (p.offer < 0 ? 8 : 0) + (pledge && !p.pledge ? 9 : 0) + (g.bg === 3 ? 4 : 0)
    if (hold) change = Math.min(3, change)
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
  const detail =
    a === 'offer' && hold
      ? ' · Hold'
      : a === 'nil'
        ? ' ' + money(value) + ' × ' + term + ' = ' + money(value * term)
        : ''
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

export function setHold(g: Game, p: Player, hold: boolean): Pair {
  if (
    p.blockedBy === g.me ||
    !hasOffer(p) ||
    p.chosen === g.me ||
    !g.pool.includes(p) ||
    p.school !== -1 ||
    !!p.hold === hold ||
    g.fired ||
    (p.portal ? !g.day || p.chosen >= 0 : g.week >= 44) ||
    (p.chosen < 0 && p.due <= (p.portal ? g.day : g.week))
  )
    return ['Offer locked', '変更できません']
  if (!hold) {
    const err = locked(g, p, 'call')
    if (err) return err
    if (spots(g) <= 0 || rate(p) > margin(g))
      return ['Check available spots and NIL', '残り枠とNILを確認してください']
    g.hours--
    if (p.chosen >= 0) p.challenge = true
  }
  noteAction(g, p, 'status')
  if (hold) p.interest = clamp(p.interest - 6)
  p.hold = hold
  const note: Pair = hold
    ? ['Offer on hold · Interest −6', '提示保留 · 関心 −6']
    : ['Committable offer · 1h', '受諾可能に変更 · 1時間']
  memo(g, p, ...note)
  return note
}

const benefitKinds = ['cash', 'car', 'house'] as const
export const benefits = {
  cash: ['cash', '現金', 12],
  car: ['a car', '車', 28],
  house: ['a housing allowance', '家族の住宅費', 55],
} as const
export function respondToFamily(
  g: Game,
  p: Player,
  answer: NonNullable<Player['response']>,
  kind = p.demandType,
): Pair {
  if (
    !p.met ||
    !kind ||
    p.response ||
    p.perk ||
    p.chosen >= 0 ||
    !g.pool.includes(p) ||
    (!p.demandType && answer !== 'accepted') ||
    (p.demandType && p.demandType !== kind)
  )
    return ['No pending negotiation', '交渉できません']
  const err = locked(g, p, 'call')
  if (err) return err
  const [en, ja, cost] = benefits[kind]
  if (answer === 'accepted' && g.expenses < cost) return ['Office budget exhausted', '活動予算不足']
  g.hours--
  noteAction(g, p, 'familyReply')
  p.response = answer
  let result: Pair
  if (answer === 'accepted') {
    g.expenses -= cost
    g.trust = clamp(g.trust - 10)
    p.perk = kind
    p.interest = clamp(p.interest + (p.demandType ? 19 : 11))
    p.investigation = g.week + 1
    result = ['Improper benefit · ' + en + ' · Integrity −10', '不当な利益提供 · ' + ja + ' · 信頼 −10']
  } else {
    p.interest = clamp(p.interest - 5)
    if (answer === 'reported') g.trust = clamp(g.trust + 3)
    result =
      answer === 'reported'
        ? ['Reported to compliance · Integrity +3', '違反担当に報告 · 信頼 +3']
        : ['Request declined', '要求を拒否']
  }
  memo(g, p, ...result)
  return result
}

function reviewBenefits(g: Game, p: Player) {
  if (!p.investigation || g.week < p.investigation || !p.perk) return
  delete p.investigation
  if (rnd(g.seed, p.id, g.year, 846) > { cash: 0.24, car: 0.36, house: 0.49 }[p.perk]) return
  g.violations = (g.violations ?? 0) + 1
  g.trust = clamp(g.trust - 20)
  g.rep = clamp(g.rep - 12)
  const fine = Math.min(15, g.expenses)
  g.expenses -= fine
  p.interest = clamp(p.interest - 35)
  if (p.chosen !== g.me && hasOffer(p)) p.hold = true
  const title: Pair = [p.name + ' · Recruiting violation', p.name + ' · 勧誘違反が発覚']
  const body: Pair = [
    'Integrity −20 · Reputation −12 · Office −' + money(fine),
    '信頼 −20 · 評判 −12 · 活動費 −' + money(fine),
  ]
  memo(g, p, ...title)
  report(g, 'coach', title, body, p)
  report(g, 'national', title, body, p, undefined, true)
}

export function priorityOrder(g: Game) {
  const byId = new Map(g.pool.map((p) => [p.id, p]))
  const orders = new Map<number, number[]>()
  for (const id of g.board) {
    const p = byId.get(id)
    if (!p) continue
    if (!orders.has(p.pos)) orders.set(p.pos, [])
    orders.get(p.pos)!.push(id)
  }
  return orders
}

export function movePriority(g: Game, p: Player, delta: number) {
  const order = priorityOrder(g).get(p.pos) ?? []
  const index = order.indexOf(p.id)
  if (index < 0 || !order[index + delta]) return
  const a = g.board.indexOf(p.id),
    b = g.board.indexOf(order[index + delta])
  ;[g.board[a], g.board[b]] = [g.board[b], g.board[a]]
}

const aiTerm = (g: Game, p: Player) => 1 + Math.floor(rnd(p.id, g.year, 880) * eligibleYears(p))
export function aiOffer(g: Game, p: Player, i: number) {
  const t = g.teams[i]
  const priority = p.stars >= 4 && t.rating >= 80
  const share = p.pos === 0 && p.stars === 5 ? 0.17 : 0.09
  const target = Math.round(p.ask * ((priority ? 0.87 : 0.62) + rnd(g.seed, i, p.id) * 0.59))
  return Math.min(target, Math.round(t.nil * share))
}

export function dealBreaker(g: Game, p: Player, i: number, amount: number): Pair | null {
  if (!p.firm || p.portal) return null
  if (p.motive === 3 && !nearby(S[i].state, p.state))
    return ['Staying near home · regional schools only', '地元志向 · 同一地域の大学のみ']
  if (p.motive === 5 && g.teams[i].rating < 85)
    return ['Title contender only · program rating 85+', '優勝候補限定 · 大学評価85以上']
  const minimum = Math.ceil(p.ask * 0.9)
  if (p.motive === 4 && amount < minimum)
    return ['Requires ' + money(minimum) + ' per year', 'NIL年額' + money(minimum) + '以上が必須']
  return null
}
// During one round of decisions only incoming counts and budgets change.
function returningClass(g: Game) {
  return g.teams.map((team) => {
    const counts = P.map(() => 0)
    let total = 0
    for (const p of team.players)
      if (p.year < 4) {
        counts[p.pos]++
        total++
      }
    return { counts, total }
  })
}
type Returners = ReturnType<typeof returningClass>
export function bids(g: Game, p: Player, rooms?: Returners) {
  const all = [g.me, ...p.rivals]
  return all
    .map((i) => {
      const t = g.teams[i],
        mine = i === g.me,
        amount = mine ? p.offer : aiOffer(g, p, i)
      const distance = nearby(S[i].state, p.state)
      const shortage = fit(t, p.pos, p, rooms?.[i].counts[p.pos])
      // A strong staff spends its best hours on elite players who fill a hole.
      const pursuit =
        p.stars >= 4 && t.rating >= 80
          ? 20 + (t.rating - 80) * 0.38 + (p.stars - 4) * 7 + clamp((shortage - 50) * 0.32, 0, 16)
          : 0
      const pull = mine
        ? p.interest
        : clamp(
            Math.round(
              t.rating * 0.46 +
                pursuit +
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
      const crowded = (t.bestRank?.[p.pos] ?? Infinity) < p.rank
      const competition = crowded ? (p.pos === 0 ? 18 : p.motive === 0 ? 7 : 2) : 0
      const score =
        -competition +
        pull * 0.62 +
        values[p.motive] * (p.firm ? 0.32 : 0.23) +
        values[p.family] * 0.1 +
        values[4] * 0.13 +
        shortage * 0.07 +
        (mine && p.pledge && p.motive === 0 ? 6 : 0) +
        (amount > 0 ? (mine ? (p.term ?? 1) : aiTerm(g, p)) - 1 : 0)
      // Strong programs leave depth signings until late and reserve room for blue chips.
      const depthBid =
        !mine &&
        !p.portal &&
        g.week < 37 &&
        ((t.rating >= 85 && p.stars < 3) ||
          (t.rating >= 75 && p.stars < 2) ||
          (crowded && p.pos === 0 && p.stars < 4))
      const available =
        !depthBid &&
        !dealBreaker(g, p, i, amount) &&
        !(mine && p.hold) &&
        p.blockedBy !== i &&
        amount >= 0 &&
        amount + (mine ? p.bonus || 0 : 0) <= t.nil - t.used - t.cost &&
        t.count + (rooms?.[i].total ?? t.players.filter((q) => q.year < 4).length) < rules.limit
      return { i, score, amount, pull, available, depthBid, familyFit: values[p.family] }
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
  return estimate(p, ability(p, i), i)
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
  t.bestRank ??= []
  if (!p.portal) t.bestRank[p.pos] = Math.min(t.bestRank[p.pos] ?? Infinity, p.rank)
  p.chosen = school
  p.nil = amount
  p.signedTerm = school === g.me ? p.term || 1 : aiTerm(g, p)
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

// Check the entire class after decisions so ties in the same week do not
// depend on whether a lower-ranked incumbent appeared first in the pool.
function reviewRooms(g: Game, board: Set<number>) {
  for (const team of g.teams) team.bestRank = []
  for (const p of g.pool) {
    if (p.chosen < 0 || p.portal) continue
    const ranks = g.teams[p.chosen].bestRank!
    ranks[p.pos] = Math.min(ranks[p.pos] ?? Infinity, p.rank)
  }
  if (g.week >= 43) return
  for (const p of g.pool) {
    if (p.chosen < 0 || p.portal || p.reopenedFrom !== undefined) continue
    const from = p.chosen
    const rank = g.teams[from].bestRank![p.pos]
    if (rank >= p.rank || p.rivalSeen === rank) continue
    p.rivalSeen = rank
    const probability = p.pos === 0 ? (p.motive === 0 ? 1 : 0.43) : p.motive === 0 ? 0.095 : 0.008
    if (rnd(g.seed, g.year, p.id, rank, 377) >= probability) continue
    release(g, p)
    p.reopenedFrom = from
    p.blockedBy = from
    if (from === g.me) {
      p.interest = clamp(p.interest - 25)
      p.hold = true
    }
    p.due = Math.min(43, g.week + 2)
    if (rules.contact(p.due) === 'Dead') p.due = 27
    const title: Pair = [
      p.name + ' decommits from ' + S[from].name,
      p.name + ' が ' + S[from].name + ' への内定を撤回',
    ]
    const body: Pair = [
      'Playing time concern · #' +
        rank +
        ' ' +
        P[p.pos] +
        ' committed. New decision ' +
        date(g, false, p.due),
      '出場機会を懸念 · 全米' + rank + '位の' + P[p.pos] + 'が内定。再決断 ' + date(g, true, p.due),
    ]
    memo(g, p, ...body)
    if (from === g.me || board.has(p.id) || g.starred.includes(p.id))
      report(g, 'decision', title, body, p, from === g.me ? 11 : undefined)
    if (from === g.me || p.stars >= 4) report(g, 'national', title, body, p, undefined, true)
  }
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
    const push = !ours && p.challenge && hasOffer(p) && !p.hold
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
    if (ours || best.i === g.me || board.has(p.id) || g.starred.includes(p.id)) {
      const e = report(g, 'decision', [title, title], body, p, ours || best.i === g.me ? 9 : undefined)
      e.win = best.i
      e.finalists = [from, best.i]
    }
    report(g, 'national', [title, title], body, p, undefined, true)
  }
}
function commit(g: Game, p: Player, rooms: Returners) {
  const list = bids(g, p, rooms).filter((b) => b.available)
  const best = list
    .map((b) => ({ ...b, decision: b.score + 12 * rnd(g.seed, p.id, b.i, time(g)) }))
    .sort((a, b) => b.decision - a.decision)[0]
  if (!best) {
    if (g.board.includes(p.id) || g.starred.includes(p.id) || hasOffer(p) || p.postponedAt)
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
  const watched = g.board.includes(p.id) || hasOffer(p) || g.starred.includes(p.id)
  const rescheduled = p.postponedAt === g.week - 1 && !p.portal
  const show =
    mine ||
    rescheduled ||
    (watched && (g.starred.includes(p.id) || (g.board.includes(p.id) && g.board.indexOf(p.id) < 4)))
  const finalists: number[] = []
  if (watched || mine || rescheduled) {
    for (const bid of list.slice(0, 3)) finalists.push(bid.i)
    if (!finalists.includes(best.i)) finalists[2] = best.i
    // The table layout shouldn't give away the highest bid.
    finalists.sort((a, b) => rnd(p.id, a, g.seed) - rnd(p.id, b, g.seed))
  }
  const contested = show && finalists.length > 1 && finalists.includes(g.me)
  if (
    show &&
    finalists.length > 1 &&
    !p.portal &&
    !p.postponedAt &&
    g.week + 1 < rules.signing &&
    rules.contact(g.week) !== 'Dead' &&
    p.met !== p.family + 1 &&
    rnd(g.seed, p.id, g.year, 811) < 0.1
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
    if (scene !== 6) {
      e.post = rnd(g.seed, p.id, g.year, 815) < 0.42
      if (p.motive === 4) e.line = 0
      else if (rnd(g.seed, p.id, g.year, 816) < 0.42)
        e.line = 1 + Math.floor(rnd(g.seed, p.id, g.year, 817) * 3)
    }
    if (rescheduled) {
      e.rescheduled = true
      e.scene = 8
    } else if (contested && scene !== 6 && suspense < 0.42) {
      const first = mine ? list.find((b) => b.i !== g.me)!.i : g.me
      e.twist = { kind: suspense < 0.24 ? 'switch' : 'hesitate', first }
      e.toss = e.twist.kind === 'switch' && rnd(g.seed, p.id, g.year, 818) < 0.65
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
  if (classes) return recruiters(g).map((row) => row.school)
  return S.map((_, i) => i).sort((i, j) => {
    const f = (t: Team) => t.wins * 10 - t.loss * 3 + t.power / 6
    return f(g.teams[j]) - f(g.teams[i])
  })
}
export const grade = (p: Player, t: Team) =>
  p.talent + p.year * 1.5 + (fitsRequest(t, p) ? 5 : 0) - p.injury * 100
export function depth(t: Team, pos: number) {
  return t.players.filter((p) => p.pos === pos).sort((a, b) => grade(b, t) - grade(a, t))
}
export const stat = primary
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
      (pts === 7 ? 54 : pts ? 28 : 0) + rnd(g.seed, g.year, g.week, i, side, 14) * (pts ? 32 : 26),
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
  return plays
}
function simMatch(g: Game, m: Match) {
  const a = g.teams[m.a],
    b = g.teams[m.b]
  const drives = simulateDrives(g, m)
  const win = m.home > m.away ? m.a : m.b
  g.teams[win].wins++
  g.teams[win === m.a ? m.b : m.a].loss++
  const onField = [a, b].map((t) => {
    const groups = P.map(() => [] as Player[])
    for (const p of t.players) groups[p.pos].push(p)
    // Cross-train reserves for this game only. A full roster can still be
    // missing a QB after graduation, or lose its last healthy one to injury.
    const minimum = (pos: number) => (pos === 1 ? 2 : starters[pos])
    for (const pos of [0, 1, 2]) {
      let healthy = groups[pos].filter((p) => !p.injury).length
      while (healthy < minimum(pos)) {
        const source = [2, 3, 1, 9, 10, 0].find(
          (i) => i !== pos && groups[i].filter((p) => !p.injury).length > minimum(i),
        )
        if (source === undefined) break
        const room = groups[source].sort((a, b) => grade(b, t) - grade(a, t))
        groups[pos].push(room.splice(minimum(source), 1)[0])
        healthy++
      }
    }
    return groups.map((room, pos) =>
      room
        .sort((a, b) => grade(b, t) - grade(a, t))
        .filter((p, i) => {
          if (p.injury) {
            p.injury--
            return false
          }
          const starter = i < starters[pos],
            r = rnd(g.seed, p.id, g.year, g.week)
          if (
            !starter &&
            (pos === 1
              ? i >= 3 || (i === 2 && r < 0.4)
              : pos >= 11 || i >= starters[pos] * 2 || r < (pos === 0 ? 0.85 : 0.5))
          )
            return false
          p.games++
          if (starter) p.starts++
          if (r < 0.013) p.injury = 2
          if (starter && p.starts === 1 && g.starred.includes(p.id) && !p.yearSigned)
            report(
              g,
              'game',
              [p.name + ' earns a starting job', p.name + ' が先発に昇格'],
              [S[p.school].name, S[p.school].name],
              p,
            )
          return true
        }),
    )
  })
  recordGame(g, m.a, drives, onField[0], onField[1])
  recordGame(g, m.b, drives, onField[1], onField[0])
  if ([m.a, m.b].includes(g.me)) {
    let impact = -1
    for (const p of onField[m.a === g.me ? 0 : 1].flat()) {
      if (p.yearSigned && p.games === 1)
        report(
          g,
          'game',
          [p.name + ' makes his debut', p.name + ' がデビュー'],
          [
            P[p.pos] + ' · ' + p.stats + ' ' + stat(p.pos),
            P[p.pos] + ' · ' + p.stats + ' ' + stat(p.pos),
          ],
          p,
        )
      const x = rnd(g.seed, p.id, g.year, g.week) + (p.yearSigned ? 1 : 0)
      if (x > impact) {
        impact = x
        m.key = p.id
      }
    }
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
    for (const c of new Set(S.map((s) => s.league)))
      if (c !== 'Independent') round(sorted.filter((i) => S[i].league === c).slice(0, 2), 'Conference')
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
export const proCities =
  'Atlanta Baltimore Boston Buffalo Charlotte Chicago Cincinnati Cleveland Dallas Denver Detroit Green_Bay Houston Indianapolis Jacksonville Kansas_City Las_Vegas Los_Angeles_A Los_Angeles_B Miami Minneapolis Nashville New_Orleans New_York_A New_York_B Philadelphia Phoenix Pittsburgh San_Francisco Seattle Tampa Washington'
    .split(' ')
    .map((x) => x.replaceAll('_', ' '))
function draft(g: Game) {
  if (!g.draft.length) return
  draftBoard(g, g.draft, g.year).forEach((p, i) => (p.mockPick = i < 224 ? i + 1 : 0))
  const sorted = draftBoard(g, g.draft, g.year, true)
  g.draftYear = g.year
  g.results = sorted
  sorted.forEach((p, i) => {
    p.draft = i < 224 ? i + 1 : 0
    p.proSeason = g.year
    if (p.draft) p.proTeam = proCities[(i + g.year) % proCities.length]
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
function portalEntries(g: Game) {
  // Most players enter immediately. Later departures open real spots for
  // conditional offers, without cutting anyone or exceeding the roster limit.
  if (g.day > rules.days - 2) return
  g.teams.forEach((t, i) => {
    t.players = t.players.filter((p) => {
      if (
        p.year >= 4 ||
        rnd(p.id, g.seed, g.year, 8) * 100 >= risk(p) * 0.16 * (p.deal && p.deal > g.year ? 0.5 : 1)
      )
        return true
      const openingDay = rnd(p.id, g.seed, g.year, 876) < 0.65
      const entryDay = openingDay ? 1 : 2 + Math.floor(rnd(p.id, g.seed, g.year, 877) * (rules.days - 3))
      if (g.day !== entryDay) return true
      t.used -= payment(g, p, 1)
      delete p.deal
      delete p.renewal
      delete p.scholarship
      delete p.signedTerm
      delete p.reservedCost
      delete p.challenge
      delete p.reopenedFrom
      delete p.firm
      delete p.blockedBy
      delete p.rivalSeen
      delete p.hold
      delete p.perk
      delete p.response
      delete p.demandType
      delete p.investigation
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
      p.due = g.day + 2 + (p.id % (rules.days - g.day - 1))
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
  if (g.day === 1)
    report(
      g,
      'portal',
      ['Portal opens for 10 days', '10日間の移籍市場が開幕'],
      [
        'New transfers arrive through day 8. Activate holds before each decision if space opens.',
        '8日目まで追加の移籍があります。空き枠が出たら決断前に保留を解除しましょう。',
      ],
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
      p.previous = line(p)
      delete p.box
      const nextPay = payment(g, p, 1)
      if (p.school === g.me && p.nil > 0 && !nextPay) memo(g, p, 'NIL agreement expired', 'NIL契約満了')
      p.nil = nextPay
      delete p.renewal
      if (p.year === 1 && p.games <= 4 && !p.red) p.red = true
      else p.year++
      p.talent = clamp(
        p.talent + Math.floor(p.growth * 0.65 + p.games * 0.15 + t.rating * 0.02 + 0.5),
        35,
        99,
      )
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
    delete t.bestRank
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
    if (p.portal) p.previous = { ...line(p), school: p.old ?? p.chosen }
    delete p.box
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
  const hired = g.nextJob !== undefined
  if (g.nextJob !== undefined) {
    g.me = g.nextJob
    delete g.nextJob
    g.boost = you(g).patronPaid ?? 0
    g.rep = Math.max(30, g.rep)
  }
  kickoff(g)
  if (hired)
    report(g, 'coach', ['Welcome to ' + S[g.me].name, S[g.me].name + ' へようこそ'], staffBrief(g))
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
  g.openingFunds = g.expenses = g.officeCap = officeBudget(you(g).rating)
  g.boost = you(g).patronPaid ?? 0
  g.demand = g.pool.find((p) => p.chosen < 0 && p.due > g.week && !p.portal && p.stars >= 3)?.id ?? 0
  const staff = coachStaff(g)
  g.jobs = []
  g.fired = false
  g.rep = Math.max(30, g.rep)
  for (const p of g.pool) {
    p.rivals = [...new Set([...p.rivals, previous])].filter((v) => v !== i)
    delete p.hold
    delete p.demandType
    delete p.response
    delete p.perk
    delete p.investigation
    p.met = 0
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
  delete g.activity
  delete g.officeNotes
  g.openingFunds = g.expenses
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
  if (g.week === rules.portal && !wasDay) g.day = 1
  if (g.day) portalEntries(g)
  if (g.week === 50) {
    const result = seasonReview(g)
    if (result)
      report(
        g,
        'coach',
        [
          g.year + ' recruiter review · ' + g.jobs.length + ' job offers',
          g.year + '年度 評価 · 転職オファー' + g.jobs.length + '件',
        ],
        [
          'National #' +
            (result.rank || '—') +
            ' · NIL value #' +
            (result.valueRank || '—') +
            '. Review in Career before February.',
          '全米 ' +
            (result.rank || '—') +
            '位 · NIL効率 ' +
            (result.valueRank || '—') +
            '位。年度末までにキャリア画面で確認。',
        ],
      )
  }
  const board = new Set(g.board)
  for (const p of g.pool) if (p.investigation) reviewBenefits(g, p)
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
    if (g.week % 4 === 0 && g.week < 36) {
      const submissions = g.pool.filter(
        (p) =>
          p.chosen < 0 &&
          p.due > g.week &&
          (p.stars <= 3 || board.has(p.id)) &&
          p.scout < 100 &&
          !g.films.includes(p.id),
      )
      if (submissions.length) {
        const followups = submissions.filter((p) => board.has(p.id) && g.analyzed?.includes(p.id))
        const p = pick(followups.length ? followups : submissions, rnd(g.seed, g.year, g.week, 54))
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
        if (p.chosen < 0 && p.offer >= 0)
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
  let rooms: Returners | undefined
  for (const p of g.pool) {
    p.calls = 0
    if (p.portal ? !g.day : g.week >= 44) continue
    const now = p.portal ? g.day : g.week
    if (p.chosen >= 0) {
      reconsider(g, p, board.has(p.id) || g.starred.includes(p.id))
      continue
    }
    if (board.has(p.id) || hasOffer(p) || p.camp || g.starred.includes(p.id)) {
      if (p.camp && g.week === 20) {
        evaluate(g, p, true, 100)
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
      p.trend = board.has(p.id) || hasOffer(p) ? Math.round(rnd(p.id, time(g), g.seed) * 6 - 3) : 0
      p.interest = clamp(p.interest + p.trend)
    }
    if (now === p.due) commit(g, p, (rooms ??= returningClass(g)))
  }
  if (!g.day && g.week >= 8 && g.week <= 44) reviewRooms(g, board)
  g.hours = g.day ? 8 : hours(g)
  if (!g.day) outreach(g)
  if (g.auto) {
    const open = new Map(
      g.pool
        .filter(
          (p) =>
            board.has(p.id) &&
            p.chosen < 0 &&
            p.due > (p.portal ? g.day : g.week) &&
            p.blockedBy !== g.me,
        )
        .map((p) => [p.id, p]),
    )
    for (const id of g.board.filter((id) => open.has(id)).slice(0, 4)) {
      const p = open.get(id)!
      if (!locked(g, p, 'film')) act(g, p, 'film')
      else if (p.interest < 85) act(g, p, 'message')
    }
  }
}
