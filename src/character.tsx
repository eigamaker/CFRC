import { memo } from 'react'
import { rnd } from './engine'

export const ink = '#141623'
export const skinTones = [
  ['#b56533', '#783524', '#f4a64b'],
  ['#824330', '#532335', '#ca7751'],
  ['#ffbf89', '#c56a4a', '#ffe2ac'],
  ['#a95939', '#6d2e2a', '#f08a4d'],
  ['#cb7748', '#943c30', '#ffbd64'],
  ['#ed9f65', '#b45136', '#ffd897'],
  ['#f5b782', '#bd624c', '#ffd59d'],
  ['#733e34', '#431f2b', '#bb7255'],
]
export const dyes = [
  ['#151924', '#384457'],
  ['#472225', '#954233'],
  ['#f8b83b', '#ffe491'],
  ['#1c2031', '#375f70'],
  ['#af421d', '#ff8032'],
  ['#422f35', '#78534a'],
  ['#242338', '#626788'],
  ['#2e2634', '#956b4e'],
]
const colors = ['#ffd14d', '#65cfb9', '#ffa071', '#9fc4ff', '#f29495', '#b7d074', '#beaaf5', '#ffd07d']

// Face is the inherited base. The permanent person id chooses individual details.
export function appearance(face: number, id: number, adult = false) {
  const variant = (salt: number, count: number) => Math.floor(rnd(id, face, salt) * count)
  const mother = adult && face < 8
  const hair = mother ? 8 + (face % 3) : face % 8
  const dye = face < 8 ? [0, 3, 2, 0, 1, 4, 3, 0][face] : variant(12, 8)
  const featured = !adult && id >= 20260001 && id <= 20260008
  const tone = face < 8 ? face : Math.floor(face / 8) * 3 + (face % 8)
  const style = featured ? [0, 1, 2, 3, 6, 4, 5, 7][id - 20260001] : variant(8, 9)
  return {
    hair,
    mother,
    adult,
    skin: skinTones[adult || featured ? face % 8 : tone % 8],
    dye: dyes[adult && face % 3 === 0 ? 6 : dye],
    background: colors[(face + variant(9, 8)) % 8],
    wide: mother ? 0 : variant(1, 3),
    band: !adult && (hair === 0 || style === 1),
    paint: !adult && (style === 0 || style === 3),
    glasses: adult ? face % 3 === 1 : style === 5,
    freckles: style === 2 || style === 4,
    earring: mother || style === 7,
    beard: adult && !mother && face % 3 !== 0,
    grin: adult || style % 3 === 0,
    eyes: variant(4, 3),
    tilt: variant(5, 7) - 3,
  }
}
export type Look = ReturnType<typeof appearance>
export type Expression = 'portrait' | 'waiting' | 'speaking' | 'grin' | 'sad' | 'angry'

