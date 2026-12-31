import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  HalfFloatType,
  InstancedMesh,
  Mesh,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RepeatWrapping,
  Scene,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three'
import type { ShaderMaterial, WebGLRenderTarget as Target } from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { NAME } from '../data/glyphs'
import { LANDMARKS, core } from './landmarks'
import type { Landmark } from './landmarks'
import {
  CORE,
  COUNT,
  FIRST,
  NAME_D,
  NAME_W,
  STEP,
  STOPS,
  ceiling,
  random,
  roadX,
  traces,
} from './layout'
import { GRADE, copper, dome, lacquer, letters, shade, shared } from './shade'

const FOV = 40
const FOV_TALL = 50
const LETTER = 12 // height of the name
const TALL = 1.35 // how much further back a phone stands
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)

export type Report = { stop: number; intro: boolean; between: boolean; dark: number }

/** Draws the town upside down, lays the wet board over it, then draws the town the right way up. */
class TownPass extends Pass {
  mirror = true
  constructor(
    private sky: Scene,
    private world: Scene,
    private floor: Scene,
    private camera: PerspectiveCamera,
  ) {
    super()
    this.needsSwap = false
  }
  render(renderer: WebGLRenderer, _write: Target, read: Target) {
    renderer.setRenderTarget(read)
    renderer.clear()
    renderer.render(this.sky, this.camera)
    if (this.mirror) {
      this.world.scale.y = -1
      this.world.updateMatrixWorld(true)
      renderer.render(this.world, this.camera)
      renderer.clearDepth()
      this.world.scale.y = 1
      this.world.updateMatrixWorld(true)
    }
    renderer.render(this.floor, this.camera)
    renderer.render(this.world, this.camera)
  }
}

/** White print on the board: outlines, reference numbers, the odd warning to nobody. */
function silkscreen() {
  const size = 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.fillStyle = '#000'
  c.fillRect(0, 0, size, size)
  c.strokeStyle = c.fillStyle = '#fff'
  c.lineWidth = 2.5
  c.font = '22px "IBM Plex Mono", monospace'
  for (let i = 0; i < 54; i++) {
    const x = random() * size
    const y = random() * size
    const w = 26 + random() * 90
    const h = 18 + random() * 50
    const kind = random()
    if (kind < 0.45) c.strokeRect(x, y, w, h)
    else if (kind < 0.65) {
      c.beginPath()
      c.arc(x, y, 10 + random() * 26, 0, Math.PI * 2)
      c.stroke()
    }
    c.fillText('RCULQD'[Math.floor(random() * 6)] + Math.floor(random() * 400), x, y - 8)
  }
  for (let i = 0; i < 260; i++) {
    c.beginPath()
    c.arc(random() * size, random() * size, 3.4, 0, Math.PI * 2)
    c.stroke()
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

/** All the copper as one ribbon mesh. */
function wiring() {
  const position: number[] = []
  const data: number[] = []
  const tint: number[] = []
  const index: number[] = []
  for (const { points, width, tint: colour } of traces()) {
    const seed = random()
    let along = 0
    const total = points.reduce((n, p, i) => (i ? n + p.distanceTo(points[i - 1]) : 0), 0)
    points.forEach((p, i) => {
      const before = points[Math.max(0, i - 1)]
      const after = points[Math.min(points.length - 1, i + 1)]
      if (i) along += p.distanceTo(before)
      const d = new Vector2(after.x - before.x, after.y - before.y).normalize()
      const at = position.length / 3
      for (const side of [-1, 1]) {
        position.push(p.x - d.y * width * side, 0.06, p.y + d.x * width * side)
        data.push(along, total, seed, side)
        tint.push(...colour)
      }
      if (i) index.push(at - 2, at, at - 1, at - 1, at, at + 1)
    })
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setAttribute('aRun', new BufferAttribute(new Float32Array(data), 4))
  g.setAttribute('aTint', new BufferAttribute(new Float32Array(tint), 3))
  g.setIndex(index)
  const material = copper()
  material.side = 2
  const mesh = new Mesh(g, material)
  mesh.frustumCulled = false
  return mesh
}

type Spot = { x: number; y: number; z: number; w: number; h: number; d: number; turn?: number }

function plant(to: Object3D, geometry: BufferGeometry, material: ShaderMaterial, spots: Spot[]) {
  const mesh = new InstancedMesh(geometry, material, spots.length)
  const dummy = new Object3D()
  spots.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z)
    dummy.scale.set(s.w, s.h, s.d)
    dummy.rotation.set(0, s.turn ?? 0, 0)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  })
  mesh.frustumCulled = false
  to.add(mesh)
  return mesh
}

