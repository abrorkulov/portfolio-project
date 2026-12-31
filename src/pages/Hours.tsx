import { useMemo, useState } from 'react'
import { hoursPage as page } from '../data/pages'
import type { Entry } from '../data/projects'
import { useNow } from '../lib/useNow'
import { Cover, Ending, ground } from './parts'

/**
 * The main window's dial, to the numbers in Dial.cs: a full day on the ring, stars inside,
 * a sun or a moon at the current minute, and seven thin rings for the week.
 */
const S = 600
const R2 = S * 0.435
const R1 = S * 0.345
const THICK = S * 0.0205
const AIR = S * 0.005
type Seg = { app: number; from: number; to: number }

/** Minutes of an invented but ordinary day. The page says it is an example. */
const DAY: Seg[] = [
  { app: 1, from: 505, to: 550 },
  { app: 0, from: 555, to: 690 },
  { app: 4, from: 692, to: 712 },
  { app: 0, from: 715, to: 790 },
  { app: 2, from: 845, to: 875 },
  { app: 3, from: 880, to: 965 },
  { app: 0, from: 970, to: 1110 },
  { app: 1, from: 1115, to: 1180 },
  { app: 2, from: 1230, to: 1262 },
  { app: 0, from: 1265, to: 1370 },
]
const WEEK = Array.from({ length: 7 }, (_, d) =>
  DAY.filter((_, i) => (i * 7 + d * 3) % 5 !== 0).map((s, i) => ({
    app: (s.app + (d % 3 === 2 && i % 3 === 0 ? 1 : 0)) % page.apps.length,
    from: s.from + ((d * 37 + i * 11) % 60) - 30,
    to: s.to + ((d * 53 + i * 17) % 70) - 35,
  })),
)

