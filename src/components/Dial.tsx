import { useEffect, useState } from 'react'
import { visit } from '../lib/visit'
import type { Run } from '../lib/visit'
import { hours } from '../data/site'

/**
 * The Daily Hours dial, drawn to the numbers in Widget.cs of
 * github.com/abrorkulov/daily-hours-widget. There the circle is a day and the segments are
 * programs. Here the circle is this visit and the segments are parts of the page.
 */
const S = 372
const RING_1 = 97
const RING_2 = 109
const FAR = 143
const TURN = Math.PI * 2

const PAINT = [
  '#F2A65E',
  '#7FC8B4',
  '#E5745E',
  '#8FA8F0',
  '#E8D27A',
  '#C58BD8',
  '#9BC26B',
  '#F0E4CD',
]

const at = (r: number, a: number): [number, number] => [
  S / 2 + r * Math.sin(a),
  S / 2 - r * Math.cos(a),
]
const near = (a: number) => a - Math.round(a / TURN) * TURN

function arc(r1: number, r2: number, a: number, b: number) {
  const end = Math.min(b, a + TURN - 0.0001)
  const big = end - a > Math.PI ? 1 : 0
  const [x1, y1] = at(r2, a)
  const [x2, y2] = at(r2, end)
  const [x3, y3] = at(r1, end)
  const [x4, y4] = at(r1, a)
  return `M${x1} ${y1}A${r2} ${r2} 0 ${big} 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 ${big} 0 ${x4} ${y4}Z`
}

const clock = (s: number) => {
  const whole = Math.floor(s)
  return whole < 60 ? `${whole} s` : `${Math.floor(whole / 60)} m ${whole % 60} s`
}

type Moon = { id: string; sec: number; size: number; home: number; angle: number }

/** Icons sit outside their longest segment and push each other apart, as in the widget. */
function moonsOf(runs: Run[], total: number): Moon[] {
  const sums = new Map<string, number>()
  runs.forEach((r) => sums.set(r.id, (sums.get(r.id) ?? 0) + r.to - r.from))
  const top = [...sums].sort((a, b) => b[1] - a[1]).slice(0, 6)
  const max = top[0]?.[1] ?? 1
  const moons = top.map(([id, sec]) => {
    const longest = runs
      .filter((r) => r.id === id)
      .reduce((a, b) => (b.to - b.from > a.to - a.from ? b : a))
    const home = ((longest.from + longest.to) / 2 / total) * TURN
    return { id, sec, size: 25 + 21 * Math.sqrt(sec / max), home, angle: home }
  })
  for (let k = 0; k < 220; k++) {
    for (let i = 0; i < moons.length; i++)
      for (let j = i + 1; j < moons.length; j++) {
        const a = moons[i]
        const b = moons[j]
        const need = ((a.size + b.size) / 2 + 20) / FAR
        const gap = near(b.angle - a.angle)
        if (Math.abs(gap) >= need) continue
        const push = ((need - Math.abs(gap)) / 2) * (gap < 0 ? -1 : 1)
        a.angle -= push
        b.angle += push
      }
    if (k < 160) moons.forEach((m) => (m.angle += near(m.home - m.angle) * 0.04))
  }
  return moons
}

export default function Dial() {
  const [, tick] = useState(0)
  const [over, setOver] = useState<string | null>(null)
  useEffect(() => visit.subscribe(() => tick((n) => n + 1)), [])

  const { runs, total } = visit
  const order = [...new Set(runs.map((r) => r.id))]
  const paint = (id: string) => PAINT[order.indexOf(id) % PAINT.length]
  const moons = total ? moonsOf(runs, total) : []
  const hit = moons.find((m) => m.id === over)

  return (
    <svg
      className="dial"
      viewBox={`0 0 ${S} ${S}`}
      role="img"
      aria-label="Time spent on each part of this page"
    >
      <circle cx={S / 2} cy={S / 2} r={(RING_1 + RING_2) / 2} className="dial-rail" />
      {runs.map((r) => (
        <path
          key={r.from}
          d={arc(RING_1, RING_2, (r.from / total) * TURN, (r.to / total) * TURN)}
          fill={paint(r.id)}
          opacity={over && over !== r.id ? 0.22 : 1}
        />
      ))}
      {moons.map((m) => {
        const [x, y] = at(FAR, m.angle)
        const [x1, y1] = at(RING_2 + 2, m.home)
        const [x2, y2] = at(FAR - m.size / 2 - 1, m.angle)
        const below = Math.cos(m.angle) <= 0.3
        const ty = below ? y + m.size / 2 + 14 : y - m.size / 2 - 6
        return (
          <g
            key={m.id}
            className="dial-moon"
            opacity={over && over !== m.id ? 0.35 : 1}
            onPointerEnter={() => setOver(m.id)}
            onPointerLeave={() => setOver(null)}
          >
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={paint(m.id)} strokeWidth="2" />
            <rect
              x={x - m.size / 2}
              y={y - m.size / 2}
              width={m.size}
              height={m.size}
              rx={m.size * 0.24}
              fill={paint(m.id)}
            />
            <text x={x} y={y + m.size * 0.2} className="dial-letter" fontSize={m.size * 0.55}>
              {m.id[0]}
            </text>
            <text x={x} y={ty} className="dial-time">
              {m.id} {clock(m.sec)}
            </text>
          </g>
        )
      })}
      <text x={S / 2} y={S / 2 - 26} className="dial-soft">
        {hit ? hit.id : hours.centre}
      </text>
      <text x={S / 2} y={S / 2 + 10} className="dial-big">
        {clock(hit ? hit.sec : total)}
      </text>
      <text x={S / 2} y={S / 2 + 34} className="dial-soft">
        {hit ? `${Math.max(1, Math.round((100 * hit.sec) / total))}% of it` : ''}
      </text>
    </svg>
  )
}
