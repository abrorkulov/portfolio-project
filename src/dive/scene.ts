import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  DataTexture,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LinearFilter,
  Mesh,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  RedFormat,
  RepeatWrapping,
  Scene,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import type { ShaderMaterial } from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { SEA_TALL, SEA_WIDE } from '../data/glyphs'
import { MONUMENTS, paperBoat } from './monuments'
import type { Monument } from './monuments'
import { backdrop, print, sea, shared } from './print'

/** How the scroll is spent, in screens: the surface and the plunge, then each monument. */
export const FIRST = 2.3
export const STEP = 1.15
export const COUNT = MONUMENTS.length
export const LENGTH = FIRST + STEP * (COUNT - 1) + 0.95
export const stopAt = (i: number) => FIRST + i * STEP

/** The water at each depth: the open sea, one ground per project, and nothing below the last. */
export const WATER = [
  '#2236f0',
  '#141b52',
  '#f2bd3d',
  '#24130a',
  '#cfe5df',
  '#12262b',
  '#e3b878',
  '#063f3d',
  '#0b0f16',
  '#0b0f16',
]

const FOV = 42
const TURN = 0.85

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)

const tashkentHour = () => (new Date().getUTCHours() + 5) % 24
export const isNight = () => {
  const h = tashkentHour()
  return h < 6 || h >= 18
}
const isNewYear = () => {
  const now = new Date(Date.now() + 5 * 3600_000)
  const m = now.getUTCMonth()
  const d = now.getUTCDate()
  return (m === 11 && d === 31) || (m === 0 && d <= 2)
}

