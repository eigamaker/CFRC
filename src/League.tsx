import { useState } from 'react'
import {
  categories,
  categoryIncludes,
  nationalRanks,
  seasonRows,
  columns,
  draftBoard,
  metricGroup,
  line,
  prepSeason,
  type Metric,
  type RecordLine,
} from './stats'
import { type Player, proCities } from './engine'
import { positions as P, schools as S } from './schools'
import { useGame, Panel, Person, Toggle } from './ui'
import { date } from './dates'

export function PlayerStats({ p }: { p: Player }) {
  const { g, t } = useGame()
  const graduate = p.year === 4 && !g.teams[p.school]?.players.some((q) => q.id === p.id)
  const season = graduate
    ? g.draft.some((q) => q.id === p.id)
      ? g.year - 1
      : (p.proSeason ?? g.year) - 1
    : g.year
  function row(name: string, r: RecordLine, year?: number) {
    const groups = new Map<number, ReturnType<typeof seasonRows>>()
    function rankOf(k: Metric) {
      if (!year || !r.games || !r.box[k]) return
      const group = metricGroup(k)
      const rows = groups.get(group) ?? seasonRows(g, year, group)
      groups.set(group, rows)
      if (rows.some((q) => q.p.id === p.id)) return nationalRanks(rows, k).get(r.box[k])
    }
    const keys: Metric[] = [...columns(p.pos)]
    for (const metric of Object.keys(r.box) as Metric[]) if (!keys.includes(metric)) keys.push(metric)
    if (p.pos === 0 && !keys.includes('Carries')) keys.push('Carries')
    return (
      <section className="statCard">
        <h3>
          {name} · {r.games} GP · {r.starts} GS
        </h3>
        <div className="statCells">
          {keys.map((k) => {
            const n = r.box[k] ?? 0
            const rank = rankOf(k)
            return (
              <div key={k}>
                <small>{k}</small>
                <b>{n}</b>
                {rank && (
                  <small className="leadStat">
                    {t('Natl. #', '全米 ')}
                    {rank}
                  </small>
                )}
              </div>
            )
          })}
          {p.pos === 0 && (
            <div>
              <small>CMP %</small>
              <b>{r.box.Att ? (((r.box.Cmp ?? 0) * 100) / r.box.Att).toFixed(1) : '—'}</b>
            </div>
          )}
          {p.pos === 12 && (
            <div>
              <small>AVG</small>
              <b>{r.box.Punts ? ((r.box['Punt Yds'] ?? 0) / r.box.Punts).toFixed(1) : '—'}</b>
            </div>
          )}
        </div>
      </section>
    )
  }
  return (
    <>
      {!p.year
        ? row(t('High school · Last season', '高校 · 前シーズン'), prepSeason(p, g.seed))
        : row(season + ' · ' + (S[p.school]?.name ?? S[p.old!]?.name ?? ''), line(p), season)}
      {p.previous && row(season - 1 + ' · ' + S[p.previous.school]?.name, p.previous, season - 1)}
      {!p.year && (
        <p>
          {t(
            'Prep production reflects high school competition. Scout to estimate college readiness and potential.',
            '高校での実績です。大学での即戦力評価と将来性はスカウトで確認できます。',
          )}
        </p>
      )}
      {p.draft !== undefined && (
        <p>NFL · {p.draft ? '#' + p.draft + ' · ' + p.proTeam : t('Undrafted', '指名外')}</p>
      )}
    </>
  )
}