/** The town: towers with windows, and between them the parts a board is really made of. */
function town(world: Scene) {
  const box = new BoxGeometry(1, 1, 1)
  // The name: eight letters, each the size of a district.
  const { w, h, d } = NAME
  const flip = (points: Vector2[]) =>
    points.map((p) => new Vector2((p.x / w - 0.5) * NAME_W, (0.5 - p.y / h) * NAME_D))
  const shapes = new SVGLoader()
    .parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`)
    .paths.flatMap((path) =>
      path.toShapes().map((shape) => {
        const { shape: outline, holes } = shape.extractPoints(12)
        const flat = new Shape(flip(outline))
        holes.forEach((hole) => flat.holes.push(new Shape(flip(hole))))
        return flat
      }),
    )
  const name = new Mesh(
    new ExtrudeGeometry(shapes, { depth: LETTER, bevelEnabled: false }).rotateX(-Math.PI / 2),
    letters(LETTER),
  )
  name.frustumCulled = false
  world.add(name)

  const towers: Spot[][] = [[], [], []]
  const caps: Spot[] = []
  const chips: Spot[] = []
  const sinks: Spot[] = []
  const sticks: Spot[] = []
  const step = 8.4
  for (let z = 190; z > -1420; z -= step)
    for (let x = -215; x < 215; x += step) {
      const px = x + (random() - 0.5) * 2.4
      const pz = z + (random() - 0.5) * 2.4
      const wide = z < -60 ? 150 : 215
      if (Math.abs(px - (z < -60 ? roadX(pz) : 0)) > wide) continue
      const top = ceiling(px, pz, TALL)
      if (top < 1.6 || random() < 0.1) continue
      const kind = random()
      if (kind < 0.07 && top > 3) {
        const h = Math.min(top, 4 + random() * 7)
        const w = 3 + random() * 2.6
        caps.push({ x: px, y: h / 2, z: pz, w, h, d: w })
      } else if (kind < 0.13) {
        const w = 6 + random() * 3
        chips.push({
          x: px,
          y: 0.95,
          z: pz,
          w,
          h: 1.5,
          d: w * (0.6 + random() * 0.4),
          turn: random() < 0.5 ? 0 : Math.PI / 2,
        })
      } else if (kind < 0.155 && top > 5) {
        const h = Math.min(top, 6 + random() * 5)
        sinks.push({ x: px, y: h / 2, z: pz, w: 7, h, d: 6.4 })
      } else if (kind < 0.18 && top > 8) {
        sticks.push({
          x: px,
          y: 5.2,
          z: pz,
          w: 1,
          h: 10,
          d: 7.6,
          turn: random() < 0.6 ? 0 : Math.PI / 2,
        })
      } else {
        // A few very tall ones, many ordinary ones.
        const tall = random() ** 3.4 * 46 + 5 + random() * 8
        const h = Math.min(top, tall)
        const w = 4 + random() * 3.2
        const d = 4 + random() * 3.2
        const group = towers[random() < 0.55 ? 0 : random() < 0.6 ? 1 : 2]
        group.push({ x: px, y: h / 2, z: pz, w, h, d })
        if (h > 17 && random() < 0.7) {
          const up = h * (0.14 + random() * 0.2)
          group.push({ x: px, y: h + up / 2, z: pz, w: w * 0.62, h: up, d: d * 0.62 })
        }
      }
    }
  plant(world, box, shade('#10141f', { windows: 0.42, inside: '#ffb052' }), towers[0])
  plant(
    world,
    box,
    shade('#1a1d26', { windows: 0.3, inside: '#ffd6a0', cell: [2.4, 1.2] }),
    towers[1],
  )
  plant(
    world,
    box,
    shade('#0c1119', { windows: 0.24, inside: '#bcd4ff', cell: [0.9, 2.6], metal: 0.5 }),
    towers[2],
  )

  const can = new CylinderGeometry(0.5, 0.5, 1, 22)
  plant(world, can, shade('#5b6472', { metal: 1.1 }), caps)
  plant(
    world,
    new CylinderGeometry(0.505, 0.505, 0.1, 22).translate(0, -0.42, 0),
    shade('#0c0d10'),
    caps,
  )
  plant(world, box, shade('#0a0b0e', { metal: 0.5 }), chips)
  const legs = mergeGeometries(
    Array.from({ length: 9 }, (_, i) =>
      [-1, 1].map((side) =>
        new BoxGeometry(0.055, 0.5, 0.1).translate((i - 4) * 0.105, -0.3, side * 0.54),
      ),
    ).flat(),
  )
  plant(world, legs, shade('#aeb6c2', { metal: 1.4 }), chips)
  const fins = mergeGeometries([
    new BoxGeometry(1, 0.12, 1).translate(0, -0.44, 0),
    ...Array.from({ length: 11 }, (_, i) =>
      new BoxGeometry(0.035, 0.95, 1).translate((i - 5) * 0.095, 0, 0),
    ),
  ])
  plant(world, fins, shade('#39424f', { metal: 1.2 }), sinks)
  plant(world, box, shade('#0d2a26', { metal: 0.3 }), sticks)
  const memory = mergeGeometries(
    Array.from({ length: 4 }, (_, i) =>
      new BoxGeometry(1.5, 0.5, 0.17).translate(0, 0.08, (i - 1.5) * 0.235),
    ),
  )
  plant(world, memory, shade('#07080a', { metal: 0.6 }), sticks)
  plant(
    world,
    new BoxGeometry(1.12, 0.1, 0.96).translate(0, -0.44, 0),
    shade('#c08a3a', { metal: 1.6 }),
    sticks,
  )

  // Red lights on whatever is tall, for the aeroplanes.
  const high = towers.flat().filter((t) => t.y + t.h / 2 > 24)
  return plant(
    world,
    new SphereGeometry(0.34, 8, 6),
    shade('#200', { glow: '#ff3524', power: 5 }),
    high.map((t) => ({ x: t.x, y: t.y + t.h / 2 + 0.4, z: t.z, w: 1, h: 1, d: 1 })),
  )
}

export class City {
  private renderer: WebGLRenderer
  private composer: EffectComposer
  private bloom: UnrealBloomPass
  private pass: TownPass
  private grade: ShaderPass
  private ray = new Raycaster()
  private sky = new Scene()
  private world = new Scene()
  private floor = new Scene()
  private camera = new PerspectiveCamera(FOV, 1, 0.5, 1700)
  private landmarks: Landmark[] = []
  private core: Landmark
  private beacons: InstancedMesh
  private white: InstancedMesh
  private red: InstancedMesh
  private dummy = new Object3D()
  private raf = 0
  private last = 0
  private time = 0
  private born = 0
  private u = 0
  private goal = 0
  private hand = new Vector2()
  private pointer = new Vector2()
  private spot = new Vector2()
  private moved = false
  private W = 1
  private H = 1
  private tall = false
  private ratio: number
  private slow = 0
  private told = ''
  private up = new Vector3()
  private eye = new Vector3()
  private aim = new Vector3()

  constructor(
    canvas: HTMLCanvasElement,
    private report: (r: Report) => void,
  ) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
    })
    this.renderer.autoClear = false
    this.renderer.setClearColor(0x04060d, 1)
    const phone = window.innerWidth < 760
    this.ratio = Math.min(window.devicePixelRatio || 1, phone ? 1.6 : 1.75)

    const skyMesh = new Mesh(new SphereGeometry(1, 48, 24), dome())
    skyMesh.frustumCulled = false
    this.sky.add(skyMesh)

    const board = new Mesh(
      new PlaneGeometry(2600, 3200).rotateX(-Math.PI / 2).translate(0, 0, -560),
      lacquer(silkscreen()),
    )
    board.renderOrder = 0
    this.floor.add(board)
    const wires = wiring()
    wires.renderOrder = 1
    this.floor.add(wires)
    this.floor.add(this.highway())

    this.beacons = town(this.world)

    STOPS.forEach((s, i) => {
      const mark = LANDMARKS[i]()
      const holder = new Group()
      holder.position.copy(s.at)
      // Every landmark is built facing +z and turned to its place on the road.
      holder.rotation.y = Math.atan2(s.eye.x - s.at.x, s.eye.z - s.at.z)
      holder.add(mark.group)
      this.world.add(holder)
      this.landmarks.push(mark)
      shared.uLamp.value[i].set(s.at.x, s.reach, s.at.z)
    })
    this.core = core()
    this.core.group.position.copy(CORE)
    this.world.add(this.core.group)
    shared.uLamp.value[COUNT].set(CORE.x, 5200, CORE.z)

    const car = new BoxGeometry(0.42, 0.24, 2.6)
    this.white = new InstancedMesh(
      car,
      shade('#000', { glow: '#ffe9c8', power: 3.4, always: true }),
      190,
    )
    this.red = new InstancedMesh(
      car,
      shade('#000', { glow: '#ff2a18', power: 3, always: true }),
      190,
    )
    for (const mesh of [this.white, this.red]) {
      mesh.frustumCulled = false
      this.world.add(mesh)
    }

    const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: phone ? 2 : 4 })
    this.composer = new EffectComposer(this.renderer, target)
    this.pass = new TownPass(this.sky, this.world, this.floor, this.camera)
    this.bloom = new UnrealBloomPass(new Vector2(4, 4), 0.55, 0.62, 0.92)
    this.composer.addPass(this.pass)
    this.composer.addPass(this.bloom)
    this.grade = new ShaderPass(GRADE)
    this.composer.addPass(this.grade)
  }

  /** The bus: a wide road of dark copper with light running both ways. */
  private highway() {
    const position: number[] = []
    const index: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    let n = 0
    for (let z = -NAME_D / 2 - 3; z > -1200; z -= 6) {
      const x = roadX(z)
      for (const side of [-1, 1]) {
        position.push(x + side * 7.4, 0.09, z)
        normal.push(0, 1, 0)
        uv.push(side, z)
      }
      if (n) index.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2 - 1, n * 2 + 1, n * 2)
      n++
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
    g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
    g.setIndex(index)
    const mesh = new Mesh(
      g,
      shade('#141210', { glow: '#4a2a12', power: 0.12, side: 2, metal: 0.4 }),
    )
    mesh.renderOrder = 2
    mesh.frustumCulled = false
    return mesh
  }

  resize(width: number, height: number) {
    this.W = width
    this.H = height
    this.tall = width < height
    this.camera.fov = this.tall ? FOV_TALL : FOV
    this.camera.aspect = width / height
    this.composer.setPixelRatio(this.ratio)
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(width, height, false)
    this.composer.setSize(width, height)
  }

  scroll(u: number, jump = false) {
    this.goal = u
    if (jump) this.u = u
  }
  point(x: number, y: number) {
    this.hand.set(x, y)
    this.moved = true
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
  /** One exact frame, for screenshots and for visitors who asked for no motion. */
  settle(u: number, time: number) {
    this.scroll(u, true)
    this.time = this.born = time
    for (let i = 0; i < 30; i++) this.step(1 / 30, i === 29)
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const raw = (now - this.last) / 1000
    this.last = now
    this.slow = raw > 0.026 ? this.slow + 1 : Math.max(0, this.slow - 0.4)
    if (this.slow > 26) {
      // Fewer pixels first, then no reflections, then fewer still.
      this.slow = 0
      if (this.ratio > 1.05) this.ratio = Math.max(1, this.ratio * 0.8)
      else if (this.pass.mirror) this.pass.mirror = false
      else this.ratio = Math.max(0.6, this.ratio * 0.85)
      this.resize(this.W, this.H)
    }
    this.step(Math.min(0.05, raw), true)
  }

  /** Where the camera is at `u`. Between two stops it drops to the road and climbs again. */
  private fly(u: number) {
    const { eye, aim, up, tall } = this
    const half = Math.tan((this.camera.fov * Math.PI) / 360)
    const back = tall ? TALL : 1
    const at = (i: number) => {
      const s = STOPS[i]
      return { eye: s.look.clone().lerp(s.eye, back), look: s.look.clone() }
    }
    const curve = (a: Vector3, b: Vector3, c: Vector3, t: number, out: Vector3) =>
      out
        .set(0, 0, 0)
        .addScaledVector(a, (1 - t) ** 2)
        .addScaledVector(b, 2 * t * (1 - t))
        .addScaledVector(c, t * t)

    const s = (u - FIRST) / STEP
    let dark = 0
    up.set(0, 1, 0)
    if (s < 0) {
      const t = smooth(clamp((u - 0.3) / (FIRST - 0.24 * STEP - 0.3)))
      const from = new Vector3()
      const over = new Vector3()
      if (tall) {
        // On a phone the name runs up the screen, so it can be as big as the town.
        const d = ((NAME_W / 2) * 1.72) / half
        from.set(-d * 0.3, d * 0.95, 0)
        over.set(6, 0, 3)
        up.set(1, 0, 0)
          .lerp(new Vector3(0, 1, 0), smooth(clamp(t * 1.5)))
          .normalize()
      } else {
        const d = Math.max(150, ((NAME_W / 2) * 1.2) / (half * this.camera.aspect))
        from.set(0, d * 0.82, d * 0.6)
        over.set(0, 0, 3)
      }
      const to = at(0)
      curve(from, new Vector3(0, 34, -20), to.eye, t, eye)
      curve(over, new Vector3(roadX(-160), 6, -190), to.look, smooth(clamp(t * 1.15)), aim)
      shared.uFog.value = 0.0034 * mix(Math.min(1, 190 / from.length()), 1, t)
    } else {
      shared.uFog.value = tall ? 0.0026 : 0.0034
      const i = Math.min(COUNT - 1, Math.floor(s))
      const f = s - i
      const a = at(i)
      if (i < COUNT - 1) {
        const b = at(i + 1)
        const t = smooth(clamp((f - 0.24) / 0.52))
        const zm = mix(a.eye.z, b.eye.z, 0.55)
        const low =
          i === 4 ? new Vector3(STOPS[4].at.x, 24, STOPS[4].at.z) : new Vector3(roadX(zm), 5, zm)
        curve(a.eye, low, b.eye, t, eye)
        const ahead = mix(a.look.z, b.look.z, 0.5)
        curve(a.look, new Vector3(roadX(ahead), 12, ahead), b.look, t, aim)
      } else {
        // The end of the road is the processor, and the way on is down into it.
        const t = smooth(clamp((f - 0.24) / 0.7))
        const p = smooth(clamp((f - 0.86) / 0.5))
        const above = new Vector3(CORE.x, 96 * back, CORE.z + 74 * back)
        curve(a.eye, new Vector3(roadX(-1090), 40, -1090), above, t, eye)
        curve(a.look, new Vector3(CORE.x, 14, CORE.z + 60), CORE, t, aim)
        eye.lerp(new Vector3(CORE.x, 2.5, CORE.z + 0.4), p)
        up.set(0, 1, -p * 3).normalize()
        dark = clamp((f - 1.2) / 0.14)
      }
    }
    return { s, dark }
  }

  private step(dt: number, draw: boolean) {
    this.time += dt
    this.born += dt
    const { time, camera, eye, aim } = this
    shared.uTime.value = time
    this.u += (this.goal - this.u) * ease(4.6, dt)
    this.pointer.lerp(this.hand, ease(3.4, dt))
    const { s, dark } = this.fly(this.u)

    this.grade.uniforms.uTall.value = this.tall ? 1 : 0
    this.grade.uniforms.uDim.value.set(
      0.72 * (1 - smooth(clamp(this.u / 0.6))),
      0.88 * smooth(clamp((this.u - 0.35) / 0.4)) * (1 - smooth(clamp((s - 7.4) / 0.4))),
      0.75 * (1 - smooth(clamp(this.u / 0.6))),
    )

    // The blackout ends in the middle of the name and spreads.
    const lit = clamp((this.born - 0.7) / 3.6)
    shared.uPower.value = this.born > 4.3 ? 4000 : lit * lit * 420

    const hold = s < 0 ? 0 : 1
    const away = eye.distanceTo(aim)
    const side = new Vector3().subVectors(aim, eye).cross(this.up).normalize()
    eye.addScaledVector(
      side,
      (this.pointer.x * 0.05 + Math.sin(time * 0.17) * 0.035 * (hold ? 1 : 0.6)) *
        away *
        (1 - dark),
    )
    eye.y = Math.max(2, eye.y - this.pointer.y * away * 0.03)
    camera.position.copy(eye)
    camera.up.copy(this.up)
    camera.lookAt(aim)
    const shift = smooth(clamp((s + 0.7) / 0.6)) * (1 - smooth(clamp((s - 7.3) / 0.4)))
    if (this.tall) camera.setViewOffset(this.W, this.H, 0, this.H * 0.12 * shift, this.W, this.H)
    else camera.setViewOffset(this.W, this.H, -this.W * 0.18 * shift, 0, this.W, this.H)
    camera.updateMatrixWorld()
    shared.uCam.value.copy(camera.position)

    // The spot on the ground under the pointer.
    this.ray.setFromCamera(this.spot.set(this.pointer.x, -this.pointer.y), camera)
    const { origin, direction } = this.ray.ray
    const reach = direction.y < -0.02 ? (origin.y - 6) / -direction.y : 0
    if (reach > 0 && reach < 900)
      shared.uHand.value.set(
        origin.x + direction.x * reach,
        origin.z + direction.z * reach,
        this.moved ? 1 : 0,
      )
    else shared.uHand.value.z = 0

    const on = this.born > 2.4 ? 1 : 0
    this.landmarks.forEach((m, i) => {
      const near = clamp((s - i) * 2, -1, 1)
      const seen = s > i - 2.6 && s < i + 1.1
      m.group.parent!.visible = seen
      const level = seen ? on * smooth(clamp((near + 1) / 0.55)) * 0.85 + 0.15 : 0
      shared.uLampColour.value[i].set(STOPS[i].colour).multiplyScalar(level * STOPS[i].power)
      if (seen)
        m.move({ time, dt, near, px: this.pointer.x, py: this.pointer.y, eye: camera.position })
    })
    this.core.group.visible = s > 5.4
    shared.uLampColour.value[COUNT].set('#8fb0ff').multiplyScalar(s > 5.4 ? 0.22 : 0)
    if (this.core.group.visible)
      this.core.move({
        time,
        dt,
        near: clamp(s - 8, -1, 1),
        px: this.pointer.x,
        py: this.pointer.y,
        eye: camera.position,
      })
    this.beacons.visible = Math.sin(time * 2.4) > -0.2

    this.drive()
    if (draw) this.composer.render()

    const i = Math.round(clamp(s, 0, COUNT - 1))
    const d = s - i
    const told: Report = {
      stop: s < -0.5 ? -1 : d > 0.5 ? COUNT : i,
      intro: this.u < 0.45,
      between: this.u > 0.75 && this.u < 1.5,
      dark,
    }
    const key = `${told.stop}${told.intro}${told.between}${dark.toFixed(2)}`
    if (key !== this.told) {
      this.told = key
      this.report(told)
    }
  }

  private drive() {
    const { dummy, time } = this
    const long = 1160
    for (const [mesh, way] of [
      [this.white, 1],
      [this.red, -1],
    ] as const) {
      for (let i = 0; i < mesh.count; i++) {
        const r = (i * 0.618034) % 1
        const lane = i % 3
        const speed = 17 + lane * 8 + r * 6
        const run = (((r * long * 7 + time * speed) % long) + long) % long
        const z = -NAME_D / 2 - 6 - (way > 0 ? long - run : run)
        const x = roadX(z) + way * -(1.6 + lane * 1.9)
        dummy.position.set(x, 0.55, z)
        dummy.rotation.set(0, Math.atan2(roadX(z + 1) - roadX(z - 1), 2), 0)
        // A dark road until the power is back.
        dummy.scale.setScalar(Math.abs(z) < shared.uPower.value ? 1 : 0)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }

  dispose() {
    this.stop()
    for (const scene of [this.sky, this.world, this.floor])
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return
        o.geometry.dispose()
        ;(o.material as ShaderMaterial).dispose()
      })
    this.composer.dispose()
    this.bloom.dispose()
    this.renderer.dispose()
  }
}
