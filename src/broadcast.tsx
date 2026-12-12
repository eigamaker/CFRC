import { ChevronRight, Trophy, RotateCcw } from 'lucide-react'
import { memo, useEffect, useState } from 'react'
import { appearance, Head, ink, Jersey, type Expression, type Look } from './character'
import { lines } from './ceremony'
import { locate, momentNames, rnd, type Story } from './engine'
import { schools, positions } from './schools'
import { reveal } from './sound'
import { colors, Shell, starText, useGame } from './ui'

const resultAt = 10.8
const end = 12.4
const clamp = (n: number) => Math.min(1, Math.max(0, n))
function ease(value: number) {
  const x = clamp(value)
  return x * x * (3 - 2 * x)
}
function between(a: number, b: number, t: number) {
  return a + (b - a) * t
}
type Point = { x: number; y: number }
function mix(a: Point, b: Point, t: number) {
  return { x: between(a.x, b.x, t), y: between(a.y, b.y, t) }
}
const translate = ({ x, y }: Point) => `translate(${x} ${y})`

function useClock(instant: boolean) {
  const [seconds, set] = useState(instant ? end : 0)
  const [take, restart] = useState(0)
  const done = seconds >= end
  useEffect(() => {
    if (done) return
    const start = performance.now()
    let frame = 0,
      last = 0
    function tick(now: number) {
      if (now - last >= 30) {
        set(Math.min(end, (now - start) / 1000))
        last = now
      }
      if (now - start < end * 1000) frame = requestAnimationFrame(tick)
      else set(end)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [take, done])
  return {
    seconds,
    skip: () => set(end),
    again: () => {
      set(0)
      restart((n) => n + 1)
    },
  }
}

function Cap({ school }: { school: number }) {
  const [fabric, trim] = colors(school)
  return (
    <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
      <ellipse cx="0" cy="-71" rx="9" ry="5" fill={trim} />
      <path d="M-57 -8 Q-57 -71 0 -71 Q57 -71 57 -8Z" fill={fabric} />
      <path d="M-56 -9Q-52 -55 -12 -68Q-37 -47 -34 -10Z" fill="#fff" opacity=".17" stroke="none" />
      <path d="M54 -9Q53 -54 12 -68Q37 -47 34 -10Z" fill={ink} opacity=".52" stroke="none" />
      <path
        d="M-36 -9Q-35 -53 -7 -69M36 -9Q35 -53 7 -69"
        stroke="#fff"
        opacity=".3"
        strokeWidth="1.6"
        strokeDasharray="4 3"
        fill="none"
      />
      <text
        textAnchor="middle"
        y="-23"
        fill={trim}
        fontFamily="Barlow Condensed"
        fontWeight="800"
        fontStyle="italic"
        fontSize={schools[school].abbr.length > 2 ? 29 : 34}
        stroke="none"
      >
        {school === 0 ? 'ORE' : schools[school].abbr}
      </text>
      <path d="M-56 -15Q0 -23 56 -15L65 -4Q65 4 50 4Q0 -4 -50 4Q-65 4 -65 -4Z" fill={fabric} />
      <path d="M-62 -2Q0 -12 62 -2" stroke={trim} strokeWidth="3" fill="none" />
    </g>
  )
}

// Shoulder and hand positions determine the elbow on a pair of fixed-length arm segments.
function Arm({ side, hand, look }: { side: number; hand: Point; look: Look }) {
  const shoulder = { x: 400 + side * 84, y: 224 }
  const dx = hand.x - shoulder.x,
    dy = hand.y - shoulder.y
  const span = Math.max(1, Math.hypot(dx, dy))
  // When the wrist passes shoulder height the elbow turns away from the camera.
  const bend = Math.sqrt(Math.max(0, 94 ** 2 - span ** 2 / 4)) * Math.tanh(dy / 29)
  const elbow = {
    x: shoulder.x + dx / 2 + (side * dy * bend) / span,
    y: shoulder.y + dy / 2 - (side * dx * bend) / span,
  }
  const sleeve = mix(shoulder, elbow, 0.7)
  const segment = (a: Point, b: Point, width: number, shade: string) => (
    <g strokeLinecap="round">
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ink} strokeWidth={width + 7} />
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={shade} strokeWidth={width} />
    </g>
  )
  return (
    <g>
      {segment(shoulder, elbow, 46, look.skin[1])}
      {segment(shoulder, sleeve, 55, '#125847')}
      {segment(elbow, hand, 36, look.skin[0])}
      <path
        d={`M${elbow.x} ${elbow.y + 9}L${hand.x} ${hand.y + 4}`}
        stroke={look.skin[1]}
        strokeWidth="10"
        strokeLinecap="round"
      />
    </g>
  )
}
function Hand({ side, point, look }: { side: number; point: Point; look: Look }) {
  return (
    <g
      transform={translate(point) + ' scale(' + side + ' 1)'}
      stroke={ink}
      strokeWidth="3"
      strokeLinejoin="round"
    >
      <path
        d="M3 16Q25 9 16 -9L5 -19L-13 -19Q-21 -15 -17 -10Q-24 -6 -19 0Q-21 7 -13 8Q-10 18 3 16Z"
        fill={look.skin[0]}
      />
      <path d="M-16 -10L1 -10L5 -6M-18 -1L-2 -1L3 3M-14 8L-3 8" fill="none" strokeWidth="2" />
      <path d="M12 -11L0 -19Q-9 -17 -6 -12L2 -6" fill={look.skin[2]} />
    </g>
  )
}

const Crowd = memo(function Crowd({
  id,
  conflict,
  won,
}: {
  id: number
  conflict: boolean
  won: boolean
}) {
  return (
    <>
      {[-1, 1].map((side) => {
        const face = (id % 8) + (side > 0 ? 8 : 0)
        const look = appearance(face, face, true)
        return (
          <g key={side} transform={`translate(${side < 0 ? 109 : 563} ${won ? 67 : 75}) scale(.8)`}>
            <Jersey look={look} team="#354056" />
            <Head look={look} mood={won ? (conflict && side < 0 ? 'sad' : 'grin') : 'waiting'} />
          </g>
        )
      })}
    </>
  )
})

const seatX = (i: number, count: number) => 400 + (i - (count - 1) / 2) * 174
const tableY = 293
const crown = { x: 400, y: 100 }
const atRest = (side: number) => ({ x: 400 + side * 93, y: 331 })
function capMotion(start: Point, side: number, t: number) {
  const rise = ease((t - 9) / 0.92),
    land = ease((t - 9.92) / 0.88)
  // The brim sweeps clear of the face before the cap settles over the hair.
  const high = { x: 400 + side * 98, y: 87 }
  const p = mix(mix(start, high, rise), crown, land)
  p.y -= Math.sin(land * Math.PI) * 9
  return p
}
function Stage({ e, actor, t }: { e: Story; actor: Actor; t: number }) {
  const scene = e.scene ?? 0
  const finalists = e.finalists ?? []
  const winner = finalists.indexOf(e.win ?? -1)
  const ceremony = winner >= 0 && scene !== 6
  const look = appearance(actor.face, actor.id)
  const chosen = { x: seatX(winner, finalists.length), y: tableY }
  const side = chosen.x < 400 ? -1 : 1
  const cap = capMotion(chosen, side, t)
  const show = t >= resultAt
  const phone = scene === 6 || scene === 11
  const draft = scene === 12
  const feint = scene === 1 && finalists.length > 1
  const fake = winner === 0 ? finalists.length - 1 : 0
  const fakeSide = seatX(fake, finalists.length) < 400 ? -1 : 1
  const hesitate = ease((t - 5.5) / 0.8) - ease((t - 7) / 0.7)
  const reach = ease((t - 7.65) / 1.15) - ease((t - 11.3) / 0.9)
  const grip = { x: cap.x + side * 51, y: cap.y - 6 }
  const hands = [-1, 1].map((s) => {
    let hand = atRest(s)
    if (phone && s === 1) return mix(hand, { x: 487, y: 167 }, ease(t / 0.92))
    if (draft) return mix(hand, { x: 400 + s * 114, y: 213 }, ease((t - 9.5) / 1.4))
    if (feint && s === fakeSide) hand = mix(hand, { x: seatX(fake, finalists.length), y: 218 }, hesitate)
    if (ceremony && s === side) {
      hand = mix(hand, grip, reach)
      hand.y -= Math.sin(reach * Math.PI) * (show ? 16 : 62)
      if (show) hand.x += side * Math.sin(reach * Math.PI) * 82
    }
    return hand
  })
  const glance = feint ? fakeSide * hesitate : Math.sin(t * 1.65)
  const gaze =
    show || phone || draft
      ? 0
      : between(glance, Math.sign(chosen.x - 400), ease((t - 7.3) / 0.6)) * (1 - ease((t - 9) / 0.9))
  const speaking = t > 1.5 && t < 7.7 && Math.sin(16 * t) > 0.04
  const expression: Expression = show
    ? scene === 11
      ? 'sad'
      : 'grin'
    : speaking
      ? 'speaking'
      : 'waiting'
  const headTilt = show ? 0 : 4 * gaze
  const blink = [1.2, 3.8, 6.2, 9.7, 11.45].some((n) => t >= n && t < n + 0.13)
  const nod = show ? 0 : Math.sin(t * 4) * 1.6 + ease((t - 7.8) / 0.6) * 5 - ease((t - 9.5) / 0.5) * 5
  return (
    <svg aria-hidden="true" className="stage" viewBox="0 0 800 350">
      {(scene === 2 || scene === 8 || scene === 3) && (
        <Crowd id={actor.id} conflict={scene === 2} won={show} />
      )}
      <g transform="translate(300 23) scale(1.25)">
        <Jersey look={look} />
      </g>
      <g transform={`translate(400 ${23 + nod}) rotate(${headTilt} 0 125) scale(1.25) translate(-80 0)`}>
        <Head look={look} mood={expression} gaze={gaze * 3} cap={ceremony && t >= 10.45} blink={blink} />
      </g>
      {hands.map((hand, i) => (
        <Arm key={i} look={look} side={i ? 1 : -1} hand={hand} />
      ))}
      <path d="M0 269H800V350H0Z" fill="#162438" stroke={ink} strokeWidth="6" />
      <path d="M0 272H800V299H0Z" fill="#47536b" />
      {ceremony &&
        finalists.map((school, i) => {
          const x = seatX(i, finalists.length)
          const lifted = i === winner && t >= 9
          return (
            <g key={school}>
              {!lifted && (
                <>
                  <ellipse cx={x} cy={tableY} rx="72" ry="6" fill="#101425" />
                  <g transform={`translate(${x} ${tableY})`}>
                    <Cap school={school} />
                  </g>
                </>
              )}
            </g>
          )
        })}
      {phone && (
        <rect
          x={hands[1].x - 26}
          y={hands[1].y - 66}
          width="41"
          height="85"
          rx="8"
          transform={`rotate(-10 ${hands[1].x} ${hands[1].y})`}
          stroke="#8396ac"
          strokeWidth="4"
          fill={ink}
        />
      )}
      {ceremony && t >= 9 && (
        <g transform={translate(cap)}>
          <Cap school={e.win!} />
        </g>
      )}
      {draft && (
        <g transform={`translate(400 ${hands[0].y})`}>
          <path
            d="M-120 0L-40 -10Q0 20 40 -10L120 0L150 49L104 66L90 48V190H-90V48L-104 66L-150 49Z"
            fill="#08533e"
            stroke={ink}
            strokeWidth="6"
          />
          <text
            x="0"
            y="44"
            fill="#ffda54"
            fontFamily="Barlow Condensed"
            fontSize="30"
            fontWeight="800"
            textAnchor="middle"
          >
            {actor.name.split(' ').at(-1)?.toUpperCase()}
          </text>
          <text
            x="0"
            y="84"
            fill="white"
            fontFamily="Barlow Condensed"
            fontSize="48"
            fontWeight="800"
            textAnchor="middle"
          >
            1
          </text>
        </g>
      )}
      {hands.map((hand, i) => (
        <Hand key={i} point={hand} side={i ? 1 : -1} look={look} />
      ))}
      <rect y="302" width="800" height="48" fill="#162438" />
      <path d="M0 302H800" stroke="#febc44" strokeWidth="3" />
      {ceremony &&
        finalists.map((school, i) => {
          const x = seatX(i, finalists.length)
          return (
            <g key={school} opacity={show && i !== winner ? 0.45 : 1}>
              <rect x={x - 82} width="164" height="36" y="310" fill={colors(school)[0]} rx="4" />
              <text
                x={x}
                y="335"
                textAnchor="middle"
                fontFamily="Barlow Condensed"
                fontSize={schools[school].name.length > 14 ? 16 : 20}
                fontWeight="700"
                fill="#fff"
              >
                {schools[school].name.toUpperCase()}
              </text>
            </g>
          )
        })}
      {!phone &&
        [-1, 1].map((s) => (
          <g
            key={s}
            transform={`translate(${400 + 325 * s} 296) scale(${s} 1)`}
            stroke={ink}
            strokeWidth="8"
          >
            <path fill="none" d="M0 0V-20L-55 -98" />
            <path d="M-28 -1H28" />
            <rect
              x="-14"
              y="-26"
              rx="13"
              width="28"
              height="56"
              fill="#49576a"
              transform="translate(-60 -100) rotate(-52)"
              strokeWidth="5"
            />
          </g>
        ))}
    </svg>
  )
}

const Confetti = memo(function Confetti() {
  return (
    <div className="streamers" aria-hidden="true">
      {Array.from({ length: 62 }, (_, i) => (
        <i
          key={i}
          style={{
            left: rnd(i, 65) * 100 + '%',
            animationDuration: 1.9 + rnd(i, 93) * 2 + 's',
            animationDelay: rnd(i, 44) * 0.8 + 's',
            background: ['#ffdc46', '#fff', '#39e9bd', '#ff7755'][i % 4],
          }}
        />
      ))}
    </div>
  )
})

type Actor = NonNullable<Story['actor']>
export function EventView({ e }: { e: Story }) {
  const { g, t, close, ja } = useGame()
  const actor = e.actor ?? (e.pid ? locate(g, e.pid) : undefined)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const { seconds, again, skip } = useClock(reduced || !!localStorage.quick)
  const i = e.scene ?? 0
  const show = seconds >= resultAt
  const school = e.win !== undefined ? schools[e.win] : undefined
  const title =
    i === 12
      ? 'Draft Night'
      : i === 13
        ? 'National Honors'
        : i === 11
          ? 'Recruiting Update'
          : 'Decision Day'
  const success = i === 12 || i === 13 || e.win === (e.program ?? g.me)
  useEffect(() => {
    if (show) reveal(success)
  }, [show, success])
  const part = seconds < 1.5 ? 0 : seconds < 5 ? 1 : 2
  const headline = actor?.name ?? title
  const quote = part ? t(...lines[i][part - 1]) : (momentNames[i]?.[ja ? 1 : 0] ?? title)
  const decision = i < 11 && school
  const subtitle = show ? (decision ? school.name : e.title[ja ? 1 : 0]) : quote
  return (
    <Shell title={'RC NETWORK   /   ' + title} wide cls="broadcast">
      <div className={'studio' + (show ? ' announced' : '')}>
        <div className="venue">
          <div className="onAir">
            {i === 6 ? 'PRIVATE CALL' : title.toUpperCase()} · {e.year}
          </div>
          {actor ? (
            <Stage e={e} actor={actor} t={seconds} />
          ) : (
            <div className="titleStage">
              <Trophy size={110} />
            </div>
          )}
          {show && success && !reduced && <Confetti />}
        </div>
        <section className="lowerThird">
          <div className="talent">
            {actor && (
              <div>
                {positions[actor.pos]} · {actor.state} <span>{starText(actor.stars)}</span>
              </div>
            )}
            <h1>{headline}</h1>
          </div>
          <div className="quote" aria-live="polite" key={show ? 'end' : part}>
            {show && decision && <small>{t('Committed to', '進学先')}</small>}
            <strong>{subtitle}</strong>
            {show && <p>{t(...e.body)}</p>}
          </div>
        </section>
        <div className="runway">
          <i style={{ width: clamp(seconds / resultAt) * 100 + '%' }} />
        </div>
        <div className="showControls">
          {show && !reduced && (
            <button className="replay" onClick={again}>
              <RotateCcw size={15} />
              {t('Replay', 'もう一度')}
            </button>
          )}
          <button className="btn gold" onClick={show ? close : skip}>
            {show ? t('Continue', '続ける') : t('Reveal now', '結果を見る')} <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </Shell>
  )
}
