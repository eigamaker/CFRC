import { appearance, dyes, Face, Head, ink, Jersey, skinTones } from './character'
import { colors } from './ui'
import type { CoachStyle, Game } from './engine'

export const starter: CoachStyle = {
  hair: 5,
  skin: 5,
  dye: 1,
  glasses: false,
  beard: true,
  headset: false,
}

export function Coach({ game, size }: { game: Game; size: number }) {
  return game.avatar ? (
    <Portrait style={{ ...game.avatar, headset: false }} team={game.me} size={size} />
  ) : (
    <Face n={8 + game.bg} adult size={size} />
  )
}

export function Portrait({ style, team, size }: { style: CoachStyle; team: number; size: number }) {
  const [fabric, accent] = colors(team)
  const look = {
    ...appearance(style.hair + 8, style.hair, true),
    ...style,
    skin: skinTones[style.skin],
    dye: dyes[style.dye],
    mother: style.hair >= 8,
    earring: style.hair >= 8,
    band: false,
    paint: false,
    freckles: false,
  }
  return (
    <svg aria-hidden="true" className="face" viewBox="0 0 160 160" width={size} height={size}>
      <rect width="160" height="160" fill="#ffc633" />
      <path d="M0 0H129L0 92ZM0 98L160 0V12L0 110Z" fill="#ffe68a" />
      <path d="M0 160L160 67V160Z" fill="#ec941a" />
      <g transform="translate(14 9) scale(.825)">
        <Jersey look={look} team={fabric} accent={accent} />
        <Head look={look} />
        {style.headset && (
          <g fill="#293a43" stroke={ink} strokeWidth="4">
            <path d="M23 85V67C23 -8 137 -8 137 67V85" fill="none" strokeWidth="10" />
            <path d="M23 78V67C23 -8 137 -8 137 67V78" fill="none" stroke="#596877" strokeWidth="4" />
            {[0, 1].map((side) => (
              <g key={side} transform={side ? 'translate(160 0) scale(-1 1)' : ''}>
                <rect x="13" y="69" width="25" height="40" rx="10" />
                <path d="M25 73V105" stroke="#87939d" strokeWidth="3" />
              </g>
            ))}
            <path d="M135 94Q135 132 100 124" fill="none" strokeWidth="6" />
            <rect x="88" y="118" width="21" height="11" rx="5" />
          </g>
        )}
      </g>
    </svg>
  )
}