const haircuts = [
  'M32 76L23 49L10 57L14 36L32 29L24 24L41 13L55 19L50 5L68 9L77 22L85 4L102 3L93 17L118 9L136 17L125 23L148 27L155 43L140 37L125 49L142 54L138 70L124 61L120 83L111 58L84 47L45 56L41 81Z',
  'M33 75Q17 70 24 53Q10 35 32 30Q30 13 51 16Q58 1 78 11Q97 -1 106 16Q129 9 132 30Q152 34 137 55Q143 72 122 77L114 52Q107 58 98 53Q85 65 72 54Q58 63 46 55L40 79Z',
  'M36 82L27 49L14 48L38 31L28 26L62 22L55 10L90 17L114 6L111 21L140 17L128 37L142 42L125 58L120 80L109 48L92 65L92 49L64 63L71 50L43 60Z',
  'M37 79L31 51Q30 17 80 17Q130 17 129 52L123 79L116 73L112 51L80 49L47 51L44 73Z',
  'M37 77Q21 67 31 46L16 52Q10 26 40 25Q54 2 73 16Q86 1 102 20Q128 6 127 32Q145 34 131 56L120 78L111 48Q96 65 75 60L88 49Q65 68 47 59Z',
  'M33 80L30 44L17 25L43 28Q53 4 90 10L87 16L122 9L113 20L142 28L124 45L122 80L114 66L109 44L64 49L46 43L43 72Z',
  'M36 78L28 45L36 25L66 13L96 14L123 26L133 48L122 79L113 55L108 43L47 43L40 74Z',
  'M35 78L23 58L32 47L15 37L41 33L43 15L59 25L75 5L87 22L109 11L112 28L138 25L129 44L144 50L124 72L116 54L91 48L80 58L68 49L45 51Z',
  'M31 77Q9 38 48 24Q55 2 88 11Q143 13 130 74L120 84Q113 48 90 42Q59 69 44 57L40 83Z',
  'M36 77Q12 71 22 52Q12 33 41 30Q38 6 62 13Q79 -2 94 12Q119 6 124 26Q153 28 138 51Q148 73 123 80Q110 72 104 51Q93 64 77 52Q58 66 44 55Z',
  'M34 70Q19 14 76 19Q135 11 127 79Q96 67 75 39Q59 67 34 70Z',
]
function Hair({ look: l }: { look: Look }) {
  const [base, light] = l.dye
  return (
    <g fill={base} stroke={ink} strokeWidth="3" strokeLinejoin="round">
      <path d={haircuts[l.hair]} />
      {l.hair === 0 && (
        <path d="M30 57L42 29L58 25L46 38L43 66L51 58L59 39L80 27L73 43L78 58L64 78L64 56L60 47L56 67L43 75L44 59M99 20L116 25L126 45L109 34L104 48L95 33Z" />
      )}
      {l.hair === 6 &&
        [0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={'M' + (50 + i * 15) + ' 44q-14 -14 4 -22l12 1q-13 9 -6 21l-1 20l-10 4z'}
            fill={base}
          />
        ))}
      <g fill={light} stroke="none">
        {l.hair === 0 ? (
          <path d="M18 39L31 32L33 36L19 47ZM45 23L51 17L56 21ZM85 17L88 6L96 6ZM101 24L114 14L127 16L112 17ZM120 27L149 32L140 34Z" />
        ) : l.hair === 3 ? (
          <path d="M37 53Q33 21 81 21Q112 21 121 37Q91 23 64 34L51 29L49 38Z" />
        ) : (
          <path d="M37 39Q52 15 83 22L62 28L76 30L47 35L44 46ZM90 24L115 22L105 26L114 35Z" />
        )}
        {l.hair === 6 &&
          [0, 1, 2, 3, 4].map((i) => <path key={i} d={'M' + (52 + i * 15) + ' 34l3 20l-5 5z'} />)}
      </g>
      {l.band && (
        <g>
          <path d="M31 55Q78 29 127 53L123 70Q80 53 36 71Z" fill="#fff6df" />
          <path
            d="M38 65L68 53L48 64L74 60L38 70ZM125 56L103 51L122 62L91 58L123 68Z"
            fill="#b7bcc9"
            stroke="none"
          />
        </g>
      )}
    </g>
  )
}

