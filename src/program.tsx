import { Coach } from './Coach'
import { useState, useEffect } from 'react'
import {
  ChevronRight,
  Clock3,
  Wallet,
  UsersRound,
  ArrowRight,
  MapPin,
  ChevronLeft,
  Mail,
  Newspaper,
  MessageCircle,
  Film,
  Trophy,
  GraduationCap,
  UserRound,
} from 'lucide-react'
import { Mark, Panel, Stars, Person, Meter, Field, Toggle, useGame, date } from './ui'
import {
  standings,
  locate,
  margin,
  spots,
  money,
  changeJob,
  hours,
  depth,
  risk,
  stat,
  you,
  type Match,
} from './engine'
import {
  states,
  schools as S,
  positions as P,
  roles,
  schemes,
  rules,
  need,
  backgrounds,
} from './schools'
import { ActButton, Board } from './recruit'
export function Messages({ compact = false, news = false, events = false }) {
  const { t, g, story, go, save } = useGame(),
    list = events ? g.history : news ? g.news : g.mail
  return (
    <Panel
      title={
        events ? (
          t('Memories', '思い出')
        ) : news ? (
          t('National headlines', '全米ヘッドライン')
        ) : (
          <>
            {t('Inbox', '受信箱')} <span className="count">{list.filter((e) => !e.read).length}</span>
          </>
        )
      }
      link={compact ? t('View all', 'すべて') : t('Mark all read', '全て既読')}
      on={
        compact
          ? () => go(news ? 'network' : 'inbox')
          : !news && !events
            ? () => {
                list.forEach((e) => (e.read = true))
                save()
              }
            : undefined
      }
    >
      {list.slice(0, compact ? 4 : 100).map((e, i) => {
        const Icon =
          (
            {
              player: MessageCircle,
              film: Film,
              coach: UserRound,
              game: Trophy,
              decision: GraduationCap,
            } as Record<string, typeof Mail>
          )[e.type] || Newspaper
        return (
          <button className={'msg ' + (e.read ? 'read' : '')} key={i} onClick={() => story(e)}>
            <span className={'disc ' + e.type}>
              <Icon size={18} />
            </span>
            <span>
              <b>
                {e.topic && e.reply === undefined && g.week === e.week && g.year === e.year ? '↩ ' : ''}
                {t(...e.title)}
              </b>
              <small>
                {!compact ? e.year + ' · W' + e.week + '  /  ' : ''}
                {t(...e.body)}
              </small>
            </span>
            {!news && !events && !e.read ? <i /> : <ChevronRight size={16} />}
          </button>
        )
      })}
      {!list.length && (
        <p className="pad">
          {t('Your first big moment will appear here.', '大切な場面がここに保存されます。')}
        </p>
      )}
    </Panel>
  )
}
export function Resources() {
  const { g, t, go } = useGame(),
    team = you(g)
  return (
    <section className="panel resources">
      <header>
        <h2>{t('Weekly Resources', '今週のリソース')}</h2>
        <span className="week">W{String(g.week).padStart(2, '0')}</span>
      </header>
      {(
        [
          [Clock3, t('Recruiting hours', '活動時間'), g.hours, g.day ? 8 : hours(g), 'board'],
          [Wallet, t('NIL budget', 'NIL予算'), margin(g), team.nil, 'money'],
          [UsersRound, t('Roster spots', '補強枠'), team.count, spots(g) + team.count, 'roster'],
        ] as const
      ).map(([Icon, label, n, total, page], i) => (
        <button className={'resource r' + i} key={label} onClick={() => go(page)}>
          <div className="row">
            <Icon size={17} />
            {label}
            <span>
              <strong>{i === 1 ? money(n) : n}</strong> /{' '}
              {i === 1 ? money(total) : total + (i === 0 ? 'h' : '')}
            </span>
          </div>
          <Meter n={(100 * n) / (total || 1)} />
        </button>
      ))}
    </section>
  )
}
export function Office() {
  const { t, g, profile, go } = useGame(),
    [slide, set] = useState(0)
  const p = g.pool[[0, 4, 1][slide]]
  const seasonal = g.week >= 27
  const latest = g.games.filter((m) => [m.a, m.b].includes(g.me) && m.home >= 0).at(-1)
  const market = g.week >= 45,
    signing = g.week === 44
  return (
    <div className="dashboard">
      <section className={'hero h' + slide}>
        {seasonal && slide === 0 ? (
          <>
            <div
              className={'picture ' + (signing ? 'tile signing' : market ? 'scene transfer' : 'scene gameday')}
            />
            <div className="shade" />
            <div className="heroText">
              <div className="kicker">
                <span />
                {market ? t('Roster planning', '編成計画') : t('RC Network', 'RCニュース')}
              </div>
              <h1>
                {signing
                  ? 'Signing Day'
                  : market
                    ? g.day
                      ? 'Transfer portal'
                      : t('Retention', '引き留め')
                    : t('Gameday', '試合結果')}
              </h1>
              <div className="meta">
                {signing
                  ? you(g).count + t(' commits', '人内定')
                  : market
                    ? money(margin(g)) + t(' available', ' 利用可能')
                    : latest
                      ? S[latest.a].name +
                        ' ' +
                        latest.home +
                        ' – ' +
                        latest.away +
                        ' ' +
                        S[latest.b].name
                      : ''}
              </div>
              <button
                className="btn gold"
                onClick={() => go(signing ? 'board' : market ? (g.day ? 'portal' : 'roster') : 'games')}
              >
                {t('View details', '詳細')}
                <ArrowRight size={16} />
              </button>
            </div>
          </>
        ) : (
          <>
            <div key={slide} className={'picture ' + ['qb', 'tile catch', 'tile linePlay'][slide]} />
            <div className="shade" />
            <div className="heroText" key={'txt' + slide}>
              <div className="kicker">
                <span /> {t('Recruit Spotlight', '注目の候補選手')}
              </div>
              <h1>{p.name}</h1>
              <div className="meta">
                <Stars n={p.stars} />
                <i />
                {P[p.pos]}
                <i />
                <MapPin size={14} />
                {p.state}
                <i />#{p.rank} {t('National', '全米')}
              </div>
              <button className="btn gold" onClick={() => profile(p.id)}>
                {t('View profile', '選手詳細')}
                <ArrowRight size={16} />
              </button>
            </div>
          </>
        )}
        <div className="dots">
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              className={slide === i ? 'active' : ''}
              aria-label={'Slide ' + (i + 1)}
              onClick={() => set(i)}
            />
          ))}
        </div>
        <div className="pager">
          {[2, 1].map((n) => (
            <button
              className="icon"
              key={n}
              aria-label={n === 2 ? 'Previous' : 'Next'}
              onClick={() => set((slide + n) % 3)}
            >
              {n === 2 ? <ChevronLeft size={17} /> : <ChevronRight size={17} />}
            </button>
          ))}
        </div>
      </section>
      <Resources />
      <Board page="office" />
      <div className="stack">
        <Messages compact />
        <section className="classCard">
          <div className="picture tile signing" />
          <div className="kicker">
            {t('Recruiting class', '獲得クラス')} · {g.year + 1}
          </div>
          <h1>
            #{you(g).count ? standings(g, true).indexOf(g.me) + 1 : '—'}{' '}
            <span>{t('National', '全米')}</span>
          </h1>
          <button className="link" onClick={() => go('world')}>
            {t('Class rankings', 'ランキング')} <ArrowRight size={16} />
          </button>
        </section>
      </div>
      <Messages compact news />
    </div>
  )
}
export function Calendar() {
  const { g, t } = useGame()
  const events = [
    [1, 'Class reveal', '新年度'],
    [11, 'Pro draft', 'プロドラフト'],
    [17, 'Official visits', '公式訪問'],
    [20, 'Summer camp', 'キャンプ'],
    [22, 'Dead period', '接触禁止'],
    [27, 'Season opener', 'シーズン開幕'],
    [40, 'Promise review', '約束を評価'],
    [42, 'Conference finals', '地区決勝'],
    [43, 'Job market', '転職市場'],
    [44, 'Signing Day', 'サイン日'],
    [45, 'Retention & playoffs', '引き留め・プレーオフ'],
    [49, 'Transfer portal', '移籍市場'],
    [51, 'Championship', '全米決勝'],
  ]
  return (
    <Panel title={g.year + ' / ' + t('Season calendar', '年間予定')}>
      <div className="scene campus" />
      <div className="pad">
        {events.map(([w, a, b]) => (
          <div key={w} className="line">
            <b>
              W{w} · {date(g, false, +w)}
            </b>
            <span>{t(String(a), String(b))}</span>
            <span className="pill">
              {+w === g.week ? t('Now', '現在') : +w > g.week ? rules.contact(+w) : '✓'}
            </span>
          </div>
        ))}
      </div>
    </Panel>
  )
}
export function Roster({ moneyPage = false }) {
  const { g, t } = useGame(),
    team = you(g)
  const [view, set] = useState(0)
  const arr = P.flatMap((_, i) => depth(team, i))
  return (
    <div className="stack">
      {moneyPage && (
        <Panel title={t('Roster budget · projected', 'ロースター予算見込み')}>
          <div className="pad">
            <h1>{money(margin(g))}</h1>
            <Meter n={100 * (1 - margin(g) / team.nil)} />
            {[
              [t('Total', '総額'), team.nil],
              [t('Returning players', '在学生'), team.used],
              [t('Verbal commitments', '内定者'), team.cost],
              [t('Booster support', '追加寄付'), g.boost],
              [t('Travel remaining', '出張経費残額'), g.expenses],
            ].map(([s, v]) => (
              <div key={s} className="line">
                {s}
                <b>{money(+v)}</b>
              </div>
            ))}
            <p>
              {t('Booster priority', '寄付者の希望')} · {locate(g, g.demand)?.name} (+10%)
            </p>
          </div>
        </Panel>
      )}
      <Panel title={moneyPage ? t('Annual contracts', '年額契約') : t('Depth chart', '戦力表')}>
        <div className="row pad">
          <Toggle on={!view} click={() => set(0)}>
            {t('Current', '現在')}
          </Toggle>
          <Toggle on={!!view} click={() => set(1)}>
            {t('Four-year outlook', '4年の見通し')}
          </Toggle>
          HC · {team.coach} / {schemes[team.scheme]}
        </div>
        <div className="scroll">
          {view ? (
            <table>
              <thead>
                <tr>
                  <th>POS</th>
                  <th>{t('Target', '目標')}</th>
                  {[0, 1, 2, 3].map((n) => (
                    <th key={n}>{g.year + n}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {P.map((pos, i) => (
                  <tr key={pos}>
                    <td>{pos}</td>
                    <td>{need[i]}</td>
                    {[0, 1, 2, 3].map((n) => {
                      const vals = arr
                        .filter((p) => p.pos === i && p.year + n <= 4)
                        .concat(
                          n
                            ? g.pool.filter((p) => p.chosen === g.me && p.pos === i && p.year + n <= 4)
                            : [],
                        )
                      return (
                        <td key={n}>
                          <b className={vals.length < need[i] ? 'down' : ''}>
                            {moneyPage ? money(vals.reduce((s, p) => s + p.nil, 0)) : vals.length}
                          </b>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  {[
                    'POS',
                    t('Player', '選手'),
                    'OVR',
                    'GP',
                    'GS',
                    t('Stats', '成績'),
                    'NIL',
                    t('Risk', '移籍リスク'),
                    '',
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {arr.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {P[p.pos]}
                      {depth(team, p.pos).indexOf(p) + 1}
                    </td>
                    <td>
                      <Person
                        small
                        p={p}
                        sub={
                          ['', 'FR', 'SO', 'JR', 'SR'][p.year] +
                          (p.red ? ' · RS' : '') +
                          (p.injury ? ' · OUT' : '')
                        }
                      />
                    </td>
                    <td>{p.talent}</td>
                    <td>{p.games}</td>
                    <td>{p.starts}</td>
                    <td>
                      {p.stats} {stat(p.pos)}
                    </td>
                    <td>{money(p.nil)}</td>
                    <td>{p.year === 4 ? '—' : risk(p) + '%'}</td>
                    <td>{p.retained ? '✓' : <ActButton a="retain" p={p} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Panel>
    </div>
  )
}
export function Games() {
  const { g, t } = useGame(),
    [m, set] = useState<Match>(),
    [live, watch] = useState(false),
    [step, tick] = useState(0)
  const team = you(g),
    matches = g.games.filter((m) => [m.a, m.b].includes(g.me))
  const p = m?.key ? locate(g, m.key) : undefined
  const [playing, play] = useState(false)
  const drives = m?.drives || []
  const shown = drives.slice(0, step),
    last = shown.at(-1)
  const total = (side: number) => shown.reduce((n, d) => n + (d.side === side ? d.pts : 0), 0)
  useEffect(() => {
    if (!m || !live || !playing || step >= drives.length) return
    const timer = setTimeout(() => tick(step + 1), 900)
    return () => clearTimeout(timer)
  }, [step, m, live, playing])

  return (
    <Panel title={t('Schedule', '試合日程') + ' · ' + team.wins + '–' + team.loss}>
      <div className="scene gameday" />
      <div className="pad">
        {matches.map((m) => (
          <button
            key={m.week}
            className="choice"
            disabled={m.home < 0}
            onClick={() => {
              set(m)
              watch(false)
              play(false)
              tick(0)
            }}
          >
            <b>W{m.week}</b>
            <span>
              {S[m.a].name} vs {S[m.b].name}
            </span>
            {m.home < 0 ? '—' : m.home + ' : ' + m.away + '  ▶'}
          </button>
        ))}
      </div>
      {m && (
        <div className="dimmer" onClick={() => set(undefined)}>
          <section className="dialog wide pad" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <Toggle on={!live} click={() => watch(false)}>
                {t('Highlights', 'ハイライト')}
              </Toggle>
              <Toggle
                on={live}
                click={() => {
                  watch(true)
                  play(true)
                }}
              >
                {t('Drive tracker', '試合経過')}
              </Toggle>
              <button className="btn" onClick={() => set(undefined)}>
                {t('Close', '閉じる')}
              </button>
            </div>
            <h2>
              {S[m.a].name} {live ? total(m.a) : m.home} – {live ? total(m.b) : m.away} {S[m.b].name}
            </h2>
            {live ? (
              <>
                <div className="scene gameday" />
                <h3>
                  {last
                    ? (last.q > 4 ? 'OT' : 'Q' + last.q) +
                      ' / ' +
                      S[last.side].name +
                      ' · ' +
                      last.yards +
                      ' YDS · ' +
                      (last.pts === 7 ? 'TOUCHDOWN' : last.pts === 3 ? 'FIELD GOAL' : 'PUNT')
                    : 'Kickoff'}
                </h3>
                <Meter n={(100 * step) / drives.length} />
                <p />
                <div className="row">
                  <button
                    className="btn primary"
                    onClick={() => {
                      if (step >= drives.length) {
                        tick(0)
                        play(true)
                      } else play(!playing)
                    }}
                  >
                    {step >= drives.length
                      ? t('Replay', '再生')
                      : playing
                        ? t('Pause', '停止')
                        : t('Resume', '再開')}
                  </button>
                  <button className="btn" onClick={() => tick(Math.min(step + 1, drives.length))}>
                    {t('Next drive', '次の攻撃')}
                  </button>
                </div>
              </>
            ) : (
              <>
                <Field match p={p} />
                {p && (
                  <div className="line">
                    {t('Featured player', '注目選手')} · {p.name} / {P[p.pos]}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </Panel>
  )
}
export function World() {
  const { g, t } = useGame(),
    [classes, toggle] = useState(true),
    [q, set] = useState('')
  return (
    <Panel title={t('National rankings', '全米ランキング')}>
      <div className="row pad">
        <Toggle on={classes} click={() => toggle(true)}>
          {t('Recruiting', 'リクルート')}
        </Toggle>
        <Toggle on={!classes} click={() => toggle(false)}>
          {t('Teams', 'チーム')}
        </Toggle>
        <input
          placeholder={t('Search schools', '大学検索')}
          value={q}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                '#',
                t('Program', '大学'),
                t('Conference', '地区'),
                'W–L',
                t('Commits', '内定数'),
                t('Points', '得点'),
                'NIL',
                'HC',
              ].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {standings(g, classes).map((i, j) => {
              const s = S[i],
                a = g.teams[i]
              return (
                s.name.toLowerCase().includes(q.toLowerCase()) && (
                  <tr key={i} className={g.me === i ? 'highlight' : ''}>
                    <td>{j + 1}</td>
                    <td>
                      <span className="row">
                        <Mark i={i} />
                        <b>{s.name}</b>
                      </span>
                    </td>
                    <td>{s.conf}</td>
                    <td>
                      {a.wins}–{a.loss}
                    </td>
                    <td>{a.count}</td>
                    <td>{a.points}</td>
                    <td>{money(a.nil)}</td>
                    <td>{a.coach}</td>
                  </tr>
                )
              )
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}
export function Career() {
  const { g, t, save, open } = useGame()
  return (
    <div className="stack">
      <Panel
        title={t('Career profile', 'キャリア')}
        link={t('New career', '新規開始')}
        on={() => open('new')}
      >
        <div className="bio">
          <Coach game={g} size={88} />
          <div>
            <h1>{g.name}</h1>
            {roles[g.level]} · {S[g.me].name}
            <p>
              {g.home} / {S[g.alma].name} · {backgrounds[g.bg]}
            </p>
          </div>
        </div>
        <div className="pad">
          {[t('Reputation', '評判'), t('Integrity', '信頼')].map((s, i) => (
            <div key={i}>
              <h3>
                {s} · {i ? g.trust : g.rep}
              </h3>
              <Meter n={i ? g.trust : g.rep} />
            </div>
          ))}
          <p>
            XP · {g.xp} / {t('Next promotion at reputation', '次の昇進に必要な評判')}{' '}
            {g.level === 0 ? 55 : g.level === 1 ? 85 : '—'}
          </p>
          <Toggle
            on={g.auto}
            click={() => {
              g.auto = !g.auto
              save()
            }}
          >
            {t('Delegate routine contacts & film', '連絡・映像分析を委任')}
          </Toggle>
          <p>
            {t('Staff regions', '担当エリア')} · {g.staff.join(' ') || '—'} ({g.staff.length}/{g.level})
          </p>
          {g.level > g.staff.length && (
            <select
              defaultValue=""
              onChange={(e) => {
                g.staff.push(e.target.value)
                save()
              }}
            >
              <option disabled value="">
                {t('Assign a scout', 'スタッフ配置')}
              </option>
              {states
                .filter((s) => !g.staff.includes(s))
                .map((s) => (
                  <option key={s}>{s}</option>
                ))}
            </select>
          )}
        </div>
      </Panel>
      <Panel title={t('Job offers', '転職オファー')}>
        <div className="pad">
          {g.jobs.length
            ? g.jobs.map((i) => (
                <div className="line" key={i}>
                  <Mark i={i} />
                  {S[i].name} · {money(g.teams[i].nil)}{' '}
                  <button
                    className="btn primary"
                    onClick={() => {
                      if (
                        confirm(
                          t(
                            'Change schools and release open offers?',
                            '転職して未成立のオファーを解除しますか？',
                          ),
                        )
                      ) {
                        changeJob(g, i)
                        save()
                      }
                    }}
                  >
                    {t('Accept job', '転職')}
                  </button>
                </div>
              ))
            : t('The coaching carousel begins in week 43.', '第43週からコーチ人事が始まります。')}
        </div>
      </Panel>
    </div>
  )
}
export function Album() {
  const { g, t } = useGame(),
    [q, set] = useState('')
  const a = [...g.archive, ...g.draft, ...g.teams.flatMap((team) => team.players), ...g.pool]
    .filter(
      (p) =>
        (p.yearSigned || g.starred.includes(p.id) || p.chosen === g.me) &&
        p.name.toLowerCase().includes(q.toLowerCase()),
    )
    .reverse()
  return (
    <div className="stack">
      <Panel title={t('My recruits & watchlist', '獲得選手・追跡リスト')}>
        <div className="pad">
          <input
            value={q}
            onChange={(e) => set(e.target.value)}
            placeholder={t('Search by name', '名前で検索')}
          />
          <div className="gallery">
            {a.map((p) => (
              <article key={p.id}>
                <Person p={p} />
                <p>
                  {p.yearSigned || ''} {p.school >= 0 ? S[p.school].name : ''}
                </p>
                <Stars n={p.stars} />
                {p.draft ? ' · #' + p.draft : ''}
              </article>
            ))}
          </div>
          {!a.length &&
            t(
              'Follow players from their profiles or secure your first commitment.',
              '選手の詳細から追跡するか、内定を獲得しよう。',
            )}
        </div>
      </Panel>
      <Messages events />
    </div>
  )
}
