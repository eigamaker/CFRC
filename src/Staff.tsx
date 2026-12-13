import { ArrowRight, Check, Handshake } from 'lucide-react'
import { Portrait } from './Coach'
import { money, spots, you } from './engine'
import { positions as P, schools, rules } from './schools'
import { Panel, Meter, useGame } from './ui'
import { backers, coachStaff, lead, meetBacker, plan, requests } from './strategy'
import { date } from './dates'

export function Needs() {
  const { g, go, t, ja } = useGame()
  const team = you(g)
  return (
    <section className="needs panel">
      <div className="briefLine">
        <button className="link" onClick={() => go('staff')}>
          HC {team.coach} · {t('Position needs', '補強指示')} <ArrowRight size={14} />
        </button>
        <span>
          {g.year + 1} · {spots(g)} {t('open spots', '空き枠')}
        </span>
      </div>
      <div className="needGrid">
        {plan(g).map((r) => (
          <button
            key={r.pos}
            className={r.need ? 'needed' : ''}
            title={
              lead(r.pos) + ' · ' + requests(team, r.pos, ja) + ' / ' + t('Find prospects', '候補検索')
            }
            onClick={() => go(g.day ? 'portal' : 'search', ':' + P[r.pos])}
          >
            {P[r.pos]} <b>{r.need}</b>
          </button>
        ))}
      </div>
    </section>
  )
}
export function Staff() {
  const { g, t, ja, go } = useGame()
  const team = you(g),
    rooms = plan(g)
  return (
    <div className="stack">
      <div className="staffGrid">
        {coachStaff(g).map((c) => {
          const top = rooms
            .filter((r) => lead(r.pos) === c.role && r.need)
            .sort((a, b) => b.need - a.need)[0]
          return (
            <section key={c.role} className="panel staffCard">
              <div className="staffBio">
                <Portrait style={c.style} team={g.me} size={68} />
                <div>
                  <span className="staffRole">
                    {c.role} · {c.scheme}
                  </span>
                  <h2>{c.name}</h2>
                </div>
              </div>
              <div className="staffStats">
                <div>
                  {t('Recruiting', '勧誘力')} <strong>{c.network}</strong>
                  <small>
                    {c.region} +{c.bonus}
                  </small>
                </div>
                <div>
                  {t('Evaluation', '評価力')} <strong>{c.evaluation}</strong>
                  <small>
                    {t('Scouting', '調査')} +{c.scout}
                  </small>
                </div>
              </div>
              <p>
                {c.role === 'HC'
                  ? t(
                      'Build a balanced class. Replace seniors first.',
                      '卒業予定者を優先して、偏りなく補強しよう。',
                    )
                  : c.role === 'OC'
                    ? t('Prioritize our offensive scheme.', '攻撃戦術に合う選手を優先してほしい。')
                    : t(
                        'Find players who fit our front and coverage.',
                        '守備隊形とカバーに合う選手を探してほしい。',
                      )}
              </p>
              {top && (
                <button
                  className="link"
                  onClick={() => go(g.day ? 'portal' : 'search', ':' + P[top.pos])}
                >
                  {P[top.pos]} × {top.need} · {requests(team, top.pos, ja)} <ArrowRight size={14} />
                </button>
              )}
            </section>
          )
        })}
      </div>
      <Panel
        title={t('Head coach’s roster plan', 'HCの編成計画') + ' · ' + (g.year + 1)}
        link={t('Pipelines', '人脈')}
        on={() => go('map')}
      >
        <p className="hint">
          {t(
            'Need = target − returners − commitments. Position targets guide recruiting. Only the overall limit is binding.',
            '必要数 = 目標 − 残留予定者 − 内定者。各ポジションの目標は目安で、上限はチーム全体に適用されます。',
          )}
        </p>
        <div className="scroll">
          <table className="dense">
            <thead>
              <tr>
                {[
                  'POS',
                  t('Coach', '担当'),
                  t('Requested type', '希望タイプ'),
                  t('Target', '目標'),
                  t('Current', '在籍'),
                  t('Seniors', '卒業予定'),
                  t('Commits', '内定'),
                  t('Type matches', 'タイプ一致'),
                  t('Need', '必要'),
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rooms.map((r) => (
                <tr key={r.pos}>
                  <td>
                    <button
                      className="link"
                      onClick={() => go(g.day ? 'portal' : 'search', ':' + P[r.pos])}
                    >
                      {P[r.pos]} ↗
                    </button>
                  </td>
                  <td>{lead(r.pos)}</td>
                  <td>{requests(team, r.pos, ja)}</td>
                  <td>{r.target}</td>
                  <td>{r.current}</td>
                  <td>{r.seniors}</td>
                  <td>{r.commits}</td>
                  <td>{r.matched}</td>
                  <td>
                    <strong className={r.need ? 'down' : ''}>{r.need}</strong>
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
export function Boosters() {
  const { g, t, go, save, profile, ja } = useGame()
  const partners = backers(g),
    focus = g.pool.find((p) => p.id === g.demand)
  return (
    <div className="stack">
      <section className="briefBanner">
        <div>
          <small>{t('Next season · projected additional NIL', '来季の追加NIL見込み')}</small>
          <h2>{money(partners.reduce((n, b) => n + b.amount, 0))}</h2>
        </div>
        <div>
          <small>{t('Current NIL budget', '今季のNIL総額')}</small>
          <h2>{money(you(g).nil)}</h2>
        </div>
        <button className="btn gold" onClick={() => go('money')}>
          {t('Finances', '予算')} <ArrowRight size={14} />
        </button>
      </section>
      <div className="staffGrid">
        {partners.map((b, i) => (
          <section key={b.id} className="panel staffCard">
            <div className="briefLine">
              <h2>{b.name}</h2>
              <Handshake size={22} />
            </div>
            <p>
              {t('Relationship', '関係')} · {b.relationship}/100
            </p>
            <Meter n={b.relationship} />
            <div className="briefLine">
              <strong>
                {t('Request', '要望')} · +{b.pct}%
              </strong>
              <span className={'pill ' + (b.done ? 'green' : '')}>
                {b.done ? <Check size={14} /> : b.progress + ' / ' + b.goal}
              </span>
            </div>
            <div className="requestText">
              {i === 0 ? (
                focus ? (
                  <button className="link" onClick={() => profile(focus.id)}>
                    {t('Sign ', '獲得希望 ')}
                    {P[focus.pos]} · {focus.name} ↗
                  </button>
                ) : (
                  t('No priority prospect', '対象選手なし')
                )
              ) : i === 1 ? (
                t('Sign two players from ', '地元選手を2人獲得 · ') + schools[g.me].state
              ) : (
                t(
                  'Sign four players who match staff requests.',
                  'コーチの希望タイプに合う選手を4人獲得。',
                )
              )}
            </div>
            {i === 0 && focus && (
              <small>{focus.chosen >= 0 ? schools[focus.chosen].name : date(g, ja, focus.due)}</small>
            )}
            <div className="briefLine">
              <span>{t('Projected', '増減見込み')}</span>
              <b>{money(b.amount)}</b>
            </div>
            <button
              className="btn primary"
              disabled={b.met || g.fired || g.hours < 3 || b.relationship === 100}
              onClick={() => {
                if (meetBacker(g, b.id)) save([b.name + ' · Relationship +5', b.name + ' · 関係 +5'])
              }}
            >
              {b.met
                ? t('Met this turn', '面談済み')
                : b.relationship === 100
                  ? t('Max relationship', '関係は最高')
                  : t('Meet · 3h / +5', '面談 · 3h / +5')}
            </button>
          </section>
        ))}
      </div>
      <Panel title={t('Funding terms', '寄付条件')}>
        <div className="pad">
          {t(
            'Meet each partner once per turn. Every 25 points above or below 50 adds or subtracts 1% of this season’s NIL budget. The request bonus is separate.',
            '各団体と1ターンに1回面談可能。関係50を基準に25ポイントごとに今季のNIL総額の1%が増減します。要望達成ボーナスは別途加算。',
          )}
          <p>
            {t(
              'At year-end, funding goes into next season’s budget and relationships change by +10 for meeting a request or −10 for missing it.',
              '年度末に決算し、来季の予算に反映。達成なら関係+10、未達なら−10。',
            )}
          </p>
          <button className="link" onClick={() => go('staff')}>
            {t('View staff requests', 'スタッフの要望を見る')} <ArrowRight size={14} />
          </button>
        </div>
      </Panel>
    </div>
  )
}
