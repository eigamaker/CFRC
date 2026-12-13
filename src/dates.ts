import type { Game, Player } from './engine'

type Season = Pick<Game, 'year' | 'week'> & { day?: number }
// The recruiting year starts on the first Monday in February. The ten-day
// portal runs into week 50, so its first post-portal turn starts on Thursday.
export function seasonDate(year: number, week: number, day = 1) {
  const first = new Date(Date.UTC(year, 1, 1)).getUTCDay()
  const offset = week === 49 ? Math.max(0, day - 1) : week === 50 ? 3 : 0
  return new Date(Date.UTC(year, 1, 1 + ((8 - first) % 7) + (week - 1) * 7 + offset))
}
const formatters = [false, true].flatMap((ja) =>
  [false, true].map(
    (short) =>
      new Intl.DateTimeFormat(ja ? 'ja-JP' : 'en-US', {
        timeZone: 'UTC',
        month: 'short',
        day: 'numeric',
        year: short ? undefined : 'numeric',
      }),
  ),
)
export function date(g: Season, ja: boolean, week?: number, short = false, day = 1) {
  return formatters[Number(ja) * 2 + Number(short)].format(
    seasonDate(g.year, week ?? g.week, week === undefined ? g.day : day),
  )
}
export const deadline = (g: Season, ja: boolean, p: Pick<Player, 'portal' | 'due'>) =>
  p.portal ? date(g, ja, 49, true, p.due) : date(g, ja, p.due, true)
