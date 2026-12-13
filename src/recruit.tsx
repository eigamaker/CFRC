import { date, deadline } from './dates'
import { fitsRequest, playerStyle, requests, lead } from './strategy'
import { ability, risk } from './engine'
import { useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  ArrowDownRight,
  ArrowDownUp,
  Check,
  Plus,
  Bookmark,
  Search,
  Play,
  ChevronLeft,
  ChevronRight,
  Star,
} from 'lucide-react'
import {
  actions,
  act,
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
      (!matchOnly || fitsRequest(you(g), p)) &&
      p.stars >= min &&
      p.name.toLowerCase().includes(q.toLowerCase()) &&
      (!status ||
        (status === 'open' ? p.chosen < 0 : status === 'won' ? p.chosen === g.me : p.offer >= 0)),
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
  const picked = sel.map((n) => map.get(n)!).filter(Boolean)
  function batch(a: 'scout' | 'message' | 'board') {
    let n = 0
    for (const p of picked) {
      if (a === 'board') {
        if (!g.board.includes(p.id)) {
          g.board.push(p.id)
          n++
        }
      } else if (!locked(g, p, a)) {
        act(g, p, a)
        n++
      }
    }
    save([n + ' players updated', n + '人更新'])
    select([])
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
              <button className="btn" onClick={() => batch('scout')}>
                {t('Scout', '調査')} · 2h
              </button>
              <button className="btn" onClick={() => batch('message')}>
                {t('Message', '連絡')} · 0.5h
              </button>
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
        <div className="scroll">
          <table className={compact ? 'short' : ''}>
            <thead>
              <tr>
                {!compact && <th />}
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
                      <td>{range(p)}</td>
                      <td>
                        {fit(you(g), p.pos, p)}{' '}
                        {fitsRequest(you(g), p) && (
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
          <div className="row pad">
            <button className="btn" disabled={!from} onClick={() => setIndex(from - 40)}>
              <ChevronLeft />
            </button>
            {from + 1} – {from + rows.length} / {filtered.length}
            <button
              className="btn"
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
  const own = p.school === g.me && you(g).players.includes(p)
  return (
    <div className="report">
      <h3>
        {own ? t('Staff evaluation', 'スタッフ評価') : t('Scouting report', 'スカウト評価')}{' '}
        <em>{own ? 'OVR ' + p.talent : range(p)}</em>
      </h3>
      {!own && (
        <>
          <p>
            {t('Confidence', '確度')} · {p.scout}%
          </p>
          <Meter n={p.scout} />
        </>
      )}
      {skillNames.map((s, i) => (
        <div className="line" key={s}>
          <span>{t(s, ['速度', '筋力', '技術', '判断力', '規律', '敏捷性'][i])}</span>
          <b>{own ? ability(p, i) : p.scout < (i + 1) * 10 ? '?' : range(p, i)}</b>
        </div>
      ))}
      <p>
        {own
          ? t('Ratings update after offseason development.', 'オフの成長後に評価を更新。')
          : p.scout >= 45
            ? +range(p).split('–')[0] > 70
              ? t(
                  'Scout: An explosive first step. Worth a closer look.',
                  '初速が抜群。さらに調査したい。',
                )
              : t(
                  'Scout: Check consistency against better competition.',
                  '強豪相手の安定感を確認したい。',
                )
            : t('Watch film to narrow the projection.', '映像で推定範囲を絞ろう。')}
      </p>
      <p>
        {t('Coach fit', '戦術適合度')} · {fit(you(g), p.pos, p)}/100
        <br />
        {lead(p.pos)} · {requests(you(g), p.pos, ja)} {fitsRequest(you(g), p) && '✓'}
      </p>
    </div>
  )
}
export function ActButton({ p, a, label }: { p: Player; a: Act; label?: ReactNode }) {
  const { g, t, save, open } = useGame(),
    [h, c, en, ja] = actions[a],
    err = locked(g, p, a)
  return (
    <button
      title={err ? t(...err) : t(en, ja)}
      disabled={!!err}
      className={'btn ' + (a === 'offer' ? 'gold' : '')}
      onClick={() => {
        if (['call', 'family', 'visit', 'offer', 'retain'].includes(a)) open(a as View, p)
        else save(act(g, p, a))
      }}
    >
      {label || t(en, ja)}{' '}
      <small>
        {h}h{c ? ' / $' + c + 'K' : ''}
      </small>
    </button>
  )
}
export function Profile({ p }: { p: Player }) {
  const { g, t, save, open, ja } = useGame(),
    [tab, setTab] = useState(0),
    [note, set] = useState(p.note || '')
  const tracked = g.board.includes(p.id),
    fav = g.starred.includes(p.id),
    active = p.school === -1 && g.pool.includes(p),
    recruit = active && (p.chosen < 0 || (p.chosen === g.me && g.week < 44))
  const known = p.log?.some((e) => e[0].includes('Call player'))
  return (
    <Shell wide title={t('Player file', '選手ファイル') + '   /   ' + P[p.pos]}>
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
            {69 + (p.id % 9)} in · {([4, 5, 6, 7].includes(p.pos) ? 255 : 168) + (p.id % 48)} lbs{' '}
            {p.dad ? ' · Legacy: ' + p.dad : ''}
          </div>
        </div>
        <div className="bioRight">
          {active && (
            <button
              className="btn"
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
            onClick={() => {
              g.starred = fav ? g.starred.filter((i) => i !== p.id) : [...g.starred, p.id]
              save()
            }}
          >
            <Star size={16} fill={fav ? '#ffc730' : 'none'} />
            {t('Follow', '追跡')}
          </button>
        </div>
      </div>
      <div className="tabs">
        {[
          t('Overview', '概要'),
          t('Family', '家族'),
          t('History & notes', '履歴・メモ'),
          t('Predictions', '記者予想'),
        ]
          .slice(0, active ? 4 : 3)
          .map((s, i) => (
            <button key={s} className={tab === i ? 'active' : ''} onClick={() => setTab(i)}>
              {s}
            </button>
          ))}
      </div>
      <div className="pad">
        {tab === 0 && (
          <div className="two">
            <Report p={p} />
            <div>
              {active ? (
                <>
                  <h3>
                    {t('School race', '志望校')} · {deadline(g, ja, p)}
                  </h3>
                  <Interest p={p} />
                  {bids(g, p)
                    .slice(0, 6)
                    .map(({ i, amount, pull }, n) => (
                      <div className="line" key={i}>
                        <span className="row">
                          {n + 1}
                          <Mark i={i} />
                          {S[i].name}
                        </span>
                        <strong>{(known || g.me === i) && amount >= 0 ? money(amount) : '—'}</strong>
                      </div>
                    ))}
                  <p>
                    {t('Market', '相場')} {money(p.ask)} ·{' '}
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
                    {money(p.nil)} {p.deal ? ' · ' + t('Through ', '契約 ') + p.deal : ''}{' '}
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
              <button className="btn primary" onClick={() => open('clip', p)}>
                <Play size={15} /> {t('Watch film', '映像を見る')}
              </button>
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
        {recruit && (
          <>
            <div className="line">
              <strong>
                {g.hours}h · ${g.expenses}K
              </strong>
              <span>
                {t('Contacts', '接触回数')} · {p.calls}
              </span>
              <Badge p={p} />
            </div>
            <div className="row actions">
              {(
                [
                  'scout',
                  'film',
                  'message',
                  'call',
                  'coach',
                  'family',
                  'visit',
                  'camp',
                  'offer',
                ] as Act[]
              ).map((a) => (
                <ActButton key={a} a={a} p={p} />
              ))}
            </div>
          </>
        )}
      </div>
    </Shell>
  )
}
export function Deal({ p, view }: { p: Player; view: View }) {
  const { t, g, save, close } = useGame(),
    retain = view === 'retain',
    offer = view === 'offer' || retain
  const [amount, set] = useState(retain ? raiseNeeded(g, p) : p.offer >= 0 ? p.offer : p.ask),
    [pledge, promise] = useState(p.pledge),
    [term, years] = useState(p.term || 1),
    [bonus, setBonus] = useState(p.bonus || 0)
  const a = view as Act
  const err = locked(g, p, a, amount, bonus)
  function submit(v: number) {
    const reply = act(g, p, a, v, pledge, term, bonus)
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
          <>
            <p>
              {t('Market estimate', '推定相場')} · {money(p.ask)}
            </p>
            <label>
              {retain
                ? t('Raise ($K)', '昇給（千ドル）')
                : t('Annual NIL ($K) · 0 = walk-on', '年額（千ドル） · 0は無給')}
              <input
                type="number"
                min="0"
                value={amount}
                onChange={(e) => set(Math.max(0, Math.round(+e.target.value)))}
              />
            </label>
            {!retain && (
              <>
                <label>
                  {t('Starter bonus ($K)', '先発ボーナス（千ドル）')}
                  <input
                    type="number"
                    min="0"
                    value={bonus}
                    onChange={(e) => setBonus(Math.max(0, Math.round(+e.target.value)))}
                  />
                </label>
                <label>
                  {t('Term', '契約期間')}
                  <select value={term} onChange={(e) => years(+e.target.value)}>
                    {[1, 2, 3].map((n) => (
                      <option key={n} value={n}>
                        {n} {t('years', '年')}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('Promise', '約束')}
                  <select value={pledge} onChange={(e) => promise(+e.target.value)}>
                    {[
                      t('No promise', '約束なし'),
                      t('4 games in year one', '初年度4試合出場'),
                      t('Start a game in year one', '初年度に1試合先発'),
                      t('Maintain NIL', '契約金維持'),
                    ].map((s, i) => (
                      <option key={s} value={i}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  {t(
                    'Coaches control the lineup. Unfulfilled promises cost trust. Money is reserved at commitment.',
                    '起用はHCが決定。約束違反で信頼が低下。資金は内定時に確保。',
                  )}
                </p>
              </>
            )}
            <h3>
              {t('Remaining if accepted', '受諾後の残額')} · {money(margin(g) - amount - bonus)}
            </h3>
            <button className="btn primary" disabled={!!err} onClick={() => submit(amount)}>
              {t('Confirm', '決定')} · 2h
            </button>
          </>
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

function filmArt(position: string) {
  if (position === 'QB') return 'qb'
  if (position === 'K' || position === 'P') return 'tile sideline'
  if (['WR', 'TE', 'CB', 'S'].includes(position)) return 'tile catch'
  if (position === 'RB' || position === 'LB') return 'scene gameday'
  return 'tile linePlay'
}

export function Films() {
  const { t, g, open, save } = useGame()
  return (
    <Panel title={t('Film submissions', '売り込み映像')}>
      <div className="gallery">
        {g.films
          .map((id) => locate(g, id))
          .filter((p) => !!p && p.chosen < 0)
          .map(
            (p) =>
              p && (
                <article key={p.id}>
                  <button className={'thumb ' + filmArt(P[p.pos])} onClick={() => open('clip', p)}>
                    <Play fill="white" />
                  </button>
                  <Person p={p} />
                  <p>
                    <Stars n={p.stars} /> #{p.rank}
                  </p>
                  <div className="row">
                    <ActButton p={p} a="film" />
                    <button
                      className="btn"
                      onClick={() => {
                        g.films = g.films.filter((i) => i !== p.id)
                        g.starred.push(p.id)
                        save()
                      }}
                    >
                      {t('Pass', '見送り')}
                    </button>
                  </div>
                </article>
              ),
          )}
      </div>
      {!g.films.some((id) => locate(g, id)?.chosen === -1) && (
        <p className="pad">
          {t(
            'All caught up. Open a player file to replay clips.',
            '確認済み。選手画面から再生できます。',
          )}
        </p>
      )}
    </Panel>
  )
}
