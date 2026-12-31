import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  Object3D,
  SRGBColorSpace,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Material, ShaderMaterial } from 'three'
import { layersOf } from '../lib/discs'
import type { DiscKind } from '../lib/discs'
import { print } from './print'

/** What a monument is told every frame. */
export type Moment = {
  time: number
  dt: number
  /** −1 as the diver arrives, 0 in front of it, 1 as it goes out of sight. */
  near: number
  /** Where the pointer is, −1..1. */
  px: number
  py: number
}
export type Monument = { group: Group; move: (m: Moment) => void }

const PI = Math.PI
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smooth = (t: number) => t * t * (3 - 2 * t)

function add(
  to: Object3D,
  geometry: BufferGeometry,
  material: Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  to.add(mesh)
  return mesh
}

/** A flat arc with thickness: the piece every dial and hall here is made of. */
function arc(r1: number, r2: number, from: number, to: number, deep: number) {
  const s = new Shape()
  s.absarc(0, 0, r2, from, to, false)
  s.absarc(0, 0, r1, to, from, true)
  return new ExtrudeGeometry(s, {
    depth: deep,
    bevelEnabled: false,
    curveSegments: Math.max(6, Math.ceil((to - from) * 16)),
  }).translate(0, 0, -deep / 2)
}

/** BandPen: a pen the size of a ship writes one mark, as fast as you come closer. */
function pen(): Monument {
  const group = new Group()
  const curve = new CatmullRomCurve3(
    [
      [-9, 1.5, 0],
      [-7.6, 0.6, 1.2],
      [-5.2, -3.4, 1.6],
      [-3.4, -8.4, 0.6],
      [-2.2, -7.6, -0.6],
      [0.4, -1.4, -1.8],
      [4.4, 4.6, -2],
      [10.5, 10.2, 0],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    'centripetal',
  )
  const line = new TubeGeometry(curve, 160, 1.15, 14, false)
  const count = line.index!.count
  add(group, line, print('#e02a30'))
  const cap = add(group, new SphereGeometry(1.15, 18, 12), print('#e02a30'))
  cap.position.copy(curve.getPoint(0))

  // A sheet of ruled paper behind the mark.
  const sheet = new Group()
  sheet.position.set(0, 0, -5)
  sheet.rotation.set(-0.06, 0.1, 0.07)
  group.add(sheet)
  add(sheet, new BoxGeometry(25, 30, 0.3), print('#fbf4e2'))
  for (let i = 0; i < 13; i++)
    add(sheet, new BoxGeometry(25, 0.09, 0.1), print('#cfc6ab', { flat: true }), 0, 12 - i * 2, 0.2)
  add(sheet, new BoxGeometry(0.14, 30, 0.1), print('#e9a29d', { flat: true }), -9.6, 0, 0.22)

  const pen = new Group()
  const body = print('#fbf4e2')
  const red = print('#e02a30')
  const ink = print('#2b346f')
  add(pen, new ConeGeometry(1.05, 3.2, 20), red, 0, 1.6, 0, PI)
  add(pen, new CylinderGeometry(1.5, 1.05, 2.2, 20), ink, 0, 4.3)
  add(pen, new CylinderGeometry(1.5, 1.5, 11, 20), body, 0, 10.9)
  add(pen, new CylinderGeometry(1.62, 1.62, 1, 20), red, 0, 13)
  add(pen, new CylinderGeometry(1.7, 1.7, 5.4, 20), ink, 0, 18.4)
  add(pen, new BoxGeometry(0.5, 5, 0.5), red, 0, 18, 1.95)
  pen.rotation.set(0.5, 0, -0.62)
  group.add(pen)
  group.scale.setScalar(0.84)
  group.position.x = -2.4
  const point = new Vector3()
  return {
    group,
    move: ({ near, time }) => {
      const t = smooth(clamp((near + 0.78) / 0.75))
      line.setDrawRange(0, Math.floor((count * t) / 3) * 3)
      curve.getPoint(Math.max(0.0001, t), point)
      pen.position.copy(point)
      const writing = t > 0.02 && t < 0.98 ? 1 : 0
      pen.rotation.z = -0.62 + Math.sin(time * 9) * 0.03 * writing + Math.sin(time * 0.8) * 0.02
      if (t >= 0.98) pen.position.y += (1 + Math.sin(time * 1.1)) * 0.35
    },
  }
}

/** Zlyden, as tall as a house. He watches the pointer and does not like you. */
function goblin(): Monument {
  const group = new Group()
  const skin = print('#86A35A')
  const shade = print('#647F3F')
  const black = print('#1E1B18', { flat: true })
  const cream = print('#FBF3D6')
  // The ink line around him: a black shell slightly bigger than the head, seen from inside.
  const outline = print('#1E1B18', { flat: true, side: BackSide })
  const head = add(group, new SphereGeometry(8, 40, 28), skin)
  head.scale.set(1.12, 0.92, 0.94)
  add(group, new SphereGeometry(8.3, 40, 28), outline).scale.copy(head.scale)

  for (const side of [-1, 1]) {
    const ear = new Shape()
    ear.moveTo(0, -2.4)
    ear.bezierCurveTo(4, -2.6, 8.6, 0.4, 11, 5.4)
    ear.bezierCurveTo(6.4, 5.8, 2.4, 4.2, 0, 2.4)
    const make = (d: number) =>
      new ExtrudeGeometry(ear, {
        depth: d,
        bevelEnabled: true,
        bevelSize: 0.35,
        bevelThickness: 0.35,
        bevelSegments: 2,
      })
    const holder = new Group()
    holder.position.set(side * 7, 0.6, -1)
    holder.scale.x = side
    holder.rotation.y = side * -0.3
    group.add(holder)
    add(holder, make(1.1), print('#86A35A', { side: DoubleSide }))
    const inner = add(holder, make(0.3), print('#647F3F', { side: DoubleSide }), 1.4, 0.7, 1.15)
    inner.scale.setScalar(0.66)
  }

  const eyes: Group[] = []
  const lids: Mesh[] = []
  for (const side of [-1, 1]) {
    const eye = new Group()
    eye.position.set(side * 3.35, 1.5, 6.85)
    eye.scale.z = 0.62
    group.add(eye)
    add(eye, new SphereGeometry(2.8, 28, 20), cream)
    add(eye, new SphereGeometry(3.14, 28, 20), outline)
    const look = new Group()
    eye.add(look)
    add(look, new CircleGeometry(1.15, 28), black, 0, 0, 2.84)
    add(look, new CircleGeometry(0.34, 16), print('#fff', { flat: true }), 0.42, 0.46, 2.9)
    eyes.push(look)
    const lid = add(eye, new SphereGeometry(2.98, 28, 12, 0, PI * 2, 0, PI / 2), skin)
    lids.push(lid)
    const brow = add(group, new CapsuleGeometry(0.62, 4.6, 6, 12), black, side * 3.6, 4.75, 8.5)
    brow.rotation.z = side * (PI / 2 + 0.42)
  }
  const nose = add(group, new SphereGeometry(1.75, 24, 16), shade, 0, -1.6, 7.9)
  nose.scale.set(1.15, 0.85, 1)
  add(group, new SphereGeometry(1.98, 24, 16), outline, 0, -1.6, 7.9).scale.copy(nose.scale)

  const lips = new CatmullRomCurve3(
    [
      [-4.6, -4.9, 5.3],
      [-2.2, -3.9, 6.6],
      [0, -3.7, 6.95],
      [2.2, -3.9, 6.6],
      [4.6, -4.9, 5.3],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
  )
  add(group, new TubeGeometry(lips, 30, 0.3, 8), black)
  for (const x of [-2.7, 2.7]) add(group, new ConeGeometry(0.62, 1.9, 12), cream, x, -3.4, 6.75)

  // The Santa hat he puts on by himself in winter, and the tuft he has the rest of the year.
  const hat = new Group()
  const month = new Date().getMonth()
  if (month === 11 || month === 0) {
    const red = print('#B93A2B')
    add(hat, new TorusGeometry(6.3, 1.35, 14, 40), print('#F4EEE2'), 0, 5, 0, PI / 2)
    add(hat, new ConeGeometry(6.2, 9, 32), red, 0.6, 9.2, 0, 0, 0, -0.14)
    add(hat, new SphereGeometry(1.8, 20, 14), print('#F4EEE2'), 1.4, 13.9, 0)
  } else {
    for (const [x, r] of [
      [-2, 0.35],
      [0, 0],
      [2, -0.35],
    ])
      add(hat, new ConeGeometry(1.2, 5, 10), shade, x, 9, 0, 0, 0, r)
  }
  group.add(hat)

  let blink = 2
  return {
    group,
    move: ({ time, dt, px, py }) => {
      blink -= dt
      if (blink < -0.14) blink = 1.4 + Math.random() * 3
      const shut = blink < 0 ? 1.5 : 0.24
      lids.forEach((lid) => (lid.rotation.x = -0.5 + shut))
      eyes.forEach((eye) => {
        eye.rotation.y += (px * 0.62 - eye.rotation.y) * 0.12
        eye.rotation.x += (py * 0.5 - eye.rotation.x) * 0.12
      })
      group.rotation.x = Math.sin(time * 0.9) * 0.03 + py * 0.06
      group.rotation.z = Math.sin(time * 0.7) * 0.05
      hat.rotation.z = Math.sin(time * 1.4 + 1) * 0.04
    },
  }
}

/** Shtat: three floors of the round hall. The lights come on floor by floor. */
function hall(): Monument {
  const group = new Group()
  const wood = print('#8a4a24', { side: DoubleSide })
  const slab = print('#2a2f4a')
  const desk = print('#c98a4b')
  const shirts = ['#f6ead9', '#7fc8b4', '#e5745e', '#8fa8f0'].map((c) => print(c))
  const face = print('#e2ab84')
  const lit: ShaderMaterial[] = []
  const floors: Group[] = []
  for (let f = 0; f < 3; f++) {
    const floor = new Group()
    floor.position.y = (f - 1) * 7.2
    group.add(floor)
    floors.push(floor)
    add(floor, new CylinderGeometry(12.6, 12.6, 0.7, 56), slab, 0, -2.6)
    add(floor, new CylinderGeometry(11.6, 11.6, 0.14, 56), print('#3b4166'), 0, -2.2)
    // The wall is a horseshoe, open towards the diver.
    add(floor, new CylinderGeometry(11, 11, 5, 56, 1, true, PI * 0.3, PI * 1.4), wood, 0, 0.3)
    const ring = print('#ffe2b0', { flat: true })
    lit.push(ring)
    add(
      floor,
      new TorusGeometry(10.9, 0.13, 8, 56, PI * 1.4),
      ring,
      0,
      2.8,
      0,
      -PI / 2,
      0,
      PI * 0.8,
    )
    for (let i = 0; i < 7; i++) {
      const a = PI + (i - 3) * 0.56
      const x = Math.sin(a)
      const z = Math.cos(a)
      const amber = (i + f * 2) % 4 === 1
      const screen = print(amber ? '#ffb75c' : '#dfe6ff', { flat: true })
      lit.push(screen)
      add(floor, new BoxGeometry(4.2, 2.5, 0.2), screen, x * 10.6, 0.9, z * 10.6, 0, a)
      add(floor, new BoxGeometry(3.4, 0.28, 1.5), desk, x * 7.6, -1.1, z * 7.6, 0, a)
      add(floor, new BoxGeometry(3, 1, 0.16), print('#5b341d'), x * 7.1, -1.7, z * 7.1, 0, a)
      add(floor, new CapsuleGeometry(0.52, 0.9, 6, 12), shirts[(i + f) % 4], x * 9, -0.8, z * 9)
      add(floor, new SphereGeometry(0.44, 14, 10), face, x * 9, 0.55, z * 9)
    }
    add(floor, new CylinderGeometry(2.5, 1.7, 0.7, 32), desk, 0, -1.8)
    const table = print('#ffb75c', { flat: true })
    lit.push(table)
    add(floor, new TorusGeometry(2.5, 0.1, 8, 40), table, 0, -1.4, 0, PI / 2)
  }
  const perFloor = lit.length / 3
  const on = lit.map((m) => m.uniforms.uBase.value.clone())
  const off = print('#1b1f38').uniforms.uBase.value
  return {
    group,
    move: ({ near, time }) => {
      lit.forEach((material, i) => {
        const f = Math.floor(i / perFloor)
        const t = near + 0.62 - f * 0.12
        // A tube light tries twice before it stays on.
        const up = t > 0.14 || (t > 0 && Math.sin(t * 160) > 0)
        material.uniforms.uBase.value.copy(up ? on[i] : off)
      })
      floors.forEach((floor, f) => {
        floor.rotation.y = Math.sin(time * 0.22 + f * 0.5) * 0.14
        floor.position.y = (f - 1) * 7.2 + (1 - smooth(clamp((near + 0.95) / 0.5))) * f * 7
      })
    },
  }
}

/** Rosa: a drop with lines of code inside it, falling and never landing. */
function drop(): Monument {
  const group = new Group()
  const outline: Vector2[] = []
  for (let i = 0; i <= 44; i++) {
    const t = i / 44
    const r = 7.4 * Math.sin(PI * t) * Math.pow(1 - t, 0.62) * 1.32
    outline.push(new Vector2(Math.max(0.001, r), -8 + t * 22))
  }
  const shell = new LatheGeometry(outline, 56)
  // Only the far side of the glass is drawn, so the inside is open to look into.
  const glass = print('#2d7a6c', { side: BackSide, light: '#3c9484', dark: '#1d5449' })
  add(group, shell, glass)
  const code = new Group()
  code.position.set(-4.4, 3, 1)
  group.add(code)
  const paint = ['#ffd9a0', '#cfe5df', '#8fbdb1', '#e0785a'].map((c) => print(c))
  const widths = [
    [2.2, 3.4],
    [1.2, 2, 2.4],
    [1.2, 4.2],
    [2.4, 1.6, 1.4],
    [1.2, 2.8],
    [3.6],
    [1.2, 1.8, 2.6],
    [1.6],
  ]
  const bars: { mesh: Mesh; at: number; wide: number }[] = []
  widths.forEach((row, r) => {
    let x = r % 3 === 0 ? 0 : 0.9
    row.forEach((wide, i) => {
      const mesh = add(code, new BoxGeometry(1, 0.62, 0.62), paint[(r + i) % 4], x, -r * 1.35, 0)
      bars.push({ mesh, at: r * 0.09 + i * 0.03, wide })
      mesh.userData.x = x
      x += wide + 0.45
    })
  })
  const rings = [0, 1, 2].map(() =>
    add(
      group,
      new TorusGeometry(1, 0.03, 8, 64),
      print('#8fbdb1', { flat: true }),
      0,
      -12,
      0,
      PI / 2,
    ),
  )
  return {
    group,
    move: ({ time, near }) => {
      group.position.x = 0
      group.rotation.z = Math.sin(time * 0.8) * 0.04
      code.position.y = 3 + Math.sin(time * 1.1) * 0.35
      bars.forEach(({ mesh, at, wide }) => {
        const t = smooth(clamp((near + 0.7 - at) / 0.16))
        mesh.scale.x = Math.max(0.001, wide * t)
        mesh.position.x = mesh.userData.x + (wide * t) / 2
        mesh.visible = t > 0
      })
      rings.forEach((ring, i) => {
        const t = (time * 0.28 + i / 3) % 1
        ring.scale.setScalar(2 + t * 15)
        ring.visible = t < 0.94
      })
    },
  }
}

/** Daily Hours: a day as a gate. The outer ring goes round the whole shaft, and you fall through it. */
function dial(): Monument {
  const group = new Group()
  const inner = new Group()
  group.add(inner)
  const parts: [number, number, string][] = [
    [505, 550, '#7FC8B4'],
    [555, 790, '#F2A65E'],
    [845, 875, '#8FA8F0'],
    [880, 965, '#E5745E'],
    [970, 1110, '#F2A65E'],
    [1115, 1180, '#7FC8B4'],
    [1230, 1262, '#8FA8F0'],
    [1265, 1370, '#F2A65E'],
  ]
  const turn = (m: number) => PI / 2 - (m / 1440) * PI * 2
  add(inner, new TorusGeometry(10.4, 1.5, 4, 72), print('#28474e'))
  const segments = parts.map(([from, to, colour]) =>
    add(inner, arc(8.7, 12.2, turn(to), turn(from), 2.6), print(colour)),
  )
  for (let h = 0; h < 24; h++) {
    const a = turn(h * 60)
    const long = h % 6 === 0
    const tick = add(
      inner,
      new BoxGeometry(long ? 1.7 : 0.8, 0.3, 0.5),
      print(long ? '#f0e4cd' : '#4c7680'),
      Math.cos(a) * 14,
      Math.sin(a) * 14,
      0,
    )
    tick.rotation.z = a
  }
  const sun = new Group()
  add(sun, new SphereGeometry(1.2, 20, 14), print('#ffc27a', { flat: true }))
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    add(
      sun,
      new BoxGeometry(0.9, 0.24, 0.24),
      print('#ffc27a', { flat: true }),
      Math.cos(a) * 2.1,
      Math.sin(a) * 2.1,
      0,
      0,
      0,
      a,
    )
  }
  inner.add(sun)
  const hand = add(inner, new BoxGeometry(0.34, 6.4, 0.5), print('#fff', { flat: true }))

  const gate = new Group()
  gate.position.y = -15
  gate.rotation.x = PI / 2
  group.add(gate)
  for (let h = 0; h < 24; h++) {
    const a = (h / 24) * PI * 2
    add(
      gate,
      arc(46, h % 6 ? 50 : 54, a + 0.02, a + PI / 12 - 0.02, 2),
      print(h % 6 ? '#28474e' : '#F2A65E', { side: DoubleSide }),
    )
  }
  return {
    group,
    move: ({ time, near }) => {
      const now = new Date()
      const minute = (((now.getUTCHours() + 5) % 24) * 60 + now.getUTCMinutes()) as number
      // The day winds itself up to the current minute in Tashkent.
      const t = smooth(clamp((near + 0.85) / 0.7))
      const at = turn(minute * t)
      sun.position.set(Math.cos(at) * 6, Math.sin(at) * 6, 0)
      sun.rotation.z = time * 0.4
      hand.position.set(Math.cos(at) * 10.4, Math.sin(at) * 10.4, 1.4)
      hand.rotation.z = at - PI / 2
      segments.forEach((mesh, i) => {
        const up = smooth(clamp((near + 0.75 - i * 0.05) / 0.14))
        mesh.scale.set(up, up, Math.max(0.01, up))
        mesh.visible = up > 0
      })
      inner.rotation.y = Math.sin(time * 0.5) * 0.12
      gate.rotation.z = time * 0.06
    },
  }
}

const drawn = new Map<DiscKind, CanvasTexture>()
/** BirKun's own drawing of a profession, painted on a canvas from the same path data. */
function face(kind: DiscKind) {
  const done = drawn.get(kind)
  if (done) return done
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.scale(size / 200, size / 200)
  c.lineCap = c.lineJoin = 'round'
  for (const layer of layersOf(kind))
    for (const s of layer.shapes) {
      const path = new Path2D(s.d)
      c.globalAlpha = s.o ?? 1
      if (s.fill && s.fill !== 'none') {
        c.fillStyle = s.fill
        c.fill(path)
      }
      if (s.stroke) {
        c.strokeStyle = s.stroke
        c.lineWidth = s.w ?? 1
        c.stroke(path)
      }
    }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  drawn.set(kind, texture)
  return texture
}

/** BirKun: a day is a wheel. They roll past, one life after another. */
function wheels(): Monument {
  const group = new Group()
  const kinds: DiscKind[] = ['bread', 'wheel', 'horizon', 'cup', 'orchestra', 'turbine']
  const road = add(group, new BoxGeometry(170, 1.2, 7), print('#8a5a34'), 0, -9.4)
  road.rotation.z = 0
  const R = 8.6
  const coins = kinds.map((kind) => {
    const coin = new Group()
    const map = face(kind)
    add(
      coin,
      new CylinderGeometry(R, R, 1.9, 56, 1, true),
      print('#fff6e6', { dark: '#c98a4b' }),
      0,
      0,
      0,
      PI / 2,
    )
    add(coin, new CircleGeometry(R, 56), print('#fff', { map }), 0, 0, 0.96)
    add(coin, new CircleGeometry(R, 56), print('#fff', { map }), 0, 0, -0.96, 0, PI)
    group.add(coin)
    return coin
  })
  const step = 21
  return {
    group,
    move: ({ time, near }) => {
      const x = time * 1.6 + near * 26
      const all = step * coins.length
      coins.forEach((coin, i) => {
        const at = ((((i * step - x) % all) + all) % all) - all / 2
        coin.position.set(at, 0, 0)
        coin.rotation.z = -at / R
      })
    },
  }
}

/** HamshiraGo: a beacon over one lit house, and the road that leads there. */
function beacon(): Monument {
  const group = new Group()
  const star = new Group()
  star.position.y = 5
  group.add(star)
  const pale = print('#e3f4f2')
  for (let i = 0; i < 3; i++)
    add(star, new CapsuleGeometry(2.1, 12.5, 10, 24), pale, 0, 0, 0, 0, 0, (i * PI) / 3)
  const rings = [0, 1].map(() =>
    add(group, new TorusGeometry(1, 0.025, 8, 72), print('#3fb3aa', { flat: true }), 0, 5, -1),
  )

  const land = new Group()
  land.position.y = -10.5
  group.add(land)
  add(land, new CylinderGeometry(15, 13, 1.6, 48), print('#0b7a75'))
  const wall = print('#fff6ea')
  const roof = print('#d9481f')
  const dim = print('#0a5c58')
  const window_ = print('#ffd27a', { flat: true })
  const home = (x: number, z: number, s: number, lit: boolean) => {
    const h = new Group()
    h.position.set(x, 0.8, z)
    h.scale.setScalar(s)
    h.rotation.y = 0.35
    land.add(h)
    add(h, new BoxGeometry(4, 3, 4), lit ? wall : dim, 0, 1.5)
    add(h, new ConeGeometry(3.7, 2.6, 4), lit ? roof : dim, 0, 4.3, 0, 0, PI / 4)
    if (lit) add(h, new BoxGeometry(1.3, 1.3, 0.1), window_, 0, 1.7, 2.04)
  }
  home(6, 5, 1.25, true)
  for (const [x, z, s] of [
    [-10, 2, 0.8],
    [-6, -6, 0.9],
    [1, -9, 0.75],
    [8, -6, 0.85],
    [-4, 8, 0.7],
  ])
    home(x, z, s, false)
  const path = new CatmullRomCurve3(
    [
      [-11, 7],
      [-7, 4],
      [-2, 4.5],
      [0, 9],
      [4, 10.5],
      [6, 8.4],
    ].map(([x, z]) => new Vector3(x, 1.2, z)),
  )
  const dots = Array.from({ length: 22 }, (_, i) => {
    const p = path.getPoint(i / 21)
    return add(land, new SphereGeometry(0.26, 10, 8), window_, p.x, p.y, p.z)
  })
  const nurse = new Group()
  add(nurse, new CapsuleGeometry(0.55, 1.1, 8, 14), wall, 0, 1.2)
  add(nurse, new SphereGeometry(0.5, 14, 10), print('#e2ab84'), 0, 2.6)
  add(nurse, new BoxGeometry(0.7, 0.2, 0.2), roof, 0, 1.4, 0.55)
  add(nurse, new BoxGeometry(0.2, 0.7, 0.2), roof, 0, 1.4, 0.55)
  land.add(nurse)
  const point = new Vector3()
  return {
    group,
    move: ({ time, near }) => {
      star.rotation.y = Math.sin(time * 0.5) * 0.75
      const beat = Math.max(0, Math.sin(time * 2.6)) ** 6
      star.scale.setScalar(1 + beat * 0.07)
      rings.forEach((ring, i) => {
        const t = (time * 0.41 + i * 0.5) % 1
        ring.scale.setScalar(8 + t * 16)
        ring.visible = t < 0.9
      })
      const t = smooth(clamp((near + 0.55) / 0.75))
      path.getPoint(t, point)
      nurse.position.set(point.x, 0.1 + Math.abs(Math.sin(t * 40)) * 0.3, point.z)
      dots.forEach((dot, i) => (dot.visible = i / 21 > t))
    },
  }
}

/** Spectator: the last thing down here is an eye. It opens, and the way on is through the pupil. */
function eye(): Monument {
  const group = new Group()
  const ball = new Group()
  group.add(ball)
  add(ball, new SphereGeometry(10, 56, 40), print('#fff6e2', { dark: '#c9b48c' }))
  const cap = (angle: number, r: number, colour: string) =>
    add(
      ball,
      new SphereGeometry(r, 56, 20, 0, PI * 2, 0, angle),
      print(colour, { flat: true }),
      0,
      0,
      0,
      PI / 2,
    )
  cap(0.66, 10.06, '#e8b765')
  const rays = new Group()
  ball.add(rays)
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * PI * 2
    const ray = add(
      rays,
      new BoxGeometry(0.22, 1.9, 0.1),
      print('#a8772c', { flat: true }),
      Math.cos(a) * 4.9,
      Math.sin(a) * 4.9,
      8.86,
    )
    ray.rotation.z = a - PI / 2
    ray.rotation.x = 0
  }
  cap(0.34, 10.14, '#05070c')
  add(ball, new CircleGeometry(0.95, 24), print('#fff', { flat: true }), 2.6, 2.6, 9.62)
  const shell = print('#39466b', { side: DoubleSide, light: '#52618f', dark: '#1d2540' })
  const half = () => new SphereGeometry(10.9, 56, 20, 0, PI * 2, 0, PI / 2)
  const upper = add(group, half(), shell)
  const lower = add(group, half(), shell)
  const lashes = new Group()
  upper.add(lashes)
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.26
    const lash = add(
      lashes,
      new ConeGeometry(0.4, 4.2, 8),
      print('#e8b765'),
      Math.sin(a) * 12.2,
      0,
      Math.cos(a) * 12.2,
    )
    lash.rotation.set(PI / 2, 0, -a, 'YXZ')
    lash.rotation.y = a
    lash.rotation.z = 0
  }
  let blink = 3
  return {
    group,
    move: ({ near, dt, px, py }) => {
      blink -= dt
      if (blink < -0.16) blink = 2.4 + Math.random() * 3
      const open = near > 0.35 ? 1 : smooth(clamp((near + 0.6) / 0.42))
      const gap = (blink < 0 && near < 0.3 ? 0.06 : 1) * open
      upper.rotation.x += (-0.02 - gap * 0.86 - upper.rotation.x) * 0.3
      lower.rotation.x += (PI + 0.02 + gap * 0.74 - lower.rotation.x) * 0.3
      const free = near > 0.25 ? 0 : 1
      ball.rotation.y += (px * 0.5 * free - ball.rotation.y) * 0.1
      ball.rotation.x += (py * 0.3 * free - ball.rotation.x) * 0.1
    },
  }
}

