import { ArrowRight, ChevronRight, Mail } from 'lucide-react'
import { actions, money, type Game } from './engine'
import { date, deadline } from './dates'
import { schools, positions } from './schools'
import { Face, Mark, Shell, useGame } from './ui'
import './weekly.css'

export function WeekReport({ report: r }: { report: NonNullable<Game['lastWeek']> }) {
  const { g, t, profile, ja, go, close } = useGame()
  const daily = r.start.day > 0
  const title = daily ? t('Portal report', '移籍市場レポート') : t('Week in review', '週間レポート')
  const metrics = [
    [t('Players targeted', '対応選手'), r.contacted],
    [t('Reports improved', '評価進展'), r.evaluated],
    [t('New commits', '新規内定'), r.won],
    [t('Office costs', '活動費支出'), r.expenses ? money(r.expenses) : '$0'],
  ]
  return (
    <Shell title={title} wide cls="weekReport">
      <div className="weekRibbon">
        <Mark i={g.me} big />
        <div>
          <small>
            {schools[g.me].name} · {t('Recruiting office', 'リクルーティング部')}
          </small>
          <h3>
            {date(r.start, ja, undefined, true)} <ArrowRight size={20} /> {date(r.end, ja)}
          </h3>
        </div>
        <div>
          <small>{t('Time used', '使用時間')}</small>
          <strong>{r.hours}h</strong>
        </div>
      </div>
      <div className="weekMetrics">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <small>{label}</small>
            <b>{value}</b>
          </div>
        ))}
      </div>
      <div className="weekBody">
        {r.rows.length > 0 ? (
          <>
            <div className="weekLine weekLabels">
              <span>{t('Player / Action', '選手・行動')}</span>
              <span>{t('Interest', '関心')}</span>
              <span>{t('Confidence', '評価確度')}</span>
              <span>{t('Outcome', '結果')}</span>
            </div>
            {r.rows.map((p) => {
              const labels = [...new Set(p.actions)].map((a) =>
                a === 'reply'
                  ? t('Inbox reply', '返信')
                  : a === 'status'
                    ? t('Offer status', '保留変更')
                    : a === 'familyReply'
                      ? t('Family negotiation', '家族と交渉')
                      : actions[a][ja ? 3 : 2],
              )
              const evaluation = p.gain > 0
              const result =
                p.decision !== undefined
                  ? p.decision === g.me
                    ? t('Committed', '内定')
                    : p.decision < 0
                      ? t('Reopened', '内定撤回')
                      : t('Chose ', '進学先 ') + schools[p.decision].name
                  : p.actions.includes('retain')
                    ? p.retained
                      ? t('Retained', '残留')
                      : t('Counteroffer', '再交渉')
                    : p.actions.includes('nil')
                      ? money(p.offer) + t(' / year', ' / 年')
                      : p.actions.includes('offer') || p.actions.includes('status')
                        ? p.hold
                          ? t('On hold', '保留中')
                          : t('Live offer', '受諾可能')
                        : evaluation
                          ? 'OVR ' + p.ovr
                          : p.change > 0
                            ? t('Gaining ground', '関心上昇')
                            : p.change < 0
                              ? t('Losing ground', '関心低下')
                              : t('No change', '変化なし')
              return (
                <button className="weekLine" key={p.id} onClick={() => profile(p.id)}>
                  <span className="weekPerson">
                    <Face n={p.face} id={p.id} size={36} />
                    <span>
                      <b>{p.name}</b>
                      <small>
                        {positions[p.pos]} · {labels.join(' + ') || t('Tracking', '追跡中')}
                      </small>
                    </span>
                  </span>
                  <span>
                    {p.actions.includes('retain') ? (
                      '—'
                    ) : (
                      <>
                        {p.interest}%{' '}
                        {!!p.change && (
                          <b className={p.change > 0 ? 'up' : 'down'}>
                            {p.change > 0 ? '+' : ''}
                            {p.change}
                          </b>
                        )}
                      </>
                    )}
                  </span>
                  <span>
                    {p.scout ? (
                      <>
                        {p.scout}% {p.gain > 0 && <b className="up">+{p.gain}</b>}
                      </>
                    ) : (
                      '—'
                    )}
                  </span>
                  <span>
                    <b className={p.decision === g.me ? 'up' : p.decision !== undefined ? 'down' : ''}>
                      {result}
                    </b>
                    {evaluation && p.peak !== '—' && <small>POT {p.peak}</small>}
                  </span>
                  <ChevronRight size={15} />
                </button>
              )
            })}
          </>
        ) : (
          <div className="weekQuiet">
            {t('No player updates this turn.', '今ターンは選手の動きがありません。')}{' '}
            {!daily && g.week < 44 && (
              <button className="link" onClick={() => go('film')}>
                {t('Review free film', '無料で映像分析')} ↗
              </button>
            )}
          </div>
        )}
        {r.next && (
          <button className="nextDecision" onClick={() => profile(r.next!.id)}>
            <small>{t('Next decision', '次の進路決定')}</small> <b>{deadline(r.end, ja, r.next)}</b> ·{' '}
            {r.next.name} <ChevronRight size={15} />
          </button>
        )}
        {r.spotlight.length > 0 && (
          <div className="weekNotes">
            <small>{t('From the office', 'オフィスから')}</small>
            {r.spotlight.map((pair, i) => (
              <div key={i}>{t(...pair)}</div>
            ))}
          </div>
        )}
      </div>
      <footer>
        <button className="link" onClick={() => go('inbox')}>
          <Mail size={16} /> {t('Inbox', '受信箱')} · {r.mail} {t('new', '件の新着')}
        </button>
        <button className="btn gold" onClick={close}>
          {t('Continue', '続ける')} <ArrowRight size={16} />
        </button>
      </footer>
    </Shell>
  )
}
