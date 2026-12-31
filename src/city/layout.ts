import { Vector2, Vector3 } from 'three'

/**
 * Where everything stands. One unit is about two metres. The name lies across the origin with the
 * tops of the letters away from you; the highway starts under it and runs off along −z, and the
 * eight landmarks stand beside it.
 */
import { LAMPS } from './plan'

export { COUNT, FIRST, STEP } from './plan'

export const NAME_W = 172
export const NAME_D = 56

let seed = 7
export const random = () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}
export const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]

export const roadX = (z: number) => {
  const t = Math.max(0, -z - 60)
  return Math.sin(t / 118) * 30 * Math.min(1, t / 80)
}

export type Stop = {
  at: Vector3
  eye: Vector3
  look: Vector3
  colour: string
  reach: number
  plot: number
  power: number
}

const stop = (
  i: number,
  side: number,
  options: {
    away?: number
    back?: number
    high?: number
    look?: number
    reach?: number
    plot?: number
    power?: number
    lamp?: string
  } = {},
): Stop => {
  const z = -170 - i * 128
  const at = new Vector3(roadX(z) + side * (options.away ?? 34), 0, z)
  const ez = z + (options.back ?? 70)
  return {
    at,
    eye: new Vector3(roadX(ez) - side * 6, options.high ?? 15, ez),
    look: new Vector3(at.x, options.look ?? 26, z),
    colour: options.lamp ?? LAMPS[i],
    power: options.power ?? 0.7,
    reach: options.reach ?? 1500,
    plot: options.plot ?? 20,
  }
}

/** In the order of PROJECTS. The colour is the pool of light each one stands in. */
export const STOPS: Stop[] = [
  stop(0, 1, { look: 33, high: 22, back: 74, lamp: '#e8ecd8', power: 0.6 }),
  stop(1, -1, { look: 25, high: 12, power: 0.4 }),
  stop(2, 1, { look: 23, high: 25, back: 66 }),
  stop(3, -1, { look: 28, high: 14, lamp: '#ff8a6a', power: 0.4 }),
  stop(4, 0, { look: 29, high: 13, back: 92, plot: 0, reach: 2400 }),
  stop(5, 1, { look: 8, high: 46, back: 66, away: 40, plot: 30, reach: 2200 }),
  stop(6, -1, { look: 21, high: 26, back: 74, away: 36, plot: 26, power: 0.24 }),
  stop(7, 1, { look: 40, high: 16, back: 82, away: 30, plot: 20, reach: 2000 }),
]
export const CORE = new Vector3(roadX(-1250), 0, -1250)

const toSegment = (x: number, z: number, a: Vector3, b: Vector3) => {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)))
  return { d: Math.hypot(x - a.x - dx * t, z - a.z - dz * t), t }
}

/** The tallest thing that may stand here without getting in the way. 0 means nothing may. */
export function ceiling(x: number, z: number, tallScreen: number) {
  if (Math.abs(x) < NAME_W / 2 + 7 && Math.abs(z) < NAME_D / 2 + 7) return 0
  if (z < -NAME_D / 2 && Math.abs(x - roadX(z)) < 11.5) return 0
  if (Math.hypot(x - CORE.x, z - CORE.z) < 88) return 0
  let top = 60
  for (const s of STOPS) {
    if (Math.hypot(x - s.at.x, z - s.at.z) < s.plot) return 0
    // Keep the view from the road, on a wide screen and on a tall one, which stands further back.
    for (const k of [1, tallScreen]) {
      const eye = s.look.clone().lerp(s.eye, k)
      const { d, t } = toSegment(x, z, eye, s.at)
      // The words stand to the left of the landmark, so what is under them stays low.
      if (Math.abs(x - eye.x) < 46 && z < eye.z + 8 && z > eye.z - 62)
        top = Math.min(top, 3 + eye.y * 0.3)
      if (d < 15) top = Math.min(top, (1 - t) * eye.y * 0.62 + t * 7 - 1)
    }
  }
  // Around the name the town stays low, so the letters are the tallest thing there.
  const near = Math.hypot(
    Math.max(0, Math.abs(x) - NAME_W / 2),
    Math.max(0, Math.abs(z) - NAME_D / 2),
  )
  return Math.max(0, Math.min(top, 3.2 + near * 0.14))
}

