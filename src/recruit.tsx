import { evaluator, hasProjection, observedInPerson } from './scouting'
import { PlayerStats } from './League'
import { Needs } from './Staff'
import { filmComparison, potentialRange } from './stats'
import {
  dealBreaker,
  batchPlan,
  runBatch,
  priorityOrder,
  movePriority,
  setHold,
  benefits,
  respondToFamily,
} from './engine'
import {
  offerState,
  hasOffer,
  eligibleYears,
  minRenewal,
  onAid,
  renewalCost,
  reserved,
  payment,
} from './contracts'
import { date, deadline } from './dates'
import { plan, fillsNeed, playerStyle, breakdown, lead } from './strategy'
import { ability, risk, rate } from './engine'
import { useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  ArrowDownRight,
  ArrowDownUp,
  Check,
  Plus,
  Bookmark,
  Search,
  ChevronLeft,
  ChevronRight,
  Star,
} from 'lucide-react'
import {
  actions,
  act,
  time,
  locked,
  forecast,
  raiseNeeded,
  margin,
  spots,
  bids,
  money,
  fit,
  range,
  stat,
  you,
  locate,
  type Player,
  type Act,
  type Game,
} from './engine'
import { schools as S, positions as P, states, motives } from './schools'
import { Face, Shell, Panel, Stars, Person, Mark, Badge, Meter, useGame, type View } from './ui'
export function Interest({ p }: { p: Player }) {
  return (
    <div className="interest">
      <Meter n={p.interest} />
      <b>{p.interest}%</b>
      {p.trend < 0 ? (
        <ArrowDownRight className="down" />
      ) : (
        <ArrowUpRight style={{ opacity: p.trend === 0 ? 0 : 1 }} />
      )}
    </div>
  )
}
export function Board({ page, filter = '' }: { page: string; filter?: string }) {
  const { g, t, open, profile, save, go, ja } = useGame()
  const rooms = plan(g)
  const matches = (p: Player) => fillsNeed(you(g), p, rooms[p.pos])
  const compact = page === 'office',
    board = page === 'board' || compact,
    portal = page === 'portal',
    visits = page === 'visits'
  const [st, setSt] = useState(filter.split(':')[0]),
    [pos, setPos] = useState(filter.split(':')[1] || ''),
    [matchOnly, setMatchOnly] = useState(false),
    [min, setMin] = useState(0),
    [q, setQ] = useState(''),
    [sorting, sort] = useState(board ? '' : 'Rank'),
    [dir, setDir] = useState(1),
    [index, setIndex] = useState(0),
    [sel, select] = useState<number[]>([]),
    [status, setStatus] = useState(''),
    [drag, grab] = useState(0),
    [comparison, compare] = useState(false)
  const map = new Map(g.pool.map((p) => [p.id, p]))
  const pool = board || visits ? g.board.map((id) => map.get(id)!).filter(Boolean) : g.pool
  const filtered = pool.filter(
    (p) =>
      (!portal || p.portal) &&
      (board || portal || visits || !p.portal) &&
      (!visits || p.chosen < 0) &&
      (!st || st === p.state) &&
      (!pos || pos === P[p.pos]) &&
      (!matchOnly || matches(p)) &&
      p.stars >= min &&
      p.name.toLowerCase().includes(q.toLowerCase()) &&
      (!status ||
        (status === 'hold' || status === 'live'
          ? offerState(g, p) === status
          : status === 'open'
            ? p.chosen < 0 &&
              p.blockedBy !== g.me &&
              (p.portal ? g.day > 0 && p.due > g.day : g.week < 44 && p.due > g.week)
            : status === 'flip'
              ? p.chosen >= 0 && p.chosen !== g.me && p.blockedBy !== g.me && !p.portal && g.week < 44
              : status === 'won'
                ? p.chosen === g.me
                : p.offer >= 0)),
  )
  const value = (p: Player): string | number =>
    ({
      Player: p.name,
      POS: p.pos,
      Rank: p.rank,
      State: p.state,
      Rating: p.stars,
      Interest: p.interest,
      Fit: sorting === 'Fit' ? fit(you(g), p.pos, p) : 0,
      NIL: p.ask,
      Due: p.portal ? 49 + p.due / 10 : p.due,
      Scout: p.scout,
    })[sorting] ?? 0
  if (sorting) {
    const keys = new Map(filtered.map((p) => [p.id, value(p)]))
    filtered.sort((a, b) => {
      const left = keys.get(a.id)!,
        right = keys.get(b.id)!
      return left > right ? dir : left < right ? -dir : 0
    })
  }
  const from = Math.min(index, Math.max(0, Math.floor((filtered.length - 1) / 40) * 40))
  const rows = filtered.slice(from, from + (compact ? 6 : 40))
  function th(key: string, ja: string) {
    return (
      <th>
        <button
          onClick={() => {
            if (compact) {
              go('board')
              return
            }
            sort(key)
            setDir(
              sorting === key ? -dir : ['Interest', 'Rating', 'Fit', 'Scout'].includes(key) ? -1 : 1,
            )
          }}
        >
          {t(key, ja)}{' '}
          {!compact && (key === sorting ? dir === 1 ? '↑' : '↓' : <ArrowDownUp size={10} />)}
        </button>
      </th>
    )
  }
  const orders = page === 'board' ? priorityOrder(g) : new Map<number, number[]>()
  const picked = sel.map((n) => map.get(n)!).filter(Boolean)
  const scouting = batchPlan(g, picked, 'scout'),
    reels = batchPlan(g, picked, 'film'),
    messages = batchPlan(g, picked, 'message')
  function batch(a: 'scout' | 'film' | 'message' | 'board') {
    if (a === 'board') {
      const added = picked.filter((p) => !g.board.includes(p.id))
      g.board.push(...added.map((p) => p.id))
      save([added.length + ' added to Big Board', added.length + '人をボードに追加'])
      select([])
      return
    }
    const { queue, skipped, reason, hours, cost } = runBatch(g, picked, a)
    const spend = ' · −' + hours + 'h' + (cost ? ' / −' + money(cost) : '')
    const count = queue.length + '/' + picked.length
    save([
      count +
        (a === 'scout' ? ' scouted' : a === 'film' ? ' reels analyzed' : ' messaged') +
        spend +
        (reason ? ' · ' + reason[0] : ''),
      count +
        (a === 'scout' ? '人を調査' : a === 'film' ? '件の映像を分析' : '人に連絡') +
        spend +
        (reason ? ' · ' + reason[1] : ''),
    ])
    select(skipped.map((p) => p.id))
  }
  if (portal && !g.day) {
    const next = { ...g, year: g.year + Number(g.week > 49) }
    const returning = you(g)
      .players.filter((p) => p.year < 4 && !p.retained)
      .sort((a, b) => risk(b) - risk(a))
    return (
      <div className="stack">
        <section className="briefBanner">
          <div>
            <small>{t('Retention', '引き留め')}</small>
            <h2>
              {date(next, ja, 45, true)} – {date(next, ja, 48, true)}
            </h2>
          </div>
          <div>
            <small>{t('Transfer window', '移籍期間')}</small>
            <h2>
              {date(next, ja, 49, true)} – {date(next, ja, 49, false, 10)}
            </h2>
          </div>
          <div>
            <small>{t('Projected openings', '来季の空き枠')}</small>
            <h2>{spots(g)}</h2>
          </div>
        </section>
        <Panel
          title={t('Retention watch', '移籍リスク上位')}
          link={t('Check retention', '引き留めを確認')}
          on={() => go('roster')}
        >
          <div className="scroll">
            <table className="dense">
              <thead>
                <tr>
                  {[t('Player', '選手'), 'OVR', 'NIL', t('Risk', '移籍リスク'), ''].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {returning.slice(0, 6).map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Person p={p} small />
                    </td>
                    <td>{p.talent}</td>
                    <td>{money(p.nil)}</td>
                    <td>{risk(p)}%</td>
                    <td>
                      <ActButton p={p} a="retain" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    )
  }
  return (
    <>
      {(page === 'board' || page === 'search') && (
        <Needs
          selected={pos}
          choose={(value) => {
            setPos(value)
            setIndex(0)
          }}
        />
      )}
      {!compact && (
        <div className="tools">
          <div className="row filters">
            <label className="query">
              <Search size={16} />
              <input
                placeholder={t('Find a player…', '選手を検索…')}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setIndex(0)
                }}
              />
            </label>
            <select value={pos} onChange={(e) => setPos(e.target.value)}>
              <option value="">{t('All positions', '全ポジション')}</option>
              {P.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <select value={st} onChange={(e) => setSt(e.target.value)}>
              <option value="">{t('All states', '全米')}</option>
              {states.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select value={min} onChange={(e) => setMin(+e.target.value)}>
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n ? '★ ' + n + '+' : t('All ratings', '全評価')}
                </option>
              ))}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t('All statuses', '全状況')}</option>
              <option value="open">{t('Available', '未決定')}</option>
              {!portal && g.week < 44 && <option value="flip">{t('Rival commits', '他校内定')}</option>}
              <option value="hold">{t('On hold', '保留中')}</option>
              <option value="live">{t('Committable', '受諾可')}</option>
              <option value="offered">{t('Offered', 'オファー済')}</option>
              <option value="won">{t('Committed here', '自校内定')}</option>
            </select>
            <button
              className={'btn ' + (matchOnly ? 'primary' : '')}
              aria-pressed={matchOnly}
              onClick={() => {
                setMatchOnly(!matchOnly)
                setIndex(0)
              }}
            >
              {t('Staff matches', '希望タイプ一致')}
            </button>
            {board && (
              <button className="btn" onClick={() => sort('')}>
                {t('Priority order', '優先順')}
              </button>
            )}
          </div>
          {picked.length > 0 && (
            <div className="row actions">
              {picked.length} {t('selected', '選択')}
              <button className="btn" onClick={() => batch('board')}>
                + Big Board
              </button>
              {(
                [
                  ['scout', scouting],
                  ['film', reels],
                  ['message', messages],
                ] as const
              ).map(([action, plan]) => (
                <button
                  key={action}
                  className="btn"
                  disabled={!plan.queue.length}
                  onClick={() => batch(action)}
                  title={plan.reason ? t(...plan.reason) : undefined}
                >
                  {t(actions[action][2], actions[action][3])} {plan.queue.length}/{picked.length} ·{' '}
                  {plan.hours}h{plan.cost ? ' / ' + money(plan.cost) : action === 'film' ? ' / $0' : ''}
                </button>
              ))}
              {scouting.reason && (
                <small className="batchReason">
                  {t('Scout', '調査')} · {scouting.skipped.length} {t('skipped', '人対象外')} ·{' '}
                  {t(...scouting.reason)}
                </small>
              )}
              <button className="btn primary" disabled={picked.length > 4} onClick={() => compare(true)}>
                {t('Compare (max 4)', '比較 (最大4人)')}
              </button>
              <button className="link" onClick={() => select([])}>
                {t('Clear', '解除')}
              </button>
            </div>
          )}
        </div>
      )}
      <Panel
        title={
          compact
            ? t('Priority Targets', '優先ターゲット')
            : filtered.length.toLocaleString() + ' ' + t('players', '人')
        }
        link={
          compact
            ? t('Big Board', 'ボード')
            : board
              ? t('Find players', '選手を探す')
              : t('Big Board', 'ボード')
        }
        on={() => go(compact || !board ? 'board' : 'search')}
      >
        <div className="scroll" key={[from, st, pos, min, status, matchOnly, q, sorting, dir].join(':')}>
          <table className={compact ? 'short' : ''}>
            <thead>
              <tr>
                {!compact && <th />}
                {page === 'board' && <th>{t('Priority', '優先順')}</th>}
                {th('Player', '選手')}
                {th('POS', '位置')}
                {th('Rating', '評価')}
                {!compact && (
                  <>
                    {th('Rank', '順位')}
                    {th('State', '州')}
                    {th('Scout', '調査')}
                    {th('Fit', '適合')}
                  </>
                )}
                {th('Interest', '関心')}
                {!compact && (
                  <>
                    {th('NIL', '相場')}
                    {th('Due', '期限')}
                  </>
                )}
                <th>{t('Status', '状況')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => profile(p.id)}
                  draggable={board && !sorting}
                  onDragStart={() => grab(p.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (!drag || drag === p.id) return
                    g.board.splice(g.board.indexOf(drag), 1)
                    g.board.splice(g.board.indexOf(p.id), 0, drag)
                    grab(0)
                    save()
                  }}
                >
                  {!compact && (
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        aria-label={p.name}
                        type="checkbox"
                        checked={sel.includes(p.id)}
                        onChange={() =>
                          select(sel.includes(p.id) ? sel.filter((id) => id !== p.id) : [...sel, p.id])
                        }
                      />
                    </td>
                  )}
                  {page === 'board' && (
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="priorityKeys">
                        <b>
                          {P[p.pos]}
                          {orders.get(p.pos)!.indexOf(p.id) + 1}
                        </b>
                        {[-1, 1].map((d) => (
                          <button
                            key={d}
                            disabled={!orders.get(p.pos)![orders.get(p.pos)!.indexOf(p.id) + d]}
                            aria-label={
                              (d < 0 ? t('Move up', '上へ') : t('Move down', '下へ')) + ' ' + p.name
                            }
                            onClick={() => {
                              movePriority(g, p, d)
                              sort('')
                              save()
                            }}
                          >
                            {d < 0 ? '↑' : '↓'}
                          </button>
                        ))}
                      </div>
                    </td>
                  )}
                  <td>
                    <Person p={p} sub={compact ? p.state + '  ·  #' + p.rank : playerStyle(p, ja)} />
                  </td>
                  <td>
                    <strong>{P[p.pos]}</strong>
                  </td>
                  <td>
                    <Stars n={p.stars} />
                  </td>
                  {!compact && (
                    <>
                      <td>{p.rank || '—'}</td>
                      <td>{p.state}</td>
                      <td>
                        {range(p)} {p.scout > 0 && <small className="confidence">{p.scout}%</small>}
                        <small className="future">{p.scout > 0 && 'POT ' + potentialRange(p)}</small>
                      </td>
                      <td>
                        {fit(you(g), p.pos, p)}{' '}
                        {matches(p) && (
                          <span className="fitMark" title={t('Staff match', '希望と一致')}>
                            ✓
                          </span>
                        )}
                      </td>
                    </>
                  )}
                  <td>
                    <Interest p={p} />
                  </td>
                  {!compact && (
                    <>
                      <td>{money(p.ask)}</td>
                      <td>{deadline(g, ja, p)}</td>
                    </>
                  )}
                  <td>
                    <Badge p={p} />
                  </td>
                  <td>
                    {compact ? (
                      <ChevronRight size={16} color="#94a09c" />
                    ) : visits ? (
                      <button
                        className="btn"
                        onClick={(e) => {
                          e.stopPropagation()
                          open('visit', p)
                        }}
                      >
                        {t('Plan visit', '訪問')}
                      </button>
                    ) : (
                      <button
                        className="icon"
                        aria-label="Bookmark"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleBoard(g, p)
                          save()
                        }}
                      >
                        <Bookmark size={17} fill={g.board.includes(p.id) ? 'currentColor' : 'none'} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <div className="pad">
            {t(
              'No matching players. Try Prospects or change filters.',
              '該当者なし。候補一覧か検索条件を確認してください。',
            )}
          </div>
        )}
        {!compact && filtered.length > 40 && (
          <div className="row pad pagination">
            <button
              className="btn"
              aria-label={t('Previous page', '前のページ')}
              disabled={!from}
              onClick={() => setIndex(from - 40)}
            >
              <ChevronLeft />
            </button>
            {from + 1} – {from + rows.length} / {filtered.length}
            <button
              className="btn"
              aria-label={t('Next page', '次のページ')}
              disabled={from + 40 >= filtered.length}
              onClick={() => setIndex(from + 40)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </Panel>
      {comparison && (
        <div className="dimmer" onClick={() => compare(false)}>
          <section className="dialog wide pad" onClick={(e) => e.stopPropagation()}>
            <button className="btn" onClick={() => compare(false)}>
              {t('Back', '戻る')}
            </button>
            <div className="compare">
              {picked.map((p) => (
                <div key={p.id}>
                  <Person p={p} />
                  <p>
                    <Stars n={p.stars} /> · {money(p.ask)}
                  </p>
                  <Report p={p} />
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </>
  )
}
function toggleBoard(g: Game, p: Player) {
  g.board = g.board.includes(p.id) ? g.board.filter((v) => v !== p.id) : [...g.board, p.id]
}
const jaMotives = ['出場機会', '学業', 'プロへの道', '家族・地元', 'NIL', '優勝']
const skillNames = ['Speed', 'Strength', 'Technique', 'Awareness', 'Discipline', 'Agility']
function Report({ p }: { p: Player }) {
  const { g, t, ja } = useGame()
  const room = plan(g)[p.pos]
  const own = p.school >= 0
  const observer = evaluator(g, p)
  const observed = hasProjection(p)
  const complete = p.scout === 100
  const reelSeen = p.filmTurn === time(g)
  const comparison = filmComparison(g, p)
  return (
    <div className="report">
      <h3>
        {own ? t('Staff evaluation', 'スタッフ評価') : t('Scouting report', 'スカウト評価')}{' '}
        <em>{own ? 'OVR ' + p.talent : range(p)}</em>
      </h3>
      {!own && (
        <>
          <p>
            {t('Confidence', '確度')} · {p.scout}% ·{' '}
            {complete
              ? t('Verified OVR', 'OVR確定')
              : observedInPerson(p)
                ? t('In person', '現地視察済み')
                : comparison
                  ? t('Film study', '映像評価')
                  : t('Preliminary', '暫定')}
          </p>
          <Meter n={p.scout} />
          <div className="projections">
            <span>
              {t('Current OVR', '現在のOVR')} <b>{range(p)}</b>
            </span>
            <span>
              {t('Projected peak', '成長後の予測')}{' '}
              <b>{observed ? potentialRange(p) : t('Analyze or scout', '映像分析か視察')}</b>
            </span>
          </div>
        </>
      )}
      {skillNames.map((s, i) => (
        <div className="line" key={s}>
          <span>{t(s, ['速度', '筋力', '技術', '判断力', '規律', '敏捷性'][i])}</span>
          <b>{own ? ability(p, i) : p.scout < (i + 1) * 10 ? '?' : range(p, i)}</b>
        </div>
      ))}
      {comparison && (
        <div className="filmRead">
          <b>{t('FILM', '映像分析')}</b> HS {comparison.metric}
          {t('/game', ' / 試合')} · {P[p.pos]}{' '}
          <strong>
            #{comparison.rank} / {comparison.total}
          </strong>
        </div>
      )}
      {own ? (
        <p>{t('Ratings update after offseason development.', 'オフの成長後に評価を更新。')}</p>
      ) : complete ? (
        <p>
          {t(
            'OVR verified. Individual skills and growth remain estimates.',
            'OVRは確定。個別能力と成長は推定値です。',
          )}
        </p>
      ) : (
        <p>
          {observer.role} {t('evaluation', '評価力')} {observer.evaluation} ·{' '}
          {t('Your skill', 'あなたの評価力')} Lv.{observer.level} · {t('Scout', '視察')} +
          {Math.min(100 - p.scout, observer.field)}% ·{' '}
          {reelSeen
            ? t('More film next week', '来週再分析可')
            : t('Reel', '映像') + ' +' + Math.min(100 - p.scout, observer.film) + '%'}
          <br />
          {!comparison
            ? t(
                'Analyze free for projected peak and HS production rank.',
                '無料の映像分析で成長予測と高校成績の順位を確認。',
              )
            : !observedInPerson(p)
              ? t(
                  'Highlights can flatter. Scout for tighter estimates.',
                  '好プレーの偏りあり。現地視察で精度が上がります。',
                )
              : t('Film and field reports combined.', '映像分析と現地視察を統合済み。')}
        </p>
      )}
      <p>
        {t('Coach fit', '戦術適合度')} · {fit(you(g), p.pos, p)}/100
        <br />
        {lead(p.pos)} · {t('Open roles', '補強希望')} · {breakdown(you(g), room, ja)}{' '}
        {fillsNeed(you(g), p, room) && '✓'}
      </p>
    </div>
  )
}
export function ActButton({ p, a, label }: { p: Player; a: Act; label?: ReactNode }) {
  const { g, t, save, open } = useGame(),
    [h, c, en, ja] = actions[a],
    err =
      a === 'nil'
        ? locked(g, p, a, p.chosen === g.me ? Math.max(1, p.nil) : 1, p.term || 1)
        : locked(g, p, a)
  return (
    <button
      title={
        err
          ? t(...err)
          : a === 'film'
            ? t(
                'Free · once per week · project growth, rank HS production and finish to 100%',
                '週1回無料・将来性・高校成績順位・確度100%まで分析可能',
              )
            : a === 'scout'
              ? t(
                  'In person · projects growth · verifies OVR at 100%',
                  '現地視察・成長予測・100%でOVR確定',
                )
              : t(en, ja)
      }
      disabled={!!err}
      className={'btn ' + (a === 'offer' ? 'gold' : '')}
      onClick={() => {
        if (['call', 'family', 'visit', 'offer', 'nil', 'retain'].includes(a)) open(a as View, p)
        else save(act(g, p, a))
      }}
    >
      {label || (a === 'nil' && p.offer > 0 ? t('Revise NIL', 'NIL再提示') : t(en, ja))}{' '}
      <small>
        {h}h{c ? ' / $' + c + 'K' : a === 'film' ? ' / $0' : ''}
      </small>
    </button>
  )
}
export function Profile({ p }: { p: Player }) {
  const { g, t, save, open, ja } = useGame(),
    [tab, setTab] = useState(0),
    [note, set] = useState(p.note || '')
  const openings = spots(g)
  const height = 69 + (p.id % 9)
  const tracked = g.board.includes(p.id),
    fav = g.starred.includes(p.id),
    active = p.school === -1 && g.pool.includes(p),
    recruit =
      active &&
      (p.portal ? !!g.day && p.chosen < 0 : g.week < 44) &&
      (p.chosen >= 0 || p.due > (p.portal ? g.day : g.week))
  const offerError = recruit && !hasOffer(p) ? locked(g, p, 'offer') : null
  const condition = dealBreaker(g, p, g.me, p.offer)
  const known = p.log?.some((e) => e[0].includes('Call player'))
  return (
    <Shell wide cls="playerFile" title={t('Player file', '選手ファイル') + '   /   ' + P[p.pos]}>
      <div className="bio">
        <Face id={p.id} n={p.face} size={106} />
        <div>
          {active ? <Stars n={p.stars} /> : <strong>OVR {p.talent}</strong>}
          <h1>{p.name}</h1>
          <div>
            {P[p.pos]} · {p.state} ·{' '}
            {p.school >= 0
              ? S[p.school].name
              : p.portal
                ? t('Transfer', '移籍')
                : '#' + p.rank + ' ' + t('National', '全米')}{' '}
            · {playerStyle(p, ja)}
          </div>
          <div>
            {Math.floor(height / 12)}′{height % 12}″ ({Math.round(height * 2.54)} cm) ·{' '}
            {([4, 5, 6, 7].includes(p.pos) ? 255 : 168) + (p.id % 48)} lbs{' '}
            {p.dad ? ' · Legacy: ' + p.dad : ''}
          </div>
        </div>
        <div className="bioRight">
          {active && (
            <button
              className="btn"
              aria-pressed={tracked}
              onClick={() => {
                toggleBoard(g, p)
                save()
              }}
            >
              {tracked ? <Check size={15} /> : <Plus size={15} />} Big Board
            </button>
          )}
          <button
            className="btn"
            aria-pressed={fav}
            onClick={() => {
              if (!fav && g.results?.some((q) => q.id === p.id) && !g.archive.some((q) => q.id === p.id))
                g.archive.push(p)
              g.starred = fav ? g.starred.filter((i) => i !== p.id) : [...g.starred, p.id]
              save()
            }}
          >
            <Star size={16} fill={fav ? '#ffc730' : 'none'} />
            {fav ? t('Following', '追跡中') : t('Follow', '追跡')}
          </button>
        </div>
      </div>
      <div className="tabs">
        {[
          t('Overview', '概要'),
          t('Family', '家族') + (p.demandType && !p.response ? ' •' : ''),
          t('History & notes', '履歴・メモ'),
          t('Predictions', '記者予想'),
        ]
          .slice(0, active ? 4 : 3)
          .map((s, i) => (
            <button key={s} className={tab === i ? 'active' : ''} onClick={() => setTab(i)}>
              {s}
            </button>
          ))}
        <button className={tab === 4 ? 'active' : ''} onClick={() => setTab(4)}>
          {!p.year ? t('HS stats', '高校成績') : t('Stats', '個人成績')}
        </button>
      </div>
      <div className="pad" key={tab}>
        {tab === 4 && <PlayerStats p={p} />}
        {tab === 0 && (
          <small className="trackNote">
            {active
              ? t(
                  'Big Board sets this year’s recruiting priorities. Follow tracks a career across seasons in My Recruits.',
                  'Big Boardは今年の勧誘優先リスト。追跡では「獲得選手」から年度をまたいで経歴を確認できます。',
                )
              : t(
                  'Follow tracks this career in My Recruits.',
                  '追跡で「獲得選手」から経歴を確認できます。',
                )}
          </small>
        )}
        {tab === 0 && (
          <div className="two">
            <Report p={p} />
            <div>
              {active ? (
                <>
                  <h3>
                    {p.chosen < 0
                      ? t('School race', '志望校') + ' · ' + deadline(g, ja, p)
                      : S[p.chosen].name +
                        ' · ' +
                        (recruit ? t('Verbal', '口頭内定') : t('Signed', '契約済み'))}
                  </h3>
                  {recruit && p.chosen >= 0 && p.chosen !== g.me && p.blockedBy !== g.me && (
                    <p className="challenge">
                      {p.challenge && hasOffer(p) && !p.hold
                        ? t('Flip attempt active', '進学先変更を交渉中')
                        : t(
                            'Pursue this verbal commit with a scholarship and continued contact.',
                            '奨学金と継続的な勧誘で進学先変更を狙えます。',
                          )}{' '}
                      · {date(g, ja, 44)}
                    </p>
                  )}
                  {p.blockedBy === g.me ? (
                    <p className="challenge">
                      {t(
                        'Ruled us out because of competition for playing time.',
                        '出場機会を理由に自校を辞退。',
                      )}
                    </p>
                  ) : (
                    (you(g).bestRank?.[p.pos] ?? Infinity) < p.rank && (
                      <p className="challenge">
                        {t('Competition for snaps', '出場争い')} · #{you(g).bestRank![p.pos]} {P[p.pos]}{' '}
                        {t('already committed', 'が内定済み')}
                      </p>
                    )
                  )}
                  {p.firm && (
                    <p className="hardRule">
                      {condition
                        ? t(...condition)
                        : p.motive === 4
                          ? t('NIL minimum met', 'NIL最低条件クリア')
                          : p.motive === 3
                            ? t('Regional schools only · eligible', '地元限定 · 条件クリア')
                            : t('Contender only · eligible', '強豪限定 · 条件クリア')}
                    </p>
                  )}
                  <Interest p={p} />
                  {bids(g, p)
                    .slice(0, 6)
                    .map(({ i, amount, depthBid }, n) => (
                      <div className="line" key={i}>
                        <span className="row">
                          {n + 1}
                          <Mark i={i} />
                          {S[i].name}
                        </span>
                        <strong>
                          {!depthBid && (known || g.me === i) && amount >= 0 ? money(amount) : '—'}
                        </strong>
                      </div>
                    ))}
                  <p>
                    {t('Annual NIL estimate', 'NIL年額相場')} {money(p.ask)} ·{' '}
                    {known
                      ? t(motives[p.motive], jaMotives[p.motive])
                      : t('Call to learn priorities', '電話で志望動機を確認')}
                  </p>
                </>
              ) : (
                <>
                  <h3>{t('Career', '経歴')}</h3>
                  <p>
                    {p.games} GP · {p.starts} GS · {p.stats} {stat(p.pos)}
                  </p>
                  <p>
                    {onAid(p)
                      ? t('Scholarship · while enrolled', '奨学金 · 在籍中')
                      : t('Walk-on', '奨学金なし')}
                    <br />
                    NIL · {money(p.nil)} {p.nil && p.deal ? ' · ' + t('Through ', '契約 ') + p.deal : ''}
                    {p.renewal !== undefined && (
                      <>
                        <br />
                        {t('Next year', '来季')} · {money(p.renewal)}
                      </>
                    )}
                    {p.red ? ' · RS' : ''}
                    {p.draft ? ' · Draft #' + p.draft + ' · ' + p.proTeam : ''}
                  </p>
                  <p>
                    {p.pledge
                      ? t('Promise pending', '約束あり')
                      : p.promised === 1
                        ? t('Promise kept', '約束達成')
                        : p.promised === -1
                          ? t('Broken promise', '約束違反')
                          : ''}
                  </p>
                </>
              )}
              {active && hasOffer(p) && (
                <div className="proposal">
                  <b>{t('Our scholarship offer · while enrolled', '自校の奨学金提示 · 在籍中')}</b>
                  <div>
                    {p.offer > 0
                      ? 'NIL · ' +
                        money(p.offer) +
                        t(' per year', ' / 年') +
                        ' × ' +
                        (p.term || 1) +
                        ' = ' +
                        money(p.offer * (p.term || 1))
                      : t('No NIL attached', 'NILの提示なし')}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        {tab === 3 && (
          <>
            <h3>{t('Expert predictions · public estimates', '記者予想 · 公開情報に基づく推定')}</h3>
            {forecast(g, p).map(({ i, pct }) => (
              <div className="forecast" key={i}>
                <Mark i={i} />
                <b>{S[i].name}</b>
                <Meter n={pct} />
                {pct}%
              </div>
            ))}
            <p>
              {t(
                'Analysts rely on school reputation, proximity and rumors. Your private discussions are not public.',
                '学校の評判や距離、噂などを基にした予想。非公開の交渉内容は含まれません。',
              )}
            </p>
          </>
        )}
        {tab === 1 && (
          <>
            {recruit && <FamilyRequest p={p} />}
            <div className="row">
              <Face n={p.id % 8} adult size={80} />
              <Face n={8 + (p.id % 8)} adult size={80} />
              <div>
                <h3>
                  {p.name.split(' ')[1]} · {t('Family', '家族')}
                </h3>
                <p>
                  {p.school === g.me || p.met || p.scout >= 60
                    ? t(motives[p.family], jaMotives[p.family])
                    : t(
                        'Arrange a visit or research their background.',
                        '訪問するか、背景を調査しよう。',
                      )}
                </p>
              </div>
            </div>
            {active && (
              <p>
                {t(
                  'Home visits require a Contact week. Official visits outside the dead period · ',
                  '家庭訪問は接触週のみ。公式訪問は接触禁止期間を除く · ',
                )}
                {date(g, ja, 17, true)} – {date(g, ja, 41, true)}
              </p>
            )}
          </>
        )}
        {tab === 2 && (
          <>
            <textarea
              placeholder={t('Scouting notes', 'スカウトメモ')}
              value={note}
              onChange={(e) => set(e.target.value)}
            />
            <button
              className="btn"
              onClick={() => {
                p.note = note
                save(['Notes saved', '保存しました'])
              }}
            >
              {t('Save notes', '保存')}
            </button>
            {p.log?.map((s, i) => (
              <p key={i}>{t(...s)}</p>
            ))}
          </>
        )}
      </div>
      {recruit && (
        <footer className="playerActions">
          <div className="line">
            <strong className="hoursLeft">
              {g.hours}h · {t('Office', '活動費')} {money(g.expenses)}
            </strong>
            <span>
              {offerError
                ? t(...offerError)
                : p.portal
                  ? openings <= 0
                    ? t('Roster full · hold only', '満員・保留提示のみ')
                    : openings + t(' open spots · scholarship $0', '枠空き・奨学金提示は無料')
                  : t('Contacts', '接触回数') + ' · ' + p.calls}
            </span>
            {offerState(g, p) && (
              <button
                className="btn holdSwitch"
                disabled={!!p.hold && openings <= 0}
                onClick={() => save(setHold(g, p, !p.hold))}
              >
                {p.hold
                  ? t('Activate offer · 1h', '受諾可に変更 · 1時間')
                  : t('Hold offer · −6 interest', '保留に変更 · 関心−6')}
              </button>
            )}
            <Badge p={p} />
          </div>
          <div className="row actions">
            {(p.portal
              ? (['message', 'call', 'family', !hasOffer(p) ? 'offer' : 'nil'] as Act[])
              : ([
                  'scout',
                  'film',
                  'message',
                  'call',
                  'coach',
                  'family',
                  'visit',
                  'camp',
                  ...(!hasOffer(p) ? ['offer'] : ['nil']),
                ] as Act[])
            ).map((a) => (
              <ActButton key={a} a={a} p={p} />
            ))}
          </div>
        </footer>
      )}
    </Shell>
  )
}
export function Deal({ p, view }: { p: Player; view: View }) {
  const { t, g, save, close } = useGame(),
    retain = view === 'retain',
    scholarship = view === 'offer',
    holdOnly = !!p.portal && spots(g) <= 0,
    offer = scholarship || view === 'nil' || retain
  const firstTerm = retain ? minRenewal(g, p) : p.chosen === g.me ? p.term || 1 : 1
  const [amount, set] = useState(retain ? raiseNeeded(g, p) : p.offer > 0 ? p.offer : p.ask),
    [hold, setPending] = useState(holdOnly),
    [pledge, promise] = useState(0),
    [term, years] = useState(retain ? firstTerm : Math.min(eligibleYears(p), p.term || 1))
  const a = view as Act
  const annual = retain ? p.nil + amount : amount
  const held = retain ? 0 : p.chosen === g.me ? rate(p) : 0
  const err = locked(g, p, a, scholarship ? 0 : amount, term)
  const cost = retain ? renewalCost(g, p, amount) : amount - held
  function submit(v: number) {
    const reply = act(g, p, a, scholarship ? 0 : v, pledge, term, hold)
    save(reply)
    close()
  }
  const family = view === 'family'
  const lines = [
    ['How soon could I see the field?', 'いつ試合に出られますか？'],
    ['What if football doesn’t work out?', 'フットボールが続けられなくなったら？'],
    ['Can you help me reach the next level?', 'プロを目指せますか？'],
    ['It’s hard to leave home.', '家族から離れるのが心配です。'],
    ['We have bills to pay.', '生活費も必要です。'],
    ['I’m hungry for a ring.', '優勝を目指したいです。'],
  ]
  const line = lines[family ? p.family : p.motive]
  return (
    <Shell title={t(actions[a][2], actions[a][3])}>
      <div className="bio">
        <Face id={family ? p.id % 8 : p.id} size={86} adult={family} n={family ? p.id % 8 : p.face} />
        <div>
          <h2>{p.name}</h2>
          {offer ? (
            <p>
              {t('Available', '残額')} {money(margin(g))} · {spots(g)} {t('spots', '枠')}
            </p>
          ) : (
            <p>“{t(line[0], line[1])}”</p>
          )}
        </div>
      </div>
      <div className="pad">
        {offer ? (
          <div className="terms">
            {scholarship ? (
              <>
                <h3>{t('Scholarship for the duration of enrollment', '在籍中の奨学金')}</h3>
                <p>
                  {t(
                    'Covers the player while enrolled here and eligible. A scholarship alone can secure a commitment. NIL is a separate, optional agreement.',
                    '在籍し出場資格がある限り継続。奨学金だけで内定を獲得できます。NILは別途任意の契約です。',
                  )}
                </p>
                {holdOnly && (
                  <strong className="down">
                    {t(
                      'Roster full. This offer can only be activated if a player leaves before the decision.',
                      '満員です。決断前に移籍で空き枠が出た場合のみ有効化できます。',
                    )}
                  </strong>
                )}
                <label>
                  {t('Offer status', 'オファーの状態')}
                  <select
                    disabled={holdOnly}
                    value={hold ? 'hold' : 'live'}
                    onChange={(e) => setPending(e.target.value === 'hold')}
                  >
                    <option value="live">{t('Committable · may accept', '受諾可 · 内定可能')}</option>
                    <option value="hold">
                      {t('On hold · approval required', '保留 · 内定には承認が必要')}
                    </option>
                  </select>
                </label>
                <p>
                  {t(
                    'Tuition, housing and meals. Held offers cannot win a commitment or flip until activated, even with NIL. Activate for 1h before the deadline. Otherwise the offer expires and the player can sign elsewhere.',
                    '学費・住居・食費を支援。保留中はNIL提示済みでも内定・逆転獲得は不可。決断前に1時間で有効化。保留のままでは失効し、他校に進学することがあります。',
                  )}
                </p>
                <label>
                  {t('Playing time promise', '出場機会の約束')}
                  <select value={pledge} onChange={(e) => promise(+e.target.value)}>
                    {[
                      t('No promise', '約束なし'),
                      t('4 games in year one', '初年度4試合出場'),
                      t('Start a game in year one', '初年度1試合先発'),
                    ].map((label, i) => (
                      <option key={i} value={i}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  {t(
                    'Coaches set the lineup. Breaking a promise costs trust.',
                    '起用はHCが決定。約束違反で信頼が低下します。',
                  )}
                </p>
              </>
            ) : (
              <>
                <p>
                  {t('Annual market estimate', '年間相場')} · {money(p.ask)}
                </p>
                <div className="dealGrid">
                  <label>
                    {retain
                      ? t('Annual raise ($K)', '年間昇給額（千ドル）')
                      : t('Annual NIL ($K)', 'NIL年額（千ドル）')}
                    <input
                      type="number"
                      min={retain ? 0 : 1}
                      value={amount}
                      onChange={(e) => set(Math.max(0, Math.round(+e.target.value)))}
                    />
                  </label>
                  <label>
                    {t('Contract term', '契約年数')}
                    <select value={term} onChange={(e) => years(+e.target.value)}>
                      {Array.from(
                        { length: eligibleYears(p) - firstTerm + 1 },
                        (_, n) => n + firstTerm,
                      ).map((n) => (
                        <option key={n} value={n}>
                          {n} {t(n === 1 ? 'year' : 'years', '年')}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <section className="proposal">
                  <div className="briefLine">
                    <span>
                      {g.year + 1} – {g.year + term} · {money(annual)} {t('per year', '年額')}
                    </span>
                    <b>
                      {t('Total', '総額')} {money(annual * term)}
                    </b>
                  </div>
                  {Array.from({ length: term }, (_, i) => i + 1).map((n) => (
                    <div className="briefLine" key={n}>
                      <span>
                        {g.year + n} · {t('Team NIL if signed', '契約後のチームNIL')}
                      </span>
                      <strong>
                        {money(
                          reserved(g, n) +
                            annual -
                            (retain ? payment(g, p, n) : n <= (p.term || 1) ? held : 0),
                        )}
                      </strong>
                    </div>
                  ))}
                </section>
                <p>
                  {t(
                    'Annual payments start next season and end at expiry or departure. Renew during retention. Scholarship continues independently.',
                    '来季から年額を支払い、満了または退部で終了。引き留め期間に更新できます。奨学金は別途継続。',
                  )}
                </p>
                <h3>
                  {t('Remaining if accepted', '受諾後の来季残額')} · {money(margin(g) - cost)}
                </h3>
              </>
            )}
            {err && <small role="alert">{t(...err)}</small>}
            <button className="btn primary" disabled={!!err} onClick={() => submit(amount)}>
              {t('Confirm', '決定')} · {actions[a][0]}h
            </button>
          </div>
        ) : (
          <>
            <h3>
              {view === 'visit'
                ? t('Plan the visit', '訪問計画')
                : t('What will you discuss?', '何を話しますか？')}
            </h3>
            {[
              'Review the depth chart',
              'Meet academic advisors',
              'Show the pro pathway',
              'Connect with local families',
              'Meet NIL partners',
              'Tour the trophy room',
            ].map((s, i) => (
              <button className="choice" key={s} disabled={!!err} onClick={() => submit(i)}>
                {t(
                  s,
                  [
                    '戦力表を見せる',
                    '学業支援を紹介',
                    'プロへの育成計画',
                    '地元の家族と交流',
                    'NIL担当者と面談',
                    '優勝トロフィーを見学',
                  ][i],
                )}
                <ChevronRight size={16} />
              </button>
            ))}
          </>
        )}
        {err && <p className="down">{t(...err)}</p>}
      </div>
    </Shell>
  )
}

export function Films() {
  const { g, t, save, ja } = useGame()
  const submissions = g.pool.filter(
    (p) => g.films.includes(p.id) && p.chosen < 0 && p.due > g.week && g.week < 44 && p.scout < 100,
  )
  const byId = new Map(g.pool.map((p) => [p.id, p]))
  const reports = g.analyzed ?? []
  const process = (players: Player[]) => {
    const done: number[] = []
    for (const p of players) {
      if (locked(g, p, 'film')) continue
      act(g, p, 'film')
      done.push(p.id)
    }
    save([done.length + ' reels analyzed', done.length + '件のリールを分析'])
  }
  return (
    <div className="stack">
      <Panel title={t('Highlight submissions', '届いたハイライト') + ' · ' + submissions.length}>
        <div className="reelHead">
          <span>
            {t(
              '1h · $0 · once per player each week. Project growth, compare HS production and finish to 100%.',
              '選手ごとに週1回・1時間・無料。成長予測と高校成績順位を確認でき、確度100%まで分析できます。',
            )}
          </span>
          <button
            className="btn primary"
            disabled={!submissions.length || g.hours < 1 || g.fired}
            onClick={() => process(submissions)}
          >
            {t('Analyze batch', '一括分析')} · {Math.min(submissions.length, Math.floor(g.hours))}h
          </button>
        </div>
        {submissions.map((p) => (
          <div key={p.id} className="reelRow">
            <Person p={p} />
            <Stars n={p.stars} />
            <span>{playerStyle(p, ja)}</span>
            <span>OVR {range(p)}</span>
            <button
              className="btn primary"
              disabled={!!locked(g, p, 'film')}
              onClick={() => process([p])}
            >
              {t('Analyze', '分析')} · 1h
            </button>
            <button
              className="btn"
              onClick={() => {
                g.films = g.films.filter((id) => id !== p.id)
                save()
              }}
            >
              {t('Pass', '見送り')}
            </button>
          </div>
        ))}
      </Panel>
      {!!reports.length && (
        <Panel title={t('Analysis results', '分析結果')}>
          {reports
            .map((id) => byId.get(id))
            .map(
              (p) =>
                p && (
                  <div key={p.id} className="reelRow">
                    <Person p={p} />
                    <Stars n={p.stars} />
                    <span>
                      HS {stat(p.pos)}
                      {t('/game', ' / 試合')}
                      <br />
                      <b>
                        {P[p.pos]} #{filmComparison(g, p)?.rank ?? '—'}
                      </b>
                    </span>
                    <b>
                      OVR {range(p)}
                      <br />
                      POT {potentialRange(p)}
                    </b>
                    <span>
                      {t('Confidence', '確度')} {p.scout}%
                      {!locked(g, p, 'film') && (
                        <button className="link" onClick={() => process([p])}>
                          {t('Analyze · 1h', '再分析 · 1時間')}
                        </button>
                      )}
                    </span>
                    <button
                      className="btn"
                      onClick={() => {
                        toggleBoard(g, p)
                        save()
                      }}
                    >
                      {g.board.includes(p.id) ? '✓' : '+'} Big Board
                    </button>
                  </div>
                ),
            )}
        </Panel>
      )}
    </div>
  )
}

function FamilyRequest({ p }: { p: Player }) {
  const { g, t, save } = useGame()
  if (!p.met)
    return (
      <p>
        {t(
          'Meet the family on a home visit to discuss their priorities.',
          '家庭訪問で保護者と面談して希望を聞きましょう。',
        )}
      </p>
    )
  if (p.response)
    return (
      <p>
        {p.response === 'accepted'
          ? t('Improper benefit granted', '不当な利益を提供')
          : p.response === 'reported'
            ? t('Reported to compliance', '報告済み')
            : t('Request declined', '拒否済み')}{' '}
        {p.perk && money(benefits[p.perk][2])}
      </p>
    )
  if (p.chosen >= 0) return null
  const request = p.demandType
  const err = locked(g, p, 'call')
  const kinds: NonNullable<Player['perk']>[] = request ? [request] : ['cash', 'car', 'house']
  return (
    <section className="challenge">
      <b>
        {request
          ? t('Parent acting as agent', '保護者が代理交渉') +
            ' · ' +
            t(benefits[request][0], benefits[request][1])
          : t('No family demands · Extra benefits', '保護者の要求なし · 特別待遇')}
      </b>
      <p>
        {t(
          'Improper benefits cost office funds and 10 integrity. An investigation can damage your reputation, freeze the offer and cut office funds. Each response takes 1h.',
          '不当な利益提供で活動費を消費し、信頼−10。発覚すると評判低下、オファー保留、活動費減額。各対応1時間。',
        )}
      </p>
      <div className="row">
        {request && (
          <>
            <button
              className="btn"
              disabled={!!err}
              onClick={() => save(respondToFamily(g, p, 'refused'))}
            >
              {t('Decline', '拒否')}
            </button>
            <button
              className="btn"
              disabled={!!err}
              onClick={() => save(respondToFamily(g, p, 'reported'))}
            >
              {t('Report to compliance', '違反担当に報告')}
            </button>
          </>
        )}
        {kinds.map((k) => (
          <button
            key={k}
            className="btn"
            disabled={!!err || g.expenses < benefits[k][2]}
            onClick={() => save(respondToFamily(g, p, 'accepted', k))}
          >
            {t('Provide ', '提供 · ')}
            {t(benefits[k][0], benefits[k][1])} · {money(benefits[k][2])}
          </button>
        ))}
      </div>
      {err && <small>{t(...err)}</small>}
    </section>
  )
}
