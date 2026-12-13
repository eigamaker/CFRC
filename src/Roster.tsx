import { officeBudget } from './scouting'
import { onAid, payment, reserved } from './contracts'
import { useState } from 'react'
import { ArrowUpDown, ArrowRight } from 'lucide-react'
import { type Player, depth, margin, money, risk, spots, stat, you } from './engine'
import { positions as P, rules } from './schools'
import { useGame, Panel, Toggle, Meter, Person } from './ui'
import { plan, backers, breakdown } from './strategy'
import { ActButton } from './recruit'
import { date } from './dates'

const years = ['', 'FR', 'SO', 'JR', 'SR']
const yearLabel = (p: Player) => years[p.year] + (p.red ? ' · RS' : '') + (p.injury ? ' · OUT' : '')
function Budget() {
  const { g, t, go } = useGame(),
    team = you(g)
  const projected = backers(g).reduce((n, b) => n + b.amount, 0)
  return (
    <section className="panel budgetBar">
      <div>
        <small>{t('NIL available', 'NIL残額')}</small>
        <h2>
          {money(margin(g))} <small>/ {money(team.nil)}</small>
        </h2>
        <Meter n={100 * (1 - margin(g) / team.nil)} />
      </div>
      {[
        [t('Returning', '残留'), team.used],
        [t('Commitments', '内定'), team.cost],
        [t('Booster adjustment', '寄付増減'), g.boost],
        [t('Office budget left', '活動予算残額'), g.expenses],
      ].map(([key, v]) => (
        <div key={key}>
          <small>{key}</small>
          <h2>{money(+v)}</h2>
        </div>
      ))}
      <button onClick={() => go('boosters')}>
        <small>{t('Next year · boosters', '来季の寄付見込み')}</small>
        <h2>
          {money(projected)} <ArrowRight size={16} />
        </h2>
      </button>
    </section>
  )
}
export function Roster({ moneyPage = false }) {
  const { g, t, profile, ja, go } = useGame(),
    team = you(g)
  const [view, set] = useState(moneyPage ? 1 : 0)
  const [pos, select] = useState(-1)
  const [key, sort] = useState(moneyPage ? 6 : 3)
  const [dir, order] = useState(-1)
  const rooms = plan(g).filter((r) => pos === -1 || pos === r.pos)
  const groups = [
    [t('Skill positions', 'スキル'), [0, 1, 2, 3]],
    [t('O-line & D-line', '攻守ライン'), [4, 5, 6, 7]],
    [t('LB & secondary', 'LB・DB'), [8, 9, 10]],
    [t('Specialists', 'スペシャリスト'), [11, 12]],
    [t('All', 'すべて'), P.map((_, i) => i)],
  ] as const
  const [group, showGroup] = useState(0)
  const visible: readonly number[] = groups[group][1]
  const seniors = team.players.filter((p) => p.year >= 4).length
  const cols = [
    'POS',
    t('Player', '選手'),
    t('Year', '学年'),
    'OVR',
    'GP',
    'GS',
    'NIL',
    t('Stats', '成績'),
    t('Risk', '移籍リスク'),
  ]
  const roster = rooms.flatMap((r) => depth(team, r.pos))
  const rank = new Map(roster.map((p, i) => [p.id, i]))
  const value = (p: Player) =>
    [
      rank.get(p.id)!,
      p.name,
      p.year,
      p.talent,
      p.games,
      p.starts,
      p.nil,
      p.stats,
      p.year === 4 ? -1 : risk(p),
    ][key]
  const sorted = roster.sort((a, b) => (value(a) > value(b) ? dir : value(a) < value(b) ? -dir : 0))
  const choose = (i: number) => {
    order(i === key ? -dir : i < 2 ? 1 : -1)
    sort(i)
  }
  return (
    <div className="rosterPage">
      {moneyPage ? (
        <>
          <Budget />
          <small>
            {t(
              'Office funds cover scouting, travel and visits. Separate from NIL. Annual allocation',
              '活動費はスカウト・出張・訪問用。NILとは別会計。年間活動予算',
            )}{' '}
            · {money(g.officeCap ?? officeBudget(team.rating))} · {t('Violations', '違反')}{' '}
            {g.violations ?? 0}
          </small>
          <div className="commitmentsBar">
            <b>{t('Reserved NIL', '契約済みNIL')}</b>
            {[1, 2, 3, 4].map((n) => (
              <span key={n}>
                {g.year + n} <strong>{money(reserved(g, n))}</strong>
              </span>
            ))}
          </div>
        </>
      ) : (
        <section className="panel rosterCounts">
          <strong>
            {team.players.length} / {rules.limit} {t('players', '在籍')} ·{' '}
            {rules.limit - team.players.length} {t('open', '空き')}
          </strong>
          <span>
            {seniors} {t('seniors', '卒業予定')} · {team.count} {t('commits', '内定')}
          </span>
          <button className="link" onClick={() => go('staff')}>
            {g.year + 1} · {spots(g)} {t('open spots', '空き枠')} <ArrowRight size={14} />
          </button>
        </section>
      )}
      <div className="rosterTools">
        {[
          t('By position', 'ポジション別'),
          t('List', '一覧'),
          t('Four-year outlook', '4年の見通し'),
        ].map((name, i) => (
          <Toggle key={i} on={view === i} click={() => set(i)}>
            {name}
          </Toggle>
        ))}
        <button className="btn" onClick={() => go('stats', 'own')}>
          {t('Player stats', '個人成績')}
        </button>
        <select
          aria-label={t('Filter position', 'ポジション絞り込み')}
          value={pos}
          onChange={(e) => select(+e.target.value)}
        >
          <option value={-1}>{t('All positions', '全ポジション')}</option>
          {P.map((name, i) => (
            <option key={i} value={i}>
              {name}
            </option>
          ))}
        </select>
        {view !== 2 && (
          <>
            <select
              aria-label={t('Sort roster', '並び替え')}
              value={key}
              onChange={(e) => choose(+e.target.value)}
            >
              {cols.map((h, i) => (
                <option key={i} value={i}>
                  {t('Sort', '順')} · {h}
                </option>
              ))}
            </select>
            <button className="btn" onClick={() => order(-dir)} aria-label={t('Reverse order', '逆順')}>
              <ArrowUpDown size={15} />
              {dir === 1 ? '↑' : '↓'}
            </button>
          </>
        )}
      </div>
      {view !== 2 && (
        <small>
          {t('OVR is your staff’s evaluation. Retention', 'OVRはスタッフ評価。引き留め期間')} ·{' '}
          {date(g, ja, 45, true)} – {date(g, ja, 48, true)}
          {view === 0 ? ' · ' + t('Open List to renew contracts.', '契約更新は一覧から。') : ''}
        </small>
      )}
      {view === 0 ? (
        <>
          <div className="unitTabs" role="group" aria-label={t('Position groups', 'ポジショングループ')}>
            {groups.map(([label, positions], i) => (
              <button
                key={label}
                aria-pressed={pos === -1 && i === group}
                onClick={() => {
                  select(-1)
                  showGroup(i)
                }}
              >
                {label}{' '}
                <span>
                  {team.players.filter((p) => (positions as readonly number[]).includes(p.pos)).length}
                </span>
              </button>
            ))}
          </div>
          <div className="rooms" key={group + ':' + pos}>
            {rooms
              .filter((r) => pos !== -1 || visible.includes(r.pos))
              .map((r) => (
                <section key={r.pos} className="panel room">
                  <div className="briefLine">
                    <h2>
                      {P[r.pos]}{' '}
                      <small>
                        {r.current} {t('players', '在籍')}
                      </small>
                    </h2>
                    <button
                      className="link"
                      onClick={() => go(g.day ? 'portal' : 'search', ':' + P[r.pos])}
                    >
                      {t('Need', '必要')} {r.need} ↗
                    </button>
                  </div>
                  <div className="roomDetail">
                    <span>
                      {t('Target', '目標')} {r.target} · {t('Returning', '残留')} {r.current - r.seniors}{' '}
                      · {t('Commits', '内定')} {r.commits}
                    </span>
                    {r.need > 0 && <strong>{breakdown(team, r, ja)}</strong>}
                  </div>
                  {sorted
                    .filter((p) => p.pos === r.pos)
                    .map((p) => (
                      <button
                        className="roomPlayer"
                        key={p.id}
                        onClick={() => profile(p.id)}
                        title={p.name}
                      >
                        <span>
                          {p.name[0]}. {p.name.split(' ').slice(1).join(' ')}
                        </span>
                        <b className={p.year === 4 ? 'senior' : ''}>{years[p.year]}</b>
                        <strong>{p.talent}</strong>
                        <span>
                          {key === 4
                            ? p.games + ' GP'
                            : key === 5
                              ? p.starts + ' GS'
                              : key === 7
                                ? p.stats + ' ' + stat(p.pos)
                                : key === 8
                                  ? p.year === 4
                                    ? '—'
                                    : risk(p) + '%'
                                  : p.nil
                                    ? money(p.nil)
                                    : onAid(p)
                                      ? t('Aid only', '奨学金')
                                      : t('Walk-on', '奨学金なし')}
                        </span>
                        <i>{p.injury ? 'OUT' : p.retained ? '✓' : p.red ? 'RS' : ''}</i>
                      </button>
                    ))}
                </section>
              ))}
          </div>
        </>
      ) : (
        <section className="panel scroll" key={view + ':' + pos}>
          {view === 1 ? (
            <table className="dense">
              <thead>
                <tr>
                  {cols.map((h, i) => (
                    <th
                      key={i}
                      aria-sort={key === i ? (dir === 1 ? 'ascending' : 'descending') : 'none'}
                    >
                      <button onClick={() => choose(i)}>
                        {h}
                        {key === i ? (dir === 1 ? ' ↑' : ' ↓') : ''}
                      </button>
                    </th>
                  ))}
                  <th>{t('Renewal', '更新')}</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {P[p.pos]}
                      {depth(team, p.pos).indexOf(p) + 1}
                    </td>
                    <td>
                      <Person small p={p} sub={p.state} />
                    </td>
                    <td>{yearLabel(p)}</td>
                    <td>
                      <b>{p.talent}</b>
                    </td>
                    <td>{p.games}</td>
                    <td>{p.starts}</td>
                    <td>
                      {money(p.nil)}
                      {p.nil > 0 && p.deal && (
                        <small className="expires">
                          {t('Through ', '満了 ')}
                          {p.deal}
                        </small>
                      )}
                      {p.renewal !== undefined && (
                        <small className="expires">
                          {g.year + 1} · {money(p.renewal)}
                        </small>
                      )}
                    </td>
                    <td>
                      {p.stats} {stat(p.pos)}
                    </td>
                    <td>{p.year === 4 ? '—' : risk(p) + '%'}</td>
                    <td>{p.retained ? '✓' : p.year === 4 ? '—' : <ActButton a="retain" p={p} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="dense">
              <thead>
                <tr>
                  <th>POS</th>
                  <th>{t('HC target', 'HC目標')}</th>
                  {[0, 1, 2, 3].map((n) => (
                    <th key={n}>{g.year + n}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rooms.map((r) => (
                  <tr key={r.pos}>
                    <td>{P[r.pos]}</td>
                    <td>{r.target}</td>
                    {[0, 1, 2, 3].map((n) => {
                      const vals = roster
                        .filter((p) => p.pos === r.pos && p.year + n <= 4)
                        .concat(
                          n
                            ? g.pool.filter(
                                (p) => p.chosen === g.me && p.pos === r.pos && p.year + n <= 4,
                              )
                            : [],
                        )
                      return (
                        <td key={n}>
                          <b className={vals.length < r.target ? 'down' : ''}>
                            {moneyPage
                              ? money(vals.reduce((s, p) => s + payment(g, p, n), 0))
                              : vals.length}
                          </b>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  )
}