const at = (r: number, minute: number): [number, number] => {
  const a = (minute / 1440) * Math.PI * 2
  return [S / 2 + r * Math.sin(a), S / 2 - r * Math.cos(a)]
}
const p = ([x, y]: [number, number]) => `${x.toFixed(2)} ${y.toFixed(2)}`
const arc = (r1: number, r2: number, a: number, b: number) => {
  const big = b - a > 720 ? 1 : 0
  return `M${p(at(r2, a))}A${r2} ${r2} 0 ${big} 1 ${p(at(r2, b))}L${p(at(r1, b))}A${r1} ${r1} 0 ${big} 0 ${p(at(r1, a))}Z`
}
const span = (m: number) =>
  m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`

function BigDial() {
  const { time } = useNow()
  const [week, setWeek] = useState(false)
  const [app, setApp] = useState<number | null>(null)
  const now = time ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : 0
  const light = now >= 420 && now < 1200
  const stars = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => {
        const a = ((i * 137.5) % 150) - 75
        const r = (0.42 + ((i * 0.618) % 1) * 0.5) * R1
        return {
          x: S / 2 + r * Math.sin((a * Math.PI) / 180),
          y: S / 2 - r * Math.cos((a * Math.PI) / 180),
          z: 1.2 + ((i * 7) % 4) * 0.5,
        }
      }),
    [],
  )
  const segs = week ? WEEK.flat() : DAY
  const sum = segs
    .filter((s) => app === null || s.app === app)
    .reduce((n, s) => n + s.to - s.from, 0)
  const hover = (i: number) => ({
    fill: page.apps[i].colour,
    opacity: app === null || app === i ? 1 : 0.16,
    onPointerEnter: () => setApp(i),
    onPointerLeave: () => setApp(null),
  })
  const [ox, oy] = at(R1 - S * 0.052, now)
  return (
    <div className="big-dial">
      <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={week ? page.noteWeek : page.note}>
        {week ? (
          WEEK.map((day, d) => {
            const outer = R2 - d * (THICK + AIR)
            return (
              <g key={d}>
                <circle
                  cx={S / 2}
                  cy={S / 2}
                  r={outer - THICK / 2}
                  fill="none"
                  stroke="#19333a"
                  strokeWidth={THICK}
                />
                {day.map((s, i) => (
                  <path key={i} d={arc(outer - THICK, outer, s.from, s.to)} {...hover(s.app)} />
                ))}
              </g>
            )
          })
        ) : (
          <>
            {Array.from({ length: 24 }, (_, h) => {
              // Night to noon and back, in steps rather than a blend.
              const t = (1 - Math.cos(((h + 0.5) / 24) * Math.PI * 2)) / 2
              const mix = (a: number, b: number) => Math.round(a + (b - a) * t * 0.62)
              return (
                <path
                  key={h}
                  d={arc(R1, R2, h * 60, h * 60 + 60.4)}
                  fill={`rgb(${mix(13, 44)},${mix(29, 95)},${mix(34, 96)})`}
                />
              )
            })}
            <circle cx={S / 2} cy={S / 2} r={R1 - S * 0.016} fill="#0d1d22" />
            {stars.map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y} r={s.z} fill="#f0e4cd" opacity={0.35 + s.z * 0.2} />
            ))}
            {DAY.map((s, i) => (
              <path
                key={i}
                className="dial-seg"
                style={{ animationDelay: `${i * 0.06}s` }}
                d={arc(R1, R2, s.from, s.to)}
                {...hover(s.app)}
              />
            ))}
            <path
              d={`M${p(at(R1 - 7, now))}L${p(at(R2 + 7, now))}`}
              stroke="#f2a65e"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {light ? (
              <g stroke="#f2a65e" strokeWidth="3" strokeLinecap="round">
                <circle cx={ox} cy={oy} r="8" fill="#f2a65e" />
                {Array.from({ length: 8 }, (_, i) => {
                  const a = (i * Math.PI) / 4
                  return (
                    <path
                      key={i}
                      d={`M${ox + 12 * Math.cos(a)} ${oy + 12 * Math.sin(a)}L${ox + 16 * Math.cos(a)} ${oy + 16 * Math.sin(a)}`}
                    />
                  )
                })}
              </g>
            ) : (
              <path
                d={`M${ox - 4} ${oy - 11}A12 12 0 1 0 ${ox + 11} ${oy + 5}A10 10 0 0 1 ${ox - 4} ${oy - 11}Z`}
                fill="#f0e4cd"
              />
            )}
          </>
        )}
        {Array.from({ length: 24 }, (_, h) =>
          h % 3 ? (
            <path
              key={h}
              d={`M${p(at(R2 + S * 0.014, h * 60))}L${p(at(R2 + S * 0.026, h * 60))}`}
              stroke="#28474e"
              strokeWidth="2"
            />
          ) : (
            <text
              key={h}
              x={at(R2 + S * 0.036, h * 60)[0]}
              y={at(R2 + S * 0.036, h * 60)[1] + 6}
              fontSize={h % 6 ? 15 : 20}
              fontWeight={h % 6 ? 400 : 700}
            >
              {h}
            </text>
          ),
        )}
        <text x={S / 2} y={S / 2 - 26} fontSize="20">
          {app === null ? (week ? page.totalWeek : page.total) : page.apps[app].name}
        </text>
        <text x={S / 2} y={S / 2 + 20} fontSize="44" fontWeight="700">
          {span(sum)}
        </text>
      </svg>
      <div className="big-dial-bar">
        <p className="buttons">
          <button
            type="button"
            className="button"
            aria-pressed={!week}
            onClick={() => setWeek(false)}
          >
            {page.day}
          </button>
          <button
            type="button"
            className="button"
            aria-pressed={week}
            onClick={() => setWeek(true)}
          >
            {page.week}
          </button>
        </p>
        <p>{week ? page.noteWeek : page.note}</p>
      </div>
    </div>
  )
}

export default function HoursPage({ project }: { project: Entry }) {
  return (
    <>
      <Cover project={project} summary={page.summary}>
        <BigDial />
      </Cover>
      <section className="stays">
        <div style={ground('#f2a65e', '#12262b')} data-bar>
          <h2 className="display">{page.stays}</h2>
          <p>{page.staysText}</p>
        </div>
        <div style={ground('#f0e4cd', '#12262b')}>
          <h2 className="display">{page.leaves}</h2>
          <p>{page.leavesText}</p>
        </div>
      </section>
      <Ending project={project} />
    </>
  )
}