export type Trace = { points: Vector2[]; width: number; tint: [number, number, number] }

/** Copper routed the way a board is: straight, then 45 degrees, in bundles that keep their distance. */
export function traces(): Trace[] {
  const list: Trace[] = []
  const tints: [number, number, number][] = [
    [1, 0.62, 0.24],
    [1, 0.62, 0.24],
    [1, 0.78, 0.46],
    [0.5, 0.75, 1],
    [1, 0.3, 0.2],
  ]
  const run = (
    x: number,
    z: number,
    dir: number,
    long: number,
    wires: number,
    tint = pick(tints),
  ) => {
    // Directions are eighths of a turn.
    const path: { x: number; z: number; d: number }[] = [{ x, z, d: dir }]
    let left = long
    let d = dir
    while (left > 0) {
      const leg = 12 + random() * 46
      const a = (d * Math.PI) / 4
      x += Math.cos(a) * leg
      z += Math.sin(a) * leg
      left -= leg
      const turn = random() < 0.5 ? 1 : -1
      const next = d === dir ? d + turn : dir
      path.push({ x, z, d: next })
      d = next
    }
    const gap = 1.25
    for (let w = 0; w < wires; w++) {
      const off = (w - (wires - 1) / 2) * gap
      const points = path.map((p, i) => {
        const before = i ? path[i - 1].d : p.d
        const a = ((before + p.d) / 2) * (Math.PI / 4)
        const k = off / Math.cos(((p.d - before) / 2) * (Math.PI / 4))
        return new Vector2(p.x - Math.sin(a) * k, p.z + Math.cos(a) * k)
      })
      list.push({ points, width: 0.26, tint })
    }
  }
  // Out of the letters, in every direction.
  for (let i = 0; i < 34; i++) {
    const x = -NAME_W / 2 + (i / 33) * NAME_W
    run(x, -NAME_D / 2 - 2, 6, 130 + random() * 160, 3 + Math.floor(random() * 5))
    run(x, NAME_D / 2 + 2, 2, 120 + random() * 160, 3 + Math.floor(random() * 5))
  }
  for (let i = 0; i < 9; i++) {
    const z = -NAME_D / 2 + (i / 8) * NAME_D
    run(-NAME_W / 2 - 2, z, 4, 130 + random() * 120, 3 + Math.floor(random() * 4))
    run(NAME_W / 2 + 2, z, 0, 130 + random() * 120, 3 + Math.floor(random() * 4))
  }
  // Along the highway, and out of every landmark.
  for (let z = -120; z > -1230; z -= 30) {
    const side = random() < 0.5 ? -1 : 1
    run(
      roadX(z) + side * (16 + random() * 60),
      z,
      6,
      90 + random() * 160,
      2 + Math.floor(random() * 6),
    )
    run(roadX(z) + side * 14, z, side > 0 ? 0 : 4, 60 + random() * 90, 2 + Math.floor(random() * 5))
  }
  for (const s of STOPS)
    for (let d = 0; d < 8; d += 1) run(s.at.x, s.at.z, d, 70 + random() * 60, 3)
  for (let d = 0; d < 8; d++)
    for (let k = -2; k <= 2; k++) {
      const a = (d * Math.PI) / 4
      run(
        CORE.x + Math.cos(a) * 62 - Math.sin(a) * k * 13,
        CORE.z + Math.sin(a) * 62 + Math.cos(a) * k * 13,
        d,
        130,
        6,
        [0.5, 0.75, 1],
      )
    }
  return list
}