/** The page's own words in hex, as a tile the letters and the cables wear under water. */
function bytesTile(words: string) {
  const size = 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  const hex = [...new TextEncoder().encode(words)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  c.fillStyle = '#fff'
  c.textBaseline = 'middle'
  c.font = '64px "IBM Plex Mono", monospace'
  const cols = 24
  const rows = 14
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < cols; i++)
      c.fillText(
        hex[(r * 31 + i) % hex.length],
        (i + 0.05) * (size / cols),
        (r + 0.5) * (size / rows),
      )
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

export type Report = { stop: number; under: boolean; intro: boolean; deep: boolean; dark: number }

export class Dive {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(FOV, 1, 0.1, 700)
  private water: Mesh
  private waterMaterial: ShaderMaterial
  private name = new Group()
  private monuments: Monument[] = []
  private cables: { mesh: Mesh; a: number }[] = []
  private boat = paperBoat()
  private fish: InstancedMesh
  private bubbles: InstancedMesh
  private sparks: InstancedMesh[] = []
  private dummy = new Object3D()
  private school = new Vector3(0, -30, 0)
  private raf = 0
  private last = 0
  private time = 0
  private born = 0
  private u = 0
  private goal = 0
  private pointer = new Vector2()
  private hand = new Vector2()
  private rush = 0
  private burst = 0
  private wasUnder = false
  private W = 1
  private H = 1
  private portrait = false
  /** Depth of the first monument and the room between them. A tall screen sees further down. */
  private top = -58
  private gap = 52
  private standoff = 45
  private nameAt = 42
  private slow = 0
  private ratio = 1
  private report: (r: Report) => void
  private told = ''
  readonly night = isNight()

  constructor(canvas: HTMLCanvasElement, words: string, report: (r: Report) => void) {
    this.report = report
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.ratio = Math.min(window.devicePixelRatio || 1, 2)

    if (this.night) {
      shared.uSky.value.set('#0a0e33')
      shared.uSun.value.set('#f6efd8')
    } else {
      shared.uSky.value.set('#f1f3f8')
      shared.uSun.value.set('#ff5b37')
    }
    shared.uNight.value = this.night ? 1 : 0
    WATER.forEach((c, i) => {
      shared.uLayer.value[i].set(c)
    })

    const wall = new Mesh(new PlaneGeometry(2, 2), backdrop())
    wall.frustumCulled = false
    wall.renderOrder = -10
    this.scene.add(wall)

    this.portrait = window.innerWidth < window.innerHeight
    const bytes = bytesTile(words)
    const foam = this.letters(bytes)
    this.waterMaterial = sea(foam.texture, foam.reach)
    this.water = new Mesh(
      new PlaneGeometry(420, 420, 150, 150).rotateX(-Math.PI / 2),
      this.waterMaterial,
    )
    this.water.frustumCulled = false
    this.scene.add(this.water, this.boat)

    MONUMENTS.forEach(({ make }, i) => {
      const m = make()
      const holder = new Group()
      holder.rotation.y = i * TURN
      holder.add(m.group)
      this.scene.add(holder)
      this.monuments.push(m)
    })

    // Cables of bytes, from the letters to the bottom. They are what the name stands on.
    const cable = print('#ffffff', { bytes })
    for (let i = 0; i < 8; i++) {
      const a = TURN * (i + 0.5)
      const r = 29 + (i % 3) * 3
      const long = 1000
      const mesh = new Mesh(new BoxGeometry(0.95, long, 0.95), cable)
      mesh.position.set(Math.sin(a) * r, -long / 2 - 3, Math.cos(a) * r)
      mesh.rotation.y = a
      this.scene.add(mesh)
      this.cables.push({ mesh, a })
    }

    this.fish = this.shoal()
    this.bubbles = new InstancedMesh(
      new SphereGeometry(1, 12, 8),
      print('#ffffff', { flat: true, fog: 0.8 }),
      110,
    )
    this.bubbles.frustumCulled = false
    this.scene.add(this.bubbles)
    if (this.night && isNewYear()) this.fireworks()
  }

  /** The name as blocks of ink. Where it stands in the water is measured once, for the foam. */
  private letters(bytes: CanvasTexture) {
    const glyph = this.portrait ? SEA_TALL : SEA_WIDE
    const width = this.portrait ? 26 : 50
    const height = this.portrait ? 21 : 18.5
    const sx = width / glyph.w
    const sy = height / glyph.h
    const base = -height * 0.42 // the waterline crosses the letters here
    const deep = this.portrait ? 4 : 5.5
    const parsed = new SVGLoader().parse(
      `<svg xmlns="http://www.w3.org/2000/svg"><path d="${glyph.d}"/></svg>`,
    )
    const flip = (points: Vector2[]) =>
      points.map((p) => new Vector2((p.x - glyph.w / 2) * sx, (glyph.h - p.y) * sy + base))
    const shapes = parsed.paths.flatMap((path) =>
      path.toShapes().map((shape) => {
        const { shape: outline, holes } = shape.extractPoints(10)
        const flat = new Shape(flip(outline))
        holes.forEach((hole) => flat.holes.push(new Shape(flip(hole))))
        return flat
      }),
    )
    const material = print(this.night ? '#ffffff' : '#10121c', {
      bytes,
      sides: this.night ? '#4458f7' : '#ff5b37',
      light: this.night ? '#b9c4ff' : '#ff9a80',
    })
    const mesh = new Mesh(
      new ExtrudeGeometry(shapes, {
        depth: deep,
        bevelEnabled: false,
        curveSegments: 10,
      }).translate(0, 0, -deep / 2),
      material,
    )
    this.name.add(mesh)
    this.scene.add(this.name)

    // Which parts of the letters cut the surface, then how far each point of water is from them.
    const c = document.createElement('canvas').getContext('2d')!
    const path = new Path2D(glyph.d)
    const row = glyph.h + base / sy
    const cuts: [number, number][] = []
    let open = -1
    const N = 600
    for (let i = 0; i <= N; i++) {
      const at = (i / N) * glyph.w
      const inside = i < N && c.isPointInPath(path, at, row)
      if (inside && open < 0) open = at
      if (!inside && open >= 0) {
        cuts.push([(open - glyph.w / 2) * sx, (at - glyph.w / 2) * sx])
        open = -1
      }
    }
    const reach = new Vector3(width / 2 + 6, deep / 2 + 6, 4)
    const tw = 256
    const th = 64
    const data = new Uint8Array(tw * th)
    for (let j = 0; j < th; j++)
      for (let i = 0; i < tw; i++) {
        const x = ((i + 0.5) / tw) * 2 * reach.x - reach.x
        const z = Math.max(0, Math.abs(((j + 0.5) / th) * 2 * reach.y - reach.y) - deep / 2)
        let best = 99
        for (const [a, b] of cuts) best = Math.min(best, Math.hypot(Math.max(a - x, 0, x - b), z))
        data[j * tw + i] = Math.round(clamp(best / reach.z) * 255)
      }
    const texture = new DataTexture(data, tw, th, RedFormat)
    texture.minFilter = texture.magFilter = LinearFilter
    texture.needsUpdate = true
    return { texture, reach }
  }

  /** Paper fish. They keep the diver company all the way down. */
  private shoal() {
    const g = new BufferGeometry()
    const p = [
      [0.9, 0, 0],
      [0, 0.34, 0],
      [0, -0.3, 0],
      [0, 0.34, 0],
      [-0.75, 0, 0],
      [0, -0.3, 0],
      [-0.62, 0, 0],
      [-1.15, 0.32, 0],
      [-1.05, -0.3, 0],
      [0.15, 0.28, 0],
      [-0.25, 0.55, 0],
      [-0.3, 0.2, 0],
    ].flat()
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
    g.setAttribute('uv', new BufferAttribute(new Float32Array((p.length / 3) * 2), 2))
    g.computeVertexNormals()
    const mesh = new InstancedMesh(
      g,
      print('#ffffff', { side: DoubleSide, dark: '#8f9ee8', light: '#ffffff' }),
      190,
    )
    mesh.frustumCulled = false
    this.scene.add(mesh)
    return mesh
  }

  private fireworks() {
    for (const colour of ['#ff5b37', '#ffd27a', '#8fa8f0', '#ffffff']) {
      const mesh = new InstancedMesh(
        new CapsuleGeometry(0.16, 1.1, 3, 6),
        print(colour, { flat: true, fog: 0 }),
        44,
      )
      mesh.frustumCulled = false
      this.scene.add(mesh)
      this.sparks.push(mesh)
    }
  }

  private depth(i: number) {
    return this.top - this.gap * i
  }

  resize(width: number, height: number) {
    this.W = width
    this.H = height
    this.portrait = width < height
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    const half = Math.tan((FOV * Math.PI) / 360)
    const across = half * this.camera.aspect
    this.standoff = (15 * 1.22) / Math.min(half, across * 1.12)
    this.nameAt = (((this.portrait ? 26 : 50) / 2) * (this.portrait ? 1.16 : 1.3)) / across
    if (!this.portrait) this.nameAt = Math.max(this.nameAt, 38)
    this.gap = Math.max(52, this.standoff * 1.02)
    this.top = -this.gap - 6
    WATER.forEach((_, i) => {
      shared.uEdge.value[i] = i === 0 ? 0 : this.depth(i - 1) + this.gap / 2 + (i === 1 ? 4 : 0)
    })
    this.monuments.forEach((m, i) => (m.group.parent!.position.y = this.depth(i)))
    // Close enough that the next water stays below the words on a tall screen.
    shared.uWall.value = this.standoff * (this.portrait ? 0.9 : 1.5)
    shared.uPath.value = this.nameAt * 0.42
    shared.uSunSize.value = this.portrait ? 0.115 : 0.2
    shared.uSunAt.value.set(this.portrait ? 0.05 : 0.2, this.portrait ? 0.13 : 0.12, -1).normalize()
  }

  /** Scroll position, in screens. */
  scroll(u: number, jump = false) {
    this.goal = u
    if (jump) this.u = u
  }

  point(x: number, y: number) {
    const before = this.hand.clone()
    this.hand.set(x, y)
    this.rush = Math.min(1, this.rush + before.distanceTo(this.hand) * 0.9)
  }

  /** A tap on the surface throws a ring. */
  touch(x: number, y: number) {
    const ray = new Vector3(x, -y, 0.5).unproject(this.camera).sub(this.camera.position).normalize()
    if (this.camera.position.y > 0 && ray.y < -0.01) {
      const at = this.camera.position.clone().addScaledVector(ray, -this.camera.position.y / ray.y)
      this.waterMaterial.uniforms.uTouch.value.set(at.x, at.z, this.time)
    } else this.burst = 1
  }

  start() {
    if (this.raf) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }
  stop() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
  }
  /** For screenshots and tests. */
  settle(u: number, time: number) {
    this.scroll(u, true)
    this.time = this.born = time
    for (let i = 0; i < 40; i++) this.step(1 / 30)
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const raw = (now - this.last) / 1000
    this.last = now
    // If the machine cannot keep up, draw fewer pixels rather than fewer frames.
    this.slow = raw > 0.026 ? this.slow + 1 : Math.max(0, this.slow - 0.5)
    if (this.slow > 24 && this.ratio > 0.9) {
      this.ratio = Math.max(0.9, this.ratio * 0.78)
      this.slow = 0
      this.resize(this.W, this.H)
    }
    this.step(Math.min(0.05, raw))
  }

  private step(dt: number) {
    this.time += dt
    this.born += dt
    const { time, camera } = this
    shared.uTime.value = time
    this.u += (this.goal - this.u) * ease(5.5, dt)
    this.pointer.lerp(this.hand, ease(4, dt))
    this.rush *= Math.exp(-dt * 1.6)
    this.burst *= Math.exp(-dt * 0.9)

    const u = this.u
    const s = (u - FIRST) / STEP
    const i = Math.round(clamp(s, 0, COUNT - 1))
    const d = s - i
    let y: number
    let away = this.standoff
    let look = 0
    let shift = 1
    if (u < FIRST - 0.2 * STEP) {
      const t = clamp((u - 0.3) / (FIRST - 0.2 * STEP - 0.3))
      const e = smooth(t)
      const start = this.portrait ? 3.4 : 2.7
      y = mix(start, this.depth(0) + 2.4, e)
      away = mix(this.nameAt, this.standoff, smooth(clamp(t * 1.2 - 0.2)))
      away -= Math.sin(clamp(t * 1.7) * Math.PI) * this.nameAt * 0.3
      look = mix(this.portrait ? 5.2 : 4.4, -2.4, smooth(clamp(t * 2.4)))
      shift = smooth(clamp(t * 2 - 1))
    } else {
      const tau = clamp((Math.abs(d) - 0.2) / 0.6, 0, 0.5)
      y =
        this.depth(i) + 2.4 - (i === COUNT - 1 && d > 0 ? 0 : Math.sign(d) * this.gap * smooth(tau))
      look = -2.4
    }
    // The end: straight into the pupil.
    let dark = 0
    if (i === COUNT - 1 && d > 0.2) {
      const t = smooth(clamp((d - 0.2) / 0.52))
      away = mix(this.standoff, 9.2, t)
      y = mix(y, this.depth(i), t)
      look = mix(look, 0, t)
      shift = 1 - t
      dark = clamp((d - 0.62) / 0.1)
    }

    // On the surface you stand a little to the side, so the letters have weight.
    const aside = this.portrait ? -0.14 : -0.22
    const turn =
      (s < 0 ? aside * (1 - smooth(clamp(u / (FIRST * 0.8)))) : s * TURN) +
      this.pointer.x * 0.075 * shift +
      this.pointer.x * 0.03
    camera.position.set(Math.sin(turn) * away, y - this.pointer.y * 0.9, Math.cos(turn) * away)
    camera.position.y += Math.sin(time * 0.6) * 0.12
    if (Math.abs(camera.position.y) < 0.02) camera.position.y = 0.02
    camera.lookAt(0, camera.position.y + look, 0)
    if (this.portrait)
      camera.setViewOffset(this.W, this.H, 0, this.H * 0.13 * shift, this.W, this.H)
    else camera.setViewOffset(this.W, this.H, -this.W * 0.17 * shift, 0, this.W, this.H)
    camera.updateMatrixWorld()
    shared.uCam.value.copy(camera.position)
    shared.uNear.value = this.standoff + 14
    shared.uFar.value = this.standoff + 74

    const under = camera.position.y < 0
    if (under !== this.wasUnder) {
      this.burst = 1
      this.wasUnder = under
    }

    // The name comes up out of the sea.
    const up = smooth(clamp((this.born - 0.25) / 2.9))
    this.name.position.y = (1 - up) * -22
    this.waterMaterial.uniforms.uRise.value = Math.sin(clamp((this.born - 0.3) / 4.4) * Math.PI)
    const near = camera.position.y > -110
    this.name.visible = this.water.visible = near
    this.boat.visible = near

    const bx = Math.sin(time * 0.09) * (this.portrait ? 8 : 15)
    const bz = this.portrait ? 9 : 10.5
    const swell = (x: number, z: number) =>
      (Math.sin(x * 0.21 + time * 0.9) * 0.34 + Math.sin(z * 0.33 - time * 1.1 + x * 0.08) * 0.3) *
      0.85
    this.boat.position.set(bx, swell(bx, bz) + 0.12, bz)
    this.boat.rotation.set(
      Math.sin(time * 1.1) * 0.08,
      Math.cos(time * 0.09) > 0 ? 0.25 : Math.PI - 0.25,
      Math.atan(swell(bx + 1, bz) - swell(bx - 1, bz)) + Math.sin(time * 0.8) * 0.05,
    )

    this.monuments.forEach((m, k) => {
      const at = clamp((s - k) * 2, -1, 1)
      const seen = Math.abs(camera.position.y - this.depth(k)) < this.gap + 12
      m.group.parent!.visible = seen
      if (seen) m.move({ time, dt, near: at, px: this.pointer.x, py: this.pointer.y })
    })

    // Cables stay behind the monument, and thin out to nothing on the side where the words are.
    const wordy = smooth(clamp((s + 0.75) / 0.4))
    const from = this.portrait ? 0.2 : -0.3
    this.cables.forEach(({ mesh, a }) => {
      const wide = mix(1, smooth(clamp((Math.sin(a - turn) - from) / 0.25)), wordy)
      mesh.visible = Math.cos(a - turn) < 0.5 && wide > 0.01
      mesh.scale.set(wide, 1, wide)
    })

    this.swim(dt, turn)
    this.rise()
    this.celebrate()

    this.renderer.render(this.scene, camera)

    const stop = u < FIRST - 0.52 * STEP ? -1 : d > 0.5 ? COUNT : i
    const told: Report = { stop, under, intro: u < 0.42, deep: u > 0.75 && u < 1.6, dark }
    const key = `${stop}${under}${told.intro}${told.deep}${dark.toFixed(2)}`
    if (key !== this.told) {
      this.told = key
      this.report(told)
    }
  }

  private swim(dt: number, turn: number) {
    const { fish, dummy, time, school } = this
    school.y += (Math.min(-13, this.camera.position.y - 7) - school.y) * ease(0.9, dt)
    const wide = this.standoff / 45
    for (let i = 0; i < fish.count; i++) {
      const r1 = (i * 0.618) % 1
      const r2 = (i * 0.381 + 0.17) % 1
      const r3 = (i * 0.271 + 0.43) % 1
      // Two schools on opposite sides of the shaft, so one of them is always in the picture.
      const a =
        2.6 + (i % 2) * Math.PI + time * 0.15 + (r1 - 0.5) * 1.5 + Math.sin(time * 0.3 + i) * 0.05
      const spread = 1 + this.rush * 0.7
      const r = (23 + r2 * 9 + Math.sin(time * 0.7 + i) * 0.7) * wide * (0.85 + 0.15 * spread)
      const y = school.y + (r3 - 0.5) * 17 * spread + Math.sin(time * 1.3 + i * 0.7) * 0.6
      dummy.position.set(Math.sin(a) * r, Math.min(-1.6, y), Math.cos(a) * r)
      // Nose along the circle, with a wag.
      dummy.rotation.set(0, a + Math.sin(time * 9 + i) * 0.3, Math.cos(time * 1.3 + i * 0.7) * 0.12)
      // They slip away at the edges instead of crossing in front of the words.
      const behind = clamp((0.5 - Math.cos(a - turn)) / 0.2)
      dummy.scale.setScalar((0.55 + r1 * 0.6) * Math.sqrt(wide) * behind)
      dummy.updateMatrix()
      fish.setMatrixAt(i, dummy.matrix)
    }
    fish.instanceMatrix.needsUpdate = true
  }

  private rise() {
    const { bubbles, dummy, time, camera } = this
    const wide = this.standoff / 45
    for (let i = 0; i < bubbles.count; i++) {
      const r1 = (i * 0.618) % 1
      const r2 = (i * 0.381 + 0.31) % 1
      const a = r1 * Math.PI * 2 + Math.sin(time * 0.6 + i) * 0.05
      const r = (9 + r2 * 27) * wide
      const span = 56 * wide
      const y =
        ((((time * (2.4 + r2 * 3 + this.burst * 5) + i * 7.7) % span) + span) % span) - span / 2
      dummy.position.set(Math.sin(a) * r, camera.position.y + y, Math.cos(a) * r)
      const big = (0.07 + r2 * 0.16) * (1 + this.burst * 2.6) * Math.sqrt(wide)
      dummy.scale.setScalar(dummy.position.y < -0.8 ? big : 0)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      bubbles.setMatrixAt(i, dummy.matrix)
    }
    bubbles.instanceMatrix.needsUpdate = true
  }

  private celebrate() {
    this.sparks.forEach((mesh, k) => {
      mesh.visible = this.camera.position.y > 0
      if (!mesh.visible) return
      const long = 3.4
      const at = this.time + k * 0.87
      const round = Math.floor(at / long)
      const t = (at % long) / long
      const rnd = (n: number) =>
        Math.abs(Math.sin((round * 7.3 + k * 3.1 + n) * 12.9898) * 43758.5) % 1
      const half = this.portrait ? 24 : 58
      const centre = new Vector3(
        (rnd(1) - 0.5) * 2 * half,
        27 + rnd(2) * (this.portrait ? 34 : 16),
        -48,
      )
      for (let i = 0; i < mesh.count; i++) {
        const b = Math.acos(1 - (2 * (i + 0.5)) / mesh.count)
        const a = i * 2.39996
        const dir = new Vector3(Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b))
        const go = t < 0.22 ? 0 : 1 - (1 - (t - 0.22) / 0.78) ** 3
        const { dummy } = this
        if (t < 0.22) {
          // On the way up it is one spark.
          dummy.position.set(centre.x, mix(1, centre.y, t / 0.22), centre.z)
          dummy.scale.setScalar(i ? 0 : 1.2)
          dummy.rotation.set(0, 0, 0)
        } else {
          dummy.position.copy(centre).addScaledVector(dir, 13 * go)
          dummy.position.y -= go * go * 5
          dummy.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir)
          dummy.scale.setScalar(Math.max(0, 1.5 * (1 - (t - 0.22) / 0.74)))
        }
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    })
  }

  dispose() {
    this.stop()
    this.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return
      o.geometry.dispose()
      ;(o.material as ShaderMaterial).dispose()
    })
    this.renderer.dispose()
  }
}

export const colourOf = (stop: number) => new Color(WATER[clamp(stop + 1, 0, WATER.length - 1)])
