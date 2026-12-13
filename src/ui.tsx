import { date, deadline } from './dates'
export { date }
import { coachStaff, pipeline, cultivate, turn } from './strategy'
import { rules } from './schools'
import { Face } from './character'
export { Face }
import { createContext, useContext, type ReactNode, useState, useEffect } from 'react'
import { ArrowRight, X, Star, Check, Pause, Play, RotateCcw } from 'lucide-react'
import { geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import atlas from 'us-atlas/states-albers-10m.json'
import { money, type Game, type Player, type Story, type Pair, rnd } from './engine'
import { schools as S, positions as P, states } from './schools'
export type Page =
  | 'office'
  | 'inbox'
  | 'calendar'
  | 'board'
  | 'search'
  | 'film'
  | 'map'
  | 'visits'
  | 'staff'
  | 'boosters'
  | 'roster'
  | 'money'
  | 'portal'
  | 'network'
  | 'career'
  | 'album'
  | 'world'
  | 'stats'
  | 'draft'
export type View =
  | 'recap'
  | 'profile'
  | 'offer'
  | 'family'
  | 'call'
  | 'visit'
  | 'nil'
  | 'compare'
  | 'settings'
  | 'new'
  | 'story'
  | 'help'
  | 'schools'
  | 'match'
  | 'retain'
  | 'save'
  | 'event'
export type UI = {
  g: Game
  t: (a: string, b: string) => string
  ja: boolean
  go: (s: Page, state?: string) => void
  open: (v: View, p?: Player) => void
  save: (s?: Pair) => void
  close: () => void
  profile: (id: number) => void
  story: (s: Story) => void
}
export const C = createContext<UI>(null!)
export const useGame = () => useContext(C)
export const starText = (n: number) => '★'.repeat(n)
export function Stars({ n }: { n: number }) {
  return (
    <span className="stars" aria-label={n + ' stars'}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={14}
          fill="currentColor"
          strokeWidth={1}
          style={{ color: i > n ? '#485564' : undefined }}
        />
      ))}
    </span>
  )
}
export function Person({ p, sub, small = false }: { p: Player; sub?: ReactNode; small?: boolean }) {
  const { profile } = useGame()
  return (
    <button
      className="person"
      onClick={(e) => {
        e.stopPropagation()
        profile(p.id)
      }}
    >
      <Face id={p.id} n={p.face} size={small ? 34 : 42} />
      <span>
        <b>{p.name}</b>
        <small>{sub ?? P[p.pos] + '  ·  ' + p.state}</small>
      </span>
    </button>
  )
}
export function Mark({ i, big = false }: { i: number; big?: boolean }) {
  return (
    <span
      className={'mark ' + (big ? 'large' : '')}
      style={{ backgroundColor: colors(i)[0], color: colors(i)[1] }}
    >
      {i === 0 ? (
        <svg viewBox="0 0 50 42" width="100%" fill="currentColor">
          <path d="M2 33L18 7h31L29 33h-8l16-20H21L10 33zm13 0 10-16h5L19 33zM1 13h10l-4 6H0zm1 9h4l-4 7z" />
        </svg>
      ) : (
        S[i].abbr
      )}
    </span>
  )
}
export const colors = (i: number) =>
  i === 0
    ? ['#06482f', '#ffdc37']
    : [
        ['#8f2639', '#fff'],
        ['#19375c', '#ffcf49'],
        ['#113452', '#fff'],
        ['#694124', '#ffcd67'],
        ['#6f2437', '#ffd79d'],
        ['#392760', '#f1ca55'],
      ][(i - 1) % 6]