export function Leaders({ mine = false }: { mine?: boolean }) {
  const { g, t, go } = useGame()
  const [local, setLocal] = useState(mine),
    [previous, setPrevious] = useState(g.week < 27),
    [group, change] = useState(0),
    [pos, filter] = useState(-1),
    [metric, sort] = useState<Metric>('Pass Yds'),
    [count, more] = useState(80)
  const cols: readonly Metric[] = categories[group][2]
  const rows = seasonRows(g, g.year - Number(previous), group, pos)
  const ranks = nationalRanks(rows, metric)
  const players = rows.filter(({ r }) => (local ? r.school === g.me : r.games > 0))
  const value = (r: RecordLine) => r.box[metric] ?? 0
  players.sort((a, b) => value(b.r) - value(a.r) || b.r.games - a.r.games || a.p.id - b.p.id)
  return (
    <Panel
      cls="league"
      title={
        g.year -
        Number(previous) +
        ' · ' +
        (local ? S[g.me].name : t('National leaders', '全米個人成績'))
      }
      link="NFL Draft"
      on={() => go('draft')}
    >
      <div className="leagueBar row">
        <Toggle on={!local} click={() => setLocal(false)}>
          {t('National', '全米')}
        </Toggle>
        <Toggle on={local} click={() => setLocal(true)}>
          {t('My school', '自校')}
        </Toggle>
        <select aria-label="Season" value={+previous} onChange={(e) => setPrevious(!!+e.target.value)}>
          <option value={0}>{g.year}</option>
          <option value={1}>{g.year - 1}</option>
        </select>
        <select
          aria-label="Category"
          value={group}
          onChange={(e) => {
            const i = +e.target.value
            change(i)
            sort(categories[i][2][0])
            filter(-1)
            more(80)
          }}
        >
          {categories.map(([en, ja], i) => (
            <option key={en} value={i}>
              {t(en, ja)}
            </option>
          ))}
        </select>
        <select aria-label="Position" value={pos} onChange={(e) => filter(+e.target.value)}>
          <option value={-1}>{t('All positions', '全ポジション')}</option>
          {P.map(
            (v, i) =>
              categoryIncludes(group, i) && (
                <option key={i} value={i}>
                  {v}
                </option>
              ),
          )}
        </select>
        <small>{t('Select a column to rank', '列名で順位を切替')}</small>
      </div>
      <div className="scroll" key={[group, metric, pos, local, previous].join('/')}>
        <table>
          <thead>
            <tr>
              <th>{t('Natl. #', '全米順位')}</th>
              <th>{t('Player', '選手')}</th>
              <th>{t('School', '大学')}</th>
              <th>GP</th>
              <th>GS</th>
              {cols.map((c) => (
                <th key={c}>
                  <button className={c === metric ? 'leadStat' : ''} onClick={() => sort(c)}>
                    {c} {c === metric ? '↓' : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {players.slice(0, count).map(({ p, r }) => (
              <tr key={p.id} className={r.school === g.me ? 'highlight' : ''}>
                <td>{r.games ? (ranks.get(value(r)) ?? '—') : '—'}</td>
                <td>
                  <Person p={p} sub={P[p.pos]} />
                </td>
                <td>{S[r.school].name}</td>
                <td>{r.games}</td>
                <td>{r.starts}</td>
                {cols.map((c) => (
                  <td className={c === metric ? 'leadStat' : ''} key={c}>
                    {r.box[c] ?? 0}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!players.length && (
          <p className="pad">
            {t(
              'No games recorded. Try the previous season or a different position.',
              '試合記録がありません。前シーズンまたは別ポジションを選んでください。',
            )}
          </p>
        )}
        {players.length > count && (
          <button className="btn loadMore" onClick={() => more(count + 80)}>
            {t('Show more', 'さらに表示')} · {count} / {players.length}
          </button>
        )}
      </div>
    </Panel>
  )
}

export function Draft() {
  const { g, t, ja, go } = useGame()
  const [view, select] = useState<'mock' | 'results'>('mock'),
    [pos, setPos] = useState(-1),
    [mine, local] = useState(false),
    [round, filter] = useState(0)
  const mock = view === 'mock',
    year = mock ? g.year + Number(!g.draft.length) : (g.draftYear ?? g.year)
  const pool = g.draft.length
    ? g.draft
    : g.teams.flatMap((team) => team.players.filter((p) => p.year === 4))
  const picks = mock ? draftBoard(g, pool, year) : (g.results ?? [])
  const rows = picks
    .slice(0, 224)
    .map((p, i) => ({ p, i }))
    .filter(
      ({ p, i }) =>
        (pos === -1 || p.pos === pos) &&
        (!mine || p.school === g.me) &&
        (!round || Math.floor(i / 32) + 1 === round),
    )
  return (
    <Panel
      cls="league"
      title={year + ' NFL Draft · ' + date({ ...g, year }, ja, 11)}
      link={t('Player stats', '個人成績')}
      on={() => go('stats')}
    >
      <div className="leagueBar row">
        <Toggle on={mock} click={() => select('mock')}>
          {t('Mock draft', '指名予想')}
        </Toggle>
        <Toggle on={!mock} click={() => select('results')}>
          {t('Results', '指名結果')}
        </Toggle>
        <Toggle on={mine} click={() => local(!mine)}>
          {t('My school', '自校')}
        </Toggle>
        <select aria-label="Round" value={round} onChange={(e) => filter(+e.target.value)}>
          <option value={0}>{t('All rounds', '全巡')}</option>
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <option key={i} value={i}>
              Round {i}
            </option>
          ))}
        </select>
        <select aria-label="Position" value={pos} onChange={(e) => setPos(+e.target.value)}>
          <option value={-1}>{t('All positions', '全ポジション')}</option>
          {P.map((v, i) => (
            <option key={i} value={i}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <p className="leagueNote">
        {mock
          ? t(
              'Projected from OVR, starts, production and position value. Picks change during the season.',
              '能力・先発数・成績・ポジション価値を反映。シーズン中に予想が変動します。',
            )
          : t(
              'Compare the final mock with the actual selections.',
              '最終予想と指名結果を比較できます。',
            )}
      </p>
      <div className="scroll" key={[view, mine, round, pos].join('/')}>
        <table>
          <thead>
            <tr>
              <th>Pick</th>
              <th>Rd</th>
              <th>Pro team</th>
              <th>{t('Player', '選手')}</th>
              <th>{t('School', '大学')}</th>
              <th>OVR</th>
              <th>GS</th>
              <th>{t('Production', '成績')}</th>
              {!mock && <th>Mock</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ p, i }) => (
              <tr key={p.id} className={p.school === g.me ? 'highlight' : ''}>
                <td className="leadStat">#{i + 1}</td>
                <td>{Math.floor(i / 32) + 1}</td>
                <td>{mock ? proCities[(i + year) % 32] : p.proTeam}</td>
                <td>
                  <Person p={p} sub={P[p.pos]} />
                </td>
                <td>{S[p.school].name}</td>
                <td>{p.talent}</td>
                <td>{p.starts}</td>
                <td>
                  {p.stats} {columns(p.pos)[0]}
                </td>
                {!mock && <td>{p.mockPick ? '#' + p.mockPick : '—'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <p className="pad">
            {!mock && !g.results
              ? t('Results appear on draft day.', 'ドラフト当日に公開。')
              : t('No matching picks.', '該当する指名なし。')}
          </p>
        )}
      </div>
    </Panel>
  )
}
