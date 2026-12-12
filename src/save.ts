import { schools as S } from './schools'
import type { Game } from './engine'

export function valid(data: any): data is Game {
  return (
    data?.version === 1 &&
    typeof data.name === 'string' &&
    Number.isInteger(data.me) &&
    !!S[data.me] &&
    (!data.avatar ||
      (Number.isInteger(data.avatar.hair) &&
        data.avatar.hair >= 0 &&
        data.avatar.hair < 11 &&
        [data.avatar.skin, data.avatar.dye].every((i) => Number.isInteger(i) && i >= 0 && i < 8))) &&
    data.teams?.length === S.length &&
    !!data.teams[data.me]?.players &&
    data.pool?.length >= 5000 &&
    Array.isArray(data.board) &&
    Array.isArray(data.mail) &&
    data.week >= 1 &&
    data.week <= 52
  )
}
