import { reveal } from './sound'
import { lines } from './ceremony'
import { createContext, useContext, type ReactNode, useState, useEffect } from 'react'
import { ArrowRight, ChevronRight, X, Star, Check, Pause, Play, RotateCcw } from 'lucide-react'
import { geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import atlas from 'us-atlas/states-albers-10m.json'
import { type Game, type Player, type Story, type Pair, rnd, locate, momentNames } from './engine'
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
  | 'roster'
  | 'money'
  | 'portal'
  | 'games'
  | 'network'
  | 'career'
  | 'album'
  | 'world'
export type View =
  | 'profile'
  | 'offer'
  | 'family'
  | 'call'
  | 'visit'
  | 'clip'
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
          style={{ color: i > n ? '#d6dbd8' : undefined }}
        />
      ))}
    </span>
  )
}
export function Face({ n, size = 40, adult = false }: { n: number; size?: number; adult?: boolean }) {
  return (
    <span
      className={adult ? 'face adult' : n >= 16 ? 'face more' : 'face'}
      style={{
        width: size,
        height: size,
        backgroundPosition: ((n % 4) * 100) / 3 + '% ' + (Math.floor((n % 16) / 4) * 100) / 3 + '%',
      }}
    />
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
      <Face n={p.face} size={small ? 34 : 42} />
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
  const { g, t } = useGame()
  return p.chosen >= 0 ? (
    <span className={'pill ' + (p.chosen === g.me ? 'green' : 'red')}>
      {p.chosen === g.me
        ? t(g.week >= 44 ? 'Signed' : 'Committed', g.week >= 44 ? '確定' : '内定')
        : S[p.chosen].name}
    </span>
  ) : (
    <span className={'pill ' + (p.offer >= 0 ? 'green' : '')}>
      {p.offer >= 0
        ? t('Offered', '提示済')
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
export const date = (g: Game, ja: boolean, week = g.week) =>
  new Date(Date.UTC(g.year, 1, 2 + (week - 1) * 7 + (week === 49 ? g.day - 1 : 0))).toLocaleDateString(
    ja ? 'ja-JP' : 'en-US',
    { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' },
  )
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
  const { g, go, t } = useGame()
  const [pos, set] = useState(''),
    [state, hover] = useState(S[g.me].state)
  const counts: Record<string, number> = {}
  for (const p of g.pool)
    if ((!pos || P[p.pos] === pos) && p.chosen < 0) counts[p.state] = (counts[p.state] || 0) + 1
  const home = geography.find((f: any) => f.code === S[g.me].state).center
  return (
    <Panel title={t('Open prospects by state', '州別の候補選手')}>
      <div className="pad">
        <div className="row">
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
            {state} · {counts[state] || 0} {t('prospects', '人')} / {t('Pipeline', '人脈')}{' '}
            {g.pipeline[state] || 0}
          </b>
          <button className="btn primary" onClick={() => go('search', state + ':' + pos)}>
            {t('Explore', '検索')}
            <ArrowRight size={15} />
          </button>
        </div>
        <svg viewBox="0 0 975 610" className="map">
          {geography.map(({ code, d, center: [x, y] }: any) => (
            <g
              key={code}
              onMouseEnter={() => hover(code)}
              onClick={() => go('search', code + ':' + pos)}
            >
              <path
                d={d}
                fill={state === code ? '#fbd047' : '#0d6146'}
                fillOpacity={
                  state === code
                    ? 1
                    : 0.17 +
                      0.83 * Math.sqrt((counts[code] || 0) / Math.max(...Object.values(counts), 1))
                }
                stroke="white"
                strokeWidth={1.6}
              />
              <text x={x} y={y} textAnchor="middle" fontSize="11">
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
  )
}
export function Field({ p, match = false }: { p?: Player; match?: boolean }) {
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
    id = p?.id || 33,
    quality = (p?.talent || 70) / 100
  const dist = match ? 0.86 : Math.min(0.88, quality * (clip === 0 ? 1 : 0.5 + rnd(id, clip) * 0.75))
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
export function EventView({ e }: { e: Story }) {
  const { g, t, close } = useGame()
  const p = e.pid && locate(g, e.pid),
    i = e.scene ?? 0
  const [show, set] = useState(
    !!localStorage.quick || matchMedia('(prefers-reduced-motion:reduce)').matches,
  )
  const [step, phase] = useState(0)
  useEffect(() => {
    const a = setTimeout(() => phase(1), 3000),
      b = setTimeout(() => phase(2), 8000),
      c = setTimeout(() => set(true), 15000)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
      clearTimeout(c)
    }
  }, [])
  useEffect(() => {
    if (show) reveal(e.win === g.me || i === 12)
  }, [show])

  const title = i === 12 ? 'Draft Night' : i === 13 ? 'National Champions' : 'Decision Day'
  const finalists = e.finalists || []
  return (
    <Shell title={'RC NETWORK   /   ' + title} wide cls="broadcast">
      <div className={'event ' + (show ? 'show' : '')}>
        <div className={'eventArt ' + (i === 12 ? 'tile art3' : i === 13 ? 'scene sc1' : 'scene sc2')} />
        <div className="kicker">
          ● {title} &nbsp; / &nbsp; {e.year}
        </div>
        {p && (
          <div className="cast">
            {i === 2 || i === 8 ? <Face n={p.id % 8} adult size={92} /> : null}
            <Face n={p.face} size={134} />
            {i === 2 || i === 8 ? <Face n={8 + (p.id % 8)} adult size={92} /> : null}
          </div>
        )}
        <h1>{show ? t(...e.title) : p ? p.name : title}</h1>
        <h3 key={step}>
          {show
            ? t(...e.body)
            : step
              ? t(...lines[i][step - 1])
              : momentNames[i]?.[t('x', 'y') === 'x' ? 0 : 1] || title}
        </h3>
        <div className={'finalists sceneType' + i}>
          {(i === 6 && !show ? [] : finalists).map((team, n) => (
            <div
              key={team}
              className={show ? (team === e.win ? 'winner' : 'loser') : 'chance'}
              style={{ animationDelay: n * 1.8 + 's' }}
            >
              <Mark i={team} big />
              <b>{S[team].name}</b>
            </div>
          ))}
        </div>
        {show && p && (
          <p className="recap">
            {P[p.pos]} · {p.state} · {p.stars ? starText(p.stars) : t('Unrated', '評価なし')}{' '}
            {p.rank ? ' / #' + p.rank : ''}{' '}
            {i === 12 && p.yearSigned ? ' / Class of ' + p.yearSigned : ''}
          </p>
        )}
        <button className="btn gold" onClick={() => (show ? close() : set(true))}>
          {show ? t('Continue', '続ける') : t('Reveal now', '結果を見る')} <ChevronRight size={16} />
        </button>
      </div>
    </Shell>
  )
}