// Local coordinates keep the eye line, jaw and cap brim aligned across portraits and the stage.
export function Head({
  look: l,
  mood = 'portrait',
  blink = false,
  gaze = 0,
  cap = false,
}: {
  look: Look
  mood?: Expression
  blink?: boolean
  gaze?: number
  cap?: boolean
}) {
  const [skin, shadow, highlight] = l.skin
  const sad = mood === 'sad',
    grin = mood === 'grin' || (mood === 'portrait' && l.grin)
  const jaw = 42 - l.wide * 4
  const brow = mood === 'angry' ? 24 : sad ? -12 : l.mother ? 0 : grin ? 8 : 13
  return (
    <g stroke={ink} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" fill={skin}>
      {l.mother && <path fill={l.dye[0]} d="M27 55Q14 127 31 145L77 137L123 144Q150 136 130 49Z" />}
      {[1, -1].map((side) => (
        <g key={side} transform={side === 1 ? '' : 'translate(160 0) scale(-1 1)'}>
          <path d="M43 82C24 61 20 92 35 104L45 105Z" />
          <path fill={shadow} strokeWidth="2" d="M32 87L40 91L37 96" />
          {l.earring && (
            <circle cx="36" cy="104" r={l.mother ? 6 : 3.5} fill="#ffda52" strokeWidth="2" />
          )}
        </g>
      ))}
      <path
        d={`M36 79Q27 24 80 25Q133 24 124 79L${160 - jaw} 112L${97 + l.wide * 4} 135L88 140H72L${63 - l.wide * 4} 135L${jaw} 112Z`}
      />
      <g stroke="none">
        <path
          fill={shadow}
          d={`M40 74L41 51L119 43L122 77L114 75L110 69L98 70L107 88L119 86L105 103L${153 - jaw} 104L96 128L84 136L71 137L${jaw + 2} 112L70 130L90 130L102 115L94 108L102 94L97 87L85 82L97 69L68 67L74 83L56 70Z`}
        />
        <path fill={highlight} d="M42 92L56 94L46 102ZM80 83L76 98L81 97ZM45 67L59 64L40 74Z" />
      </g>
      {!cap && <Hair look={l} />}
      {cap && <path fill={l.dye[0]} d="M35 58L40 87L45 62H115L120 87L125 58Z" />}
      {[1, -1].map((side) => (
        <g key={side} transform={side === 1 ? '' : 'translate(160 0) scale(-1 1)'}>
          <g transform={`rotate(${brow} 58 74)`}>
            <path d="M42 73L48 67L73 70L73 76Z" fill={ink} strokeWidth={l.mother ? 1 : 2} />
          </g>
          {blink ? (
            <path d="M44 82Q57 87 70 83" fill="none" />
          ) : (
            <g>
              <path
                d={'M44 80Q56 ' + (75 - l.eyes * 2) + ' 70 84L66 90Q48 92 44 80Z'}
                fill="#fff9e7"
                strokeWidth="2.4"
              />
              <circle cx={59 + gaze * side} cy="84" r={5 + l.eyes * 0.4} fill={ink} stroke="none" />
              <circle cx={57 + gaze * side} cy="82" r="1.8" fill="white" stroke="none" />
            </g>
          )}
          {l.paint && <path d="M42 94L64 96L65 102L44 101Z" fill={ink} strokeWidth="1" />}
          {l.freckles && <path d="M49 96h1m5 4h1m3 -5h1m3 4h1" stroke={shadow} strokeWidth="2" />}
          {l.glasses && <path d="M33 78H74L70 94Q45 100 42 89L40 79H80" fill="#3faada25" />}
          {l.adult && (
            <path d="M47 92L53 94M61 106L55 114" fill="none" stroke={shadow} strokeWidth="2" />
          )}
        </g>
      ))}
      <path d="M81 90L75 101L84 102L88 100" fill={shadow} strokeWidth="2.1" />
      {l.beard && (
        <path d="M38 91L51 113L63 106H97L109 113L122 91L119 118L94 142H66L41 118Z" fill={l.dye[0]} />
      )}
      {grin ? (
        <g>
          <path
            d="M59 111Q80 116 103 108Q95 125 79 123Q67 123 59 111Z"
            fill="#fff9ee"
            strokeWidth="2.5"
          />
          <path d="M69 119L96 116L90 122L78 124Z" fill={ink} stroke="none" />
        </g>
      ) : mood === 'angry' ? (
        <g>
          <path d="M60 120Q64 106 79 107Q95 105 100 120Q80 129 60 120Z" fill="#821f36" />
          <path d="M65 114Q81 103 96 114Z" strokeWidth="1.4" fill="white" />
        </g>
      ) : mood === 'speaking' ? (
        <path d="M66 113Q80 109 95 113Q82 127 66 113Z" fill="#942f43" />
      ) : (
        <path
          d={sad ? 'M66 118Q80 109 95 118' : l.grin ? 'M66 113Q77 118 96 111' : 'M67 115L91 113'}
          fill="none"
        />
      )}
      <path d="M75 127L85 126" strokeWidth="2" opacity=".55" />
    </g>
  )
}

export function Jersey({
  look: l,
  team = '#125847',
  accent = '#ffda54',
}: {
  look: Look
  team?: string
  accent?: string
}) {
  return (
    <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
      <path d="M58 112L55 139L0 156V235H160V156L105 139L102 112Z" fill={l.skin[0]} />
      <path d="M58 117L56 135L85 154L103 131L101 115Z" fill={l.skin[1]} stroke="none" />
      <path d="M53 132L80 158L107 132L163 147L182 171L194 240H-34L-22 171L-3 147Z" fill={team} />
      <path
        d="M-3 147L50 135L36 146L9 155L-18 174ZM163 147L110 135L124 146L151 155L178 174Z"
        fill="#ffffff40"
        stroke="none"
      />
      <path d="M38 138L53 132L80 158L107 132L122 138L80 176Z" fill={accent} />
      <path
        d="M-6 159L-21 175L-23 192L-6 177ZM166 159L181 175L183 192L166 177Z"
        fill={accent}
        stroke="none"
      />
      <path
        d="M1 165L26 198L18 178L32 192L23 231H4ZM159 165L134 198L142 178L128 192L137 231H156Z"
        fill={ink}
        opacity=".48"
        stroke="none"
      />
    </g>
  )
}
export const Face = memo(function Face({
  n,
  id = n,
  size = 40,
  adult = false,
}: {
  n: number
  id?: number
  size?: number
  adult?: boolean
}) {
  const look = appearance(n, id, adult)
  return (
    <svg
      className="face"
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 160 160"
      style={{ backgroundColor: look.background }}
    >
      <path d="M0 40L100 0H160L0 84ZM0 90L160 24V35L0 100Z" fill="#fff" opacity=".35" />
      <g transform={`translate(6 6) scale(.925) rotate(${look.tilt} 80 100)`}>
        <Jersey look={look} team={adult ? '#31455b' : undefined} />
        <Head look={look} />
      </g>
    </svg>
  )
})