export function Panel({
  title,
  link,
  on,
  children,
  cls = '',
}: {
  title: ReactNode
  link?: string
  on?: () => void
  children: ReactNode
  cls?: string
}) {
  return (
    <section className={'panel ' + cls}>
      <header>
        <h2>{title}</h2>
        {on && (
          <button className="link" onClick={on}>
            {link} <ArrowRight size={15} />
          </button>
        )}
      </header>
      {children}
    </section>
  )
}
export function Meter({ n }: { n: number }) {
  return (
    <span className="meter">
      <i style={{ width: Math.min(100, Math.max(0, n)) + '%' }} />
    </span>
  )
}
export function Shell({
  title,
  children,
  wide = false,
  cls = '',
}: {
  title: string
  children: ReactNode
  wide?: boolean
  cls?: string
}) {
  const { close, t } = useGame()
  return (
    <div
      className="dimmer"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={'dialog ' + cls + (wide ? ' wide' : '')}
      >
        <header>
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label={t('Close', '閉じる')}>
            <X size={20} />
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}
export function Badge({ p }: { p: Player }) {
  const { g, t, ja } = useGame()
  if (p.blockedBy === g.me && p.chosen < 0)
    return <span className="pill red">{t('Ruled out', '辞退')}</span>
  if (p.chosen < 0 && p.due <= (p.portal ? g.day : g.week))
    return <span className="pill">{t('Closed', '終了')}</span>
  if (p.chosen < 0 && p.offer >= 0 && p.hold)
    return <span className="pill held">{t('On hold', '保留')}</span>
  if (p.postponedAt === g.week && p.chosen < 0)
    return (
      <span className="pill red">
        {t('Postponed', '発表延期')} · {deadline(g, ja, p)}
      </span>
    )
  return p.chosen >= 0 ? (
    <span className={'pill ' + (p.chosen === g.me ? 'green' : 'red')}>
      {p.chosen === g.me
        ? t(g.week >= 44 ? 'Signed' : 'Committed', g.week >= 44 ? '確定' : '内定')
        : S[p.chosen].name}
    </span>
  ) : (
    <span className={'pill ' + (p.offer >= 0 ? 'green' : '')}>
      {p.offer >= 0
        ? p.offer > 0
          ? 'NIL · ' + money(p.offer)
          : t('Scholarship', '奨学金')
        : p.due <= (p.portal ? g.day : g.week) + 2
          ? t('Finalists', '最終候補')
          : p.visit
            ? t('Visited', '訪問済')
            : t('Scouting', '調査中')}
    </span>
  )
}
export function Toggle({
  on,
  click,
  children,
}: {
  on: boolean
  click: () => void
  children: ReactNode
}) {
  return (
    <button className={'btn ' + (on ? 'primary' : '')} onClick={click}>
      {on && <Check size={15} />}
      {children}
    </button>
  )
}
const paths = feature(atlas as any, atlas.objects.states as any) as any
const codes =
  '01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56'.split(
    ' ',
  )
const geography = paths.features
  .map((f: any) => ({
    code: states[codes.indexOf(String(f.id).padStart(2, '0'))],
    d: geoPath()(f),
    center: geoPath().centroid(f),
  }))
  .filter((f: any) => f.code && f.d && Number.isFinite(f.center[0]))
export function MapView() {
  const { g, go, t, save } = useGame()
  const [pos, set] = useState(''),
    [state, hover] = useState(S[g.me].state)
  const staff = coachStaff(g)
  const network = pipeline(g, state, staff)
  const regions = states
    .map((code) => ({ code, ...pipeline(g, code, staff) }))
    .filter((r) => r.total || r.personal || r.code === state)
    .sort((a, b) => b.total - a.total)
  const counts: Record<string, number> = {}
  for (const p of g.pool)
    if ((!pos || P[p.pos] === pos) && p.chosen < 0) counts[p.state] = (counts[p.state] || 0) + 1
  const home = geography.find((f: any) => f.code === S[g.me].state).center
  return (
    <div className="mapSplit">
      <Panel title={t('Open prospects by state', '州別の候補選手')}>
        <div className="pad">
          <div className="row filters">
            <select value={pos} onChange={(e) => set(e.target.value)}>
              <option value="">{t('All positions', '全ポジション')}</option>
              {P.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select value={state} onChange={(e) => hover(e.target.value)}>
              {states.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <b>
              {state} · {counts[state] || 0} {t('prospects', '人')}
            </b>
            <button className="btn primary" onClick={() => go('search', state + ':' + pos)}>
              {t('Explore', '検索')}
              <ArrowRight size={15} />
            </button>
          </div>
          <svg viewBox="0 0 975 610" className="map">
            {geography.map(({ code, d, center: [x, y] }: any) => (
              <g key={code} onClick={() => hover(code)}>
                <path
                  d={d}
                  fill={state === code ? '#fbd047' : '#0d6146'}
                  fillOpacity={
                    state === code
                      ? 1
                      : 0.17 +
                        0.83 * Math.sqrt((counts[code] || 0) / Math.max(...Object.values(counts), 1))
                  }
                  stroke="#607d89"
                  strokeWidth={1.6}
                />
                <text
                  fill={state === code ? '#161c23' : 'white'}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  fontSize="13"
                >
                  {code}
                </text>
                {g.pool.some((p) => p.chosen === g.me && p.state === code) && (
                  <path
                    d={'M' + home.join(' ') + ' Q' + x + ' ' + (home[1] - 150) + ' ' + x + ' ' + y}
                    fill="none"
                    stroke="#e58d11"
                    strokeWidth="3"
                    pointerEvents="none"
                  />
                )}
              </g>
            ))}
          </svg>
        </div>
      </Panel>
      <div className="stack">
        <Panel
          title={
            state + ' · ' + t('Pipeline', '人脈') + ' ' + (network.total >= 0 ? '+' : '') + network.total
          }
          link={t('Staff', 'スタッフ')}
          on={() => go('staff')}
        >
          <div className="pipelineBody">
            {[
              [t('My network', '自分の人脈'), network.personal],
              [t('Home ties', '出身地'), network.home],
              ...staff.map((c, i) => [c.role + ' · ' + c.name, [network.hc, network.oc, network.dc][i]]),
              [t('Regional scout', '地域スカウト'), network.scout],
            ].map(([key, v]) => (
              <div key={key} className="line">
                <span>{key}</span>
                <b>
                  {+v > 0 ? '+' : ''}
                  {v}
                </b>
              </div>
            ))}
            <button
              className="btn primary"
              disabled={
                g.fired ||
                g.hours < 2 ||
                network.personal >= 15 ||
                g.outreachTurn === turn(g) ||
                rules.contact(g.week) === 'Dead'
              }
              onClick={() => {
                if (cultivate(g, state)) save([state + ' · Network +1', state + ' · 人脈 +1'])
              }}
            >
              {g.outreachTurn === turn(g)
                ? t('Outreach complete', '今ターンは実施済み')
                : rules.contact(g.week) === 'Dead'
                  ? t('Dead period', '接触禁止期間')
                  : t('Build ties · 2h / +1', '人脈を築く · 2h / +1')}
            </button>
            <p>
              {t(
                'Once per turn. Local interest rises by 1. Your network travels with you (cap +15). Combined ties affect new classes.',
                '1ターンに1回。州内候補の関心+1。自分の人脈は転職しても継続（上限+15）。合計は翌年の候補に反映。',
              )}
            </p>
          </div>
        </Panel>
        <Panel title={t('Active pipelines', '人脈一覧')}>
          <div className="scroll">
            <table className="dense">
              <thead>
                <tr>
                  {['ST', t('You', '本人'), 'HC', 'OC', 'DC', t('Scout', '職員'), 'Σ'].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {regions.map((r) => (
                  <tr
                    key={r.code}
                    className={r.code === state ? 'picked' : ''}
                    onClick={() => hover(r.code)}
                  >
                    <td>
                      <button className="link">{r.code}</button>
                    </td>
                    <td>{r.personal + r.home}</td>
                    <td>{r.hc}</td>
                    <td>{r.oc}</td>
                    <td>{r.dc}</td>
                    <td>{r.scout}</td>
                    <td>
                      <b>{r.total}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  )
}
export function Field({ p }: { p?: Player }) {
  const { t } = useGame()
  const [clip, setClip] = useState(0),
    [progress, set] = useState(0),
    [playing, play] = useState(true),
    [speed, slow] = useState(1)
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => set((v) => Math.min(100, v + 0.5 * speed)), 25)
    return () => clearInterval(timer)
  }, [playing, speed])
  const f = progress / 100,
    id = p?.id || 33
  const dist = 0.86
  const x = 140 + 590 * dist * f,
    y = 122 + Math.sin(5 * f) * 45 + clip * 25
  const defense = p && p.pos > 5 && p.pos < 11
  return (
    <>
      <div className="field">
        <svg viewBox="0 0 760 340">
          {Array.from({ length: 11 }, (_, i) => (
            <g key={i} stroke="#ffffff70">
              <path d={'M' + (i * 66 + 50) + ' 0v340'} />
              <text fill="#fff9" stroke="none" x={i * 66 + 40} y="320">
                {50 - Math.abs(i - 5) * 10}
              </text>
            </g>
          ))}
          {[70, 270].map((y) => (
            <path
              key={y}
              d={'M50 ' + y + 'h660'}
              stroke="#fff9"
              strokeDasharray="2 11.2"
              strokeWidth="9"
            />
          ))}
          {Array.from({ length: 20 }, (_, i) => {
            const dx = i % 2 ? 1 : -1,
              step = rnd(id, i, clip),
              a = 145 + dx * 14 + step * f * 310,
              b = 42 + Math.floor(i / 2) * 27 + dx * Math.sin(i + f * 7) * f * 38
            return (
              <circle
                key={i}
                cx={a}
                cy={b}
                r={9}
                fill={i % 2 ? '#af4333' : '#123830'}
                stroke="white"
                strokeWidth="1.5"
              />
            )
          })}
          <circle
            cx={x + 42 - f * 32}
            cy={y + 25}
            r={11}
            stroke="white"
            fill={defense ? '#123830' : '#af4333'}
          />
          <circle cx={x} cy={y} r={18} stroke="#ffdc37" fill="none" strokeWidth="3" />
          <circle cx={x} cy={y} r={11} stroke="white" fill={defense ? '#af4333' : '#123830'} />
          <ellipse
            cx={Math.min(1, f * 2) * (x - 94) + 96}
            cy={Math.max(0, 1 - f * 2) * 170 + Math.min(1, f * 2) * y}
            rx="8"
            ry="5"
            fill="#7d3813"
            stroke="white"
          />
        </svg>
      </div>
      <div className="row controls">
        <button
          className="icon"
          onClick={() => {
            if (progress === 100) set(0)
            play(!playing || progress === 100)
          }}
        >
          {playing && progress < 100 ? <Pause /> : <Play />}
        </button>
        <button className="icon" onClick={() => set(0)}>
          <RotateCcw />
        </button>
        <input
          type="range"
          value={progress}
          onChange={(e) => {
            play(false)
            set(+e.target.value)
          }}
        />
        <button className="btn" onClick={() => slow(speed === 1 ? 0.5 : 1)}>
          {speed}×
        </button>
      </div>
      <div className="row">
        {[
          t('Highlight', 'ハイライト'),
          t('Game tape 1', '試合映像 1'),
          t('Game tape 2', '試合映像 2'),
        ].map((s, i) => (
          <Toggle
            key={s}
            on={clip === i}
            click={() => {
              setClip(i)
              set(0)
              play(true)
            }}
          >
            {s}
          </Toggle>
        ))}
      </div>
    </>
  )
}
