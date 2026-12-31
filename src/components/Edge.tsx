import { PARTS, SKINS } from '../lib/goblin'

/**
 * The top edge of a project panel. Each one slides over the panel before it, so its
 * outline is the first thing seen of the project: torn paper, a goblin, a round hall, drops,
 * the ticks of a dial, a row of suns.
 */
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const rnd = (i: number) => {
  const x = Math.sin(i * 91.7 + 13.3) * 4375.5
  return x - Math.floor(x)
}

const torn = `M0 90${range(73)
  .map((i) => `L${i * 20} ${(34 + rnd(i) * 26 + Math.sin(i * 0.4) * 14).toFixed(1)}`)
  .join('')}V90Z`
const drops = `M0 90V60${range(12)
  .map((i) => `q${[30, 60, 90, 120][0]} ${-34 - rnd(i) * 40} 60 0t60 0`)
  .join('')}V90Z`
const ticks = `M0 90V74H1440V90Z${range(49)
  .map((i) => {
    const h = i % 12 === 0 ? 66 : i % 6 === 0 ? 44 : 20
    return `M${i * 30 - 5} 75V${74 - h}H${i * 30 + 5}V75Z`
  })
  .join('')}`
const suns = `M0 90V84H1440V90Z${range(12)
  .map((i) => {
    const r = [60, 42, 72, 34][i % 4]
    return `M${60 + i * 120 - r} 85A${r} ${r} 0 0 1 ${60 + i * 120 + r} 85Z`
  })
  .join('')}`

const SHAPES: Record<string, string> = {
  bandpen: torn,
  shtat: 'M0 90V88Q720 -78 1440 88V90Z',
  rosa: drops,
  hours: ticks,
  birkun: suns,
}

export default function Edge({ id }: { id: string }) {
  if (id === 'goblin')
    return (
      <svg className="edge edge-peek" viewBox="0 12 200 82" aria-hidden="true">
        <g stroke="#1e1b18" strokeWidth="4" strokeLinejoin="round">
          <path d={PARTS.earL} fill={SKINS[0].body} />
          <path d={PARTS.earR} fill={SKINS[0].body} />
          <path d={PARTS.tuft} fill={SKINS[0].dark} />
          <path d={PARTS.head} fill={SKINS[0].body} />
          {[77, 123].map((x) => (
            <ellipse key={x} cx={x} cy="80" rx="17" ry="18" fill="#fbf3d6" />
          ))}
        </g>
        <g className="peek-eyes" fill="#1e1b18">
          <circle cx="77" cy="77" r="7.2" />
          <circle cx="123" cy="77" r="7.2" />
        </g>
        <path
          d="M92 66 60 50M108 66l32-16"
          stroke="#1e1b18"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>
    )
  const d = SHAPES[id]
  if (!d) return null
  return (
    <svg className="edge" viewBox="0 0 1440 88" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
