import { RecruiterTable, Development } from './RecruiterDesk'
import { recruiters } from './recruiter'
import { OfficeBrief } from './Staff'
import { headlines } from './strategy'
import { Face } from './ui'
export { Roster } from './Roster'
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
import { standings, locate, margin, spots, money, changeJob, hours, you, type Match } from './engine'
import { states, schools as S, positions as P, roles, rules, backgrounds } from './schools'
import { Board } from './recruit'
export function Messages({ compact = false, news = false, events = false }) {
  const { t, g, story, go, save, ja } = useGame(),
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
                {!compact ? date(e, ja) + '  /  ' : ''}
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
  const { g, t, go, ja } = useGame(),
    team = you(g)
  return (
    <section className="panel resources">
      <header>
        <h2>{t('Weekly Resources', '今週のリソース')}</h2>
        <span className="week">{date(g, ja, undefined, true)}</span>
      </header>
      {(
        [
          [Clock3, t('Recruiting hours', '活動時間'), g.hours, g.day ? 8 : hours(g), 'board'],
          [Wallet, t('NIL budget', 'NIL予算'), margin(g), team.nil, 'money'],
          [UsersRound, t('Roster', '在籍'), team.players.length, rules.limit, 'roster'],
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
          {i === 2 && (
            <small className="openRoom">
              {rules.limit - team.players.length} {t('open now', '空き')} · {g.year + 1} · {spots(g)}{' '}
              {t('open', '空き')}
            </small>
          )}
        </button>
      ))}
    </section>
  )
}
export function Office() {
  const { t, g, profile, go, ja } = useGame(),
    [slide, set] = useState(0)
  const [desk, setDesk] = useState('staff')
  const deskTabs = [
    ['staff', t('Staff', 'コーチ')],
    ['boosters', t('Boosters', '寄付者')],
    ['targets', t('Board', 'ボード')],
    ['mail', t('Inbox', '受信箱')],
  ]
  const seasonalOffset = g.week >= 27 ? 1 : 0
  const p = headlines(g)[Math.max(0, slide - seasonalOffset)]
  const decided = p.chosen >= 0
  const imminent = !decided && p.due > g.week && p.due <= g.week + 2
  const seasonal = g.week >= 27
  const latest = g.games.filter((m) => [m.a, m.b].includes(g.me) && m.home >= 0).at(-1)
  const market = g.week >= 45,
    signing = g.week === 44
  return (
    <div className="dashboard" data-desk={desk}>
      <section className={'hero h' + slide}>
        {seasonal && slide === 0 ? (
          <>
            <div
              className={
                'picture ' + (signing ? 'tile signing' : market ? 'scene transfer' : 'scene gameday')
              }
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
                onClick={() =>
                  go(signing ? 'board' : market ? (g.day ? 'portal' : 'roster') : 'calendar')
                }
              >
                {t('View details', '詳細')}
                <ArrowRight size={16} />
              </button>
            </div>
          </>
        ) : (
          <>
            <div key={p.id} className="picture nationalArt">
              <span>#{p.rank}</span>
              <Face n={p.face} id={p.id} size={280} />
            </div>
            <div className="heroText" key={'txt' + slide}>
              <div className="kicker">
                <span />{' '}
                {decided
                  ? t('Commitment news', '内定ニュース')
                  : imminent
                    ? t('Decision watch', '発表直前')
                    : t('National spotlight', '全米注目選手')}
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
              <div className="headlineSub">
                {decided
                  ? t('Committed to ', '内定先 · ') + S[p.chosen].name
                  : p.due > g.week
                    ? t('Decision · ', '発表予定 · ') + date(g, ja, p.due)
                    : t('Unsigned', '未契約')}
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
      <div className="deskTabs" role="group" aria-label={t('Office panels', 'オフィスの表示')}>
        {deskTabs.map(([key, label]) => (
          <button key={key} aria-pressed={key === desk} onClick={() => setDesk(key)}>
            {label}
          </button>
        ))}
      </div>
      <OfficeBrief />
      {g.board.length ? (
        <Board page="office" />
      ) : (
        <Panel
          title={t('Big Board', 'ボード')}
          link={t('Find prospects', '候補検索')}
          on={() => go('search')}
        >
          <div className="emptyBoard">
            <b>{t('Your board is empty.', 'まだ選手を登録していません。')}</b>
            <p>
              {t(
                'Bookmark prospects or review the highlight reels in your inbox.',
                '候補一覧から選手を登録するか、届いたリールを分析しましょう。',
              )}
            </p>
            <button className="btn primary" onClick={() => go('film')}>
              {t('Film Room', '映像室')} <ArrowRight size={14} />
            </button>
          </div>
        </Panel>
      )}
      <div className="stack officeFeed">
        <Messages compact />
        <section className="classCard">
          <div className="picture tile signing" />
          <div className="kicker">
            {t('Recruiting class', '獲得クラス')} · {g.year + 1}
          </div>
          <h1>
            #{recruiters(g).find((r) => r.school === g.me)?.rank || '—'}{' '}
            <span>{t('National', '全米')}</span>
          </h1>
          <button className="link" onClick={() => go('world')}>
            {t('Class rankings', 'ランキング')} <ArrowRight size={16} />
          </button>
        </section>
      </div>
      <button className="wire" onClick={() => go('network')}>
        <strong>{t('National Network', '全米ニュース')}</strong>
        <span>
          {g.news.length
            ? t(...g.news[0].title)
            : t('Class of ', '全米ランキング · ') +
              (g.year + 1) +
              '  /  #1 ' +
              g.pool.find((player) => player.rank === 1)?.name}
        </span>
        <ArrowRight size={16} />
      </button>
    </div>
  )
}
export function Calendar() {
  const { g, t, ja } = useGame()
  const events: [number, string, string][] = [
    [1, 'Class reveal', '新年度'],
    [8, 'Evaluation begins', '評価開始'],
    [11, 'Pro draft', 'プロドラフト'],
    [17, 'Official visits', '公式訪問'],
    [20, 'Summer camp', 'キャンプ'],
    [22, 'Dead period', '接触禁止'],
    [26, 'Contact resumes & donor review', '接触再開・寄付見直し'],
    [27, 'Season opener', 'シーズン開幕'],
    [40, 'Promise review', '約束を評価'],
    [41, 'Last official visits', '最終公式訪問'],
    [42, 'Conference finals', '地区決勝'],
    [44, 'Signing Day', 'サイン日'],
    [45, 'Retention & playoffs', '引き留め・プレーオフ'],
    [48, 'Last renewals', '契約更新期限'],
    [49, 'Transfer portal', '移籍市場'],
    [50, 'Recruiter awards & job market', '移籍終了・担当者表彰・転職市場'],
    [51, 'Championship', '全米決勝'],
  ]
  const next = events.find(([w]) => w > g.week)
  const [w, en, jp] = next || events[0]
  const upcoming = events.filter(([w]) => w >= g.week)
  const past = events.filter(([w]) => w < g.week)
  const lines = (list: typeof events) =>
    list.map(([w, a, b]) => (
      <div key={w} className={'calendarRow ' + (w === g.week ? 'picked' : '')}>
        <b>
          {date(g, ja, w)}
          {w === 49 && ' – ' + date(g, ja, w, true, 10)}
        </b>
        <span>{t(a, b)}</span>
        <small>
          {w === g.week
            ? t('Now', '現在')
            : w < g.week
              ? '✓'
              : t(
                  rules.contact(w),
                  { Contact: '接触', Dead: '禁止', Quiet: '静穏', Evaluation: '評価' }[rules.contact(w)],
                )}
        </small>
      </div>
    ))
  return (
    <div className="stack">
      <section className="briefBanner milestone">
        <div>
          <small>{t('Today', '現在')}</small>
          <h2>{date(g, ja)}</h2>
        </div>
        <ArrowRight size={20} />
        <div>
          <small>{t('Next milestone', '次のイベント')}</small>
          <h2>
            {date(next ? g : { ...g, year: g.year + 1 }, ja, w)} · {t(en, jp)}
          </h2>
        </div>
      </section>
      <div className="calendarSplit">
        <Panel title={g.year + ' / ' + t('Season calendar', '年間予定')}>
          {lines(upcoming)}
          {!!past.length && (
            <details className="past">
              <summary>
                {t('Past events', '終了したイベント')} · {past.length}
              </summary>
              {lines(past)}
            </details>
          )}
        </Panel>
        <Games />
      </div>
    </div>
  )
}
function Games() {
  const { g, t, ja } = useGame(),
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
    <Panel title={t('Gameday', '試合日程') + ' · ' + team.wins + '–' + team.loss}>
      <div className="schedule">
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
            <b>{date(g, ja, m.week, true)}</b>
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
                <Field p={p} />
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
export function World({ initial = false }: { initial?: boolean }) {
  const { g, t } = useGame(),
    [tab, toggle] = useState(initial ? 1 : 0),
    [q, set] = useState('')
  return (
    <Panel title={t('National rankings', '全米ランキング')}>
      <div className="row pad">
        <Toggle on={tab === 0} click={() => toggle(0)}>
          {t('Recruiting', 'リクルート')}
        </Toggle>
        <Toggle on={tab === 1} click={() => toggle(1)}>
          {t('Recruiters', '担当者')}
        </Toggle>
        <Toggle on={tab === 2} click={() => toggle(2)}>
          {t('Teams', 'チーム')}
        </Toggle>
        <input
          placeholder={t('Search schools', '大学検索')}
          value={q}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      {tab !== 2 ? (
        <RecruiterTable query={q} individual={tab === 1} />
      ) : (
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
                  t('Rating', '評価'),
                  'NIL',
                  'HC',
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {standings(g).map((i, j) => {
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
                      <td>{a.rating}</td>
                      <td>{money(a.nil)}</td>
                      <td>{a.coach}</td>
                    </tr>
                  )
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  )
}
export function Career() {
  const { g, t, save, open, ja } = useGame()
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
      <Panel cls="careerGrowth" title={t('Development & offers', '成長と転職')}>
        <div className="careerScroll">
          <Development />
          <div className="pad">
            <h3>{t('Job offers', '転職オファー')}</h3>
            {g.nextJob !== undefined ? (
              <strong>
                {t('Starting next season · ', '来季から着任 · ')}
                {S[g.nextJob].name}
              </strong>
            ) : g.jobs.length ? (
              g.jobs.map((i) => (
                <div className="line" key={i}>
                  <Mark i={i} />
                  {S[i].name} · {money(g.teams[i].nil)}{' '}
                  <button
                    className="btn primary"
                    onClick={() => {
                      if (
                        confirm(
                          t(
                            g.fired ? 'Join this school now?' : 'Accept this job for next season?',
                            g.fired ? 'この学校に就職しますか？' : '来季からこの学校に着任しますか？',
                          ),
                        )
                      ) {
                        if (g.fired) changeJob(g, i)
                        else g.nextJob = i
                        save()
                      }
                    }}
                  >
                    {t('Accept job', '転職')}
                  </button>
                </div>
              ))
            ) : g.week >= 50 ? (
              t('No offers this season', '今季のオファーはありません')
            ) : (
              t('Job market opens · ', 'コーチ人事開始 · ') + date(g, ja, 50)
            )}
          </div>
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