/** In the order of the projects. The radius is what the diver has to stand back to see. */
export const MONUMENTS: { make: () => Monument; size: number }[] = [
  { make: pen, size: 15 },
  { make: goblin, size: 14.5 },
  { make: hall, size: 14.5 },
  { make: drop, size: 14 },
  { make: dial, size: 15.5 },
  { make: wheels, size: 13 },
  { make: beacon, size: 15 },
  { make: eye, size: 14.5 },
]

/** The paper boat, a hand-sized thing next to letters a hundred metres tall. */
export function paperBoat() {
  const group = new Group()
  const tri = (points: number[]) => {
    const g = new BufferGeometry()
    g.setFromPoints(
      Array.from(
        { length: points.length / 3 },
        (_, i) => new Vector3(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]),
      ),
    )
    g.computeVertexNormals()
    // The shader reads uv; paper has none.
    g.setAttribute('uv', g.getAttribute('position').clone())
    return g
  }
  const paper = print('#ffffff', { side: DoubleSide, dark: '#aab3d4' })
  const fold = print('#cdd2e0', { side: DoubleSide, dark: '#8f9ac4' })
  const hull = (z: number) => [
    -1.7,
    0.75,
    0,
    -1,
    -0.3,
    z,
    1,
    -0.3,
    z,
    -1.7,
    0.75,
    0,
    1,
    -0.3,
    z,
    1.7,
    0.75,
    0,
  ]
  add(group, tri(hull(0.55)), paper)
  add(group, tri(hull(-0.55)), fold)
  add(group, tri([0, 1.9, 0, -0.95, 0.1, 0.4, 0.95, 0.1, 0.4]), paper)
  add(group, tri([0, 1.9, 0, -0.95, 0.1, -0.4, 0.95, 0.1, -0.4]), fold)
  return group
}

export { add, InstancedMesh }
