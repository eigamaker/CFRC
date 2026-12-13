import { useState } from 'react'
import { money } from './engine'
import { recruiters, invest, skillPoints, type Skill, type RecruiterRow } from './recruiter'
import { useGame, Mark, Toggle } from './ui'
import { schools as S, states } from './schools'

export function RecruiterTable({ query, individual }: { query: string; individual: boolean }) {
  const { g, t } = useGame()
  const [value, sort] = useState(false),
    [year, select] = useState(0)
  const chosen = g.reviews?.find((r) => r.year === (year || g.year))
  const rows = chosen?.rows ?? recruiters(g)
  const school = chosen?.school ?? g.me
  const own = rows.find((r) => r.school === school)!
  const visible = (
    value && individual ? [...rows].sort((a, b) => (a.valueRank || 999) - (b.valueRank || 999)) : rows
  ).filter((r) => (S[r.school].name + ' ' + r.name).toLowerCase().includes(query.toLowerCase()))
  return (
    <>
      <div className="leagueBar row">
        {individual && (
          <>
            <Toggle on={!value} click={() => sort(false)}>
              {t('Class quality', '獲得力')}
            </Toggle>
            <Toggle on={value} click={() => sort(true)}>
              {t('NIL value', 'NIL効率')}
            </Toggle>
          </>
        )}
        <select aria-label="Recruiting season" value={year} onChange={(e) => select(+e.target.value)}>
          <option value={0}>
            {g.year} · {g.week >= 44 ? t('Final', '確定') : t('Live', '速報')}
          </option>
          {g.reviews
            ?.filter((r) => r.year !== g.year)
            .map((r) => (
              <option key={r.year} value={r.year}>
                {r.year}
              </option>
            ))}
        </select>
        <b className="leadStat">
          {S[school].name} · #{own.rank || '—'} {individual && ' / NIL #' + (own.valueRank || '—')}
        </b>
      </div>
      <p className="leagueNote">
        {individual && value
          ? t(
              'Points per $1M of annual NIL plus a $1M base. Five signings required for a value rank.',
              '得点 ÷（NIL年額＋100万ドル）。単位は100万ドル。5人以上で効率順位の対象。',
            )
          : t(
              'Best 20 high school recruits · 5★ 40 pts · 4★ 20 · 3★ 8 · 2★ 3 · 1★ 1. Transfers excluded.',
              '高校生上位20人の合計 · ★5 40点 · ★4 20点 · ★3 8点 · ★2 3点 · ★1 1点。移籍は対象外。',
            )}
      </p>
      <div className="scroll" key={[year, value, individual].join(':')}>
        <table>
          <thead>
            <tr>
              <th>{t('Rank', '順位')}</th>
              {individual && <th>{t('Recruiter', '担当者')}</th>}
              <th>{t('Program', '大学')}</th>
              <th>{t('Recruits', '人数')}</th>
              <th>4–5★</th>
              <th>Avg ★</th>
              <th>{t('Points', '得点')}</th>
              <th>{t('Annual NIL', 'NIL年額')}</th>
              {individual && (
                <>
                  <th>{t('NIL / pt', 'NIL / 点')}</th>
                  <th>{t('Value', '効率')}</th>
                  <th>{value ? t('Class #', '獲得順位') : t('Value #', '効率順位')}</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.school} className={r.school === school ? 'highlight' : ''}>
                <td className="leadStat">{(individual && value ? r.valueRank : r.rank) || '—'}</td>
                {individual && (
                  <td>
                    <b>{r.name}</b>
                  </td>
                )}
                <td>
                  <span className="row">
                    <Mark i={r.school} />
                    {S[r.school].name}
                  </span>
                </td>
                <td>{r.count}</td>
                <td>{r.elite}</td>
                <td>{r.count ? (r.stars / r.count).toFixed(2) : '—'}</td>
                <td className={individual && value ? '' : 'leadStat'}>{r.score}</td>
                <td>{money(r.cost)}</td>
                {individual && (
                  <>
                    <td>
                      {r.score
                        ? '$' + Math.round((r.cost * 1000) / r.score).toLocaleString('en-US')
                        : '—'}
                    </td>
                    <td className={value ? 'leadStat' : ''}>{r.valueRank ? r.efficiency : '—'}</td>
                    <td>{(value ? r.rank : r.valueRank) || '—'}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
export function Development() {
  const { g, t, go, save } = useGame()
  const [state, select] = useState(g.home)
  const points = skillPoints(g)
  const latest = g.reviews?.[0]
  const own = (latest?.year === g.year ? latest.rows : recruiters(g)).find((r) => r.school === g.me)!
  function add(skill: Skill) {
    if (invest(g, skill, state)) save(['Skill upgraded', 'スキル強化'])
  }
  function honors(row: RecruiterRow) {
    const badges = []
    if (row.rank === 1) badges.push(t('Recruiter of the Year', '最優秀リクルーター'))
    else if (row.rank && row.rank <= 10) badges.push(t('Top 10 Recruiter', '全米トップ10リクルーター'))
    if (row.valueRank && row.valueRank <= 10)
      badges.push(
        row.valueRank === 1
          ? t('NIL Value Leader', '最優秀NIL効率賞')
          : t('Top 10 NIL Value', 'NIL効率トップ10'),
      )
    return badges.join(' · ')
  }
  return (
    <div className="pad development">
      <button className="reviewStrip" onClick={() => go('world', 'recruiters')}>
        <span>
          {g.year} · {t('Recruiter rankings', '担当者ランキング')} ↗
        </span>
        <b>
          #{own.rank || '—'} <small> / NIL #{own.valueRank || '—'}</small>
        </b>
      </button>
      <h3>
        {t('Skill points', 'スキルポイント')} · {points} <small>{g.xp % 60}/60 XP</small>
      </h3>
      {(['evaluation', 'pitch', 'pipeline'] as const).map((skill, i) => {
        const level = g.skills?.[skill] ?? 0
        const local = g.pipeline[state] ?? 0
        return (
          <div className="skillLine" key={skill}>
            <div>
              <b>{[t('Evaluation', '評価力'), t('Persuasion', '交渉力'), t('Pipeline', '人脈')][i]}</b>
              <small>
                {
                  [
                    t('+3 scouting & film per level', '調査・映像評価 +3'),
                    t('+1 on calls and visits', '電話・訪問の関心 +1'),
                    t('+3 local ties, up to 15', '州の個人人脈 +3、上限15'),
                  ][i]
                }
              </small>
            </div>
            {i === 2 ? (
              <select aria-label="Pipeline state" value={state} onChange={(e) => select(e.target.value)}>
                {states.map((st) => (
                  <option key={st}>{st}</option>
                ))}
              </select>
            ) : null}
            <b>{i === 2 ? local + '/15' : level + '/5'}</b>
            <button
              aria-label={'Upgrade ' + skill}
              className="btn"
              disabled={g.fired || !points || (i === 2 ? local >= 15 : level >= 5)}
              onClick={() => add(skill)}
            >
              +1
            </button>
          </div>
        )
      })}
      <h3>{t('Season honors', '年度別の称号')}</h3>
      {!latest && (
        <small>
          {t(
            'After the portal closes, class quality and NIL value unlock job offers.',
            '移籍市場終了時、獲得力とNIL効率が転職オファーに反映されます。',
          )}
        </small>
      )}
      {g.reviews?.map((r) => {
        const row = r.rows.find((team) => team.school === r.school)!
        return (
          <div className="honor" key={r.year}>
            <b>
              {r.year} · {S[r.school].name}
            </b>{' '}
            · #{row.rank || '—'} / NIL #{row.valueRank || '—'}
            <strong>{honors(row)}</strong>
          </div>
        )
      })}
    </div>
  )
}
