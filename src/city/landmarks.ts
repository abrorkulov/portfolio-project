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
  LatheGeometry,
  Mesh,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Shape,
  SphereGeometry,
  TextureLoader,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Material, ShaderMaterial, Texture } from 'three'
import { bandpen } from '../data/site'
import { layersOf } from '../lib/discs'
import type { DiscKind } from '../lib/discs'
import { beam, shade } from './shade'

/** What a landmark is told every frame. */
export type Moment = {
  time: number
  dt: number
  /** −1 as you arrive, 0 in front of it, 1 as it goes out of sight. */
  near: number
  /** Where the pointer is, −1..1. */
  px: number
  py: number
  eye: Vector3
}
export type Landmark = { group: Group; move: (m: Moment) => void }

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

const lamp = (colour: string, power = 2) => shade('#000', { glow: colour, power })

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

function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  draw(c)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return { texture, c }
}

function picture(src: string): Texture {
  const texture = new TextureLoader().load(src)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/** A cone of light. It stands on its point and opens along +y. */
const searchlight = (to: Object3D, colour: string, long: number, wide: number, power: number) => {
  const cone = new CylinderGeometry(wide, 0.5, long, 28, 1, true).translate(0, long / 2, 0)
  const uv = cone.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
  const mesh = add(to, cone, beam(colour, power))
  mesh.renderOrder = 5
  return mesh
}

/** BandPen: a pen for a skyscraper, and next to it an essay eight floors high, being marked. */
function bandpenTower(): Landmark {
  const group = new Group()
  const W = 1180
  const H = 900
  type Word = { text: string; now?: string; x: number; y: number; w: number }
  const words: Word[] = []
  let marks = 0
  const { texture, c } = painted(W, H, (c) => {
    c.font = '600 58px "Schibsted Grotesk", sans-serif'
    let x = 130
    let y = 190
    for (const part of bandpen.sheet.text) {
      const pieces = typeof part === 'string' ? part.split(/(?<= )/) : [part.was]
      for (const piece of pieces) {
        const w = c.measureText(piece).width
        if (x + w > W - 70 && piece.trim().length > 1) {
          x = 130
          y += 142
        }
        if (y > H - 40) return
        const now = typeof part === 'string' ? undefined : part.now
        if (now) marks++
        words.push({ text: piece, now, x, y, w })
        x += w
      }
    }
  })
  let shown = -1
  const mark = (t: number) => {
    const step = Math.round(t * 60)
    if (step === shown) return
    shown = step
    c.fillStyle = '#f5ecd6'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#d8cdb0'
    for (let y = 210; y < H; y += 142) c.fillRect(0, y, W, 3)
    c.fillStyle = '#e8918b'
    c.fillRect(96, 0, 4, H)
    let i = 0
    for (const word of words) {
      c.font = '600 58px "Schibsted Grotesk", sans-serif'
      c.fillStyle = '#11163a'
      c.fillText(word.text, word.x, word.y)
      if (!word.now) continue
      const k = clamp(t * marks - i++)
      if (!k) continue
      c.strokeStyle = c.fillStyle = '#e01822'
      c.lineWidth = 9
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(word.x - 6, word.y - 14)
      c.lineTo(word.x - 6 + (word.w + 12) * clamp(k * 2), word.y - 24)
      c.stroke()
      if (k > 0.5) {
        c.font = '700 70px Caveat, cursive'
        c.save()
        c.beginPath()
        c.rect(word.x - 10, word.y - 130, (k - 0.5) * 2 * 420, 90)
        c.clip()
        c.fillText(word.now, word.x + 4, word.y - 58)
        c.restore()
      }
    }
    texture.needsUpdate = true
  }
  mark(0)

  const screen = new Group()
  screen.position.set(-7.5, 25, 7)
  screen.rotation.set(-0.02, 0.16, 0)
  group.add(screen)
  add(screen, new BoxGeometry(35.4, 27.4, 1.4), shade('#0c0e16', { metal: 0.8 }), 0, 0, -0.8)
  add(screen, new PlaneGeometry(34, 26), shade('#000', { map: texture, power: 0.92 }))
  for (const x of [-12, 0, 12])
    add(screen, new BoxGeometry(1, 18, 1), shade('#20242f', { metal: 0.8 }), x, -20, -1.4)

  // The tower: a body with windows, a red band, a collar of light and the nib for a spire.
  const pen = new Group()
  pen.position.set(17, 0, -4)
  group.add(pen)
  const glass = shade('#161d4a', { windows: 0.75, inside: '#ffd9a0', cell: [1.4, 1.1], metal: 0.6 })
  add(pen, new CylinderGeometry(6.4, 6.4, 30, 8), glass, 0, 15)
  add(pen, new CylinderGeometry(6.8, 6.8, 1.3, 32), lamp('#ff3a34', 2.6), 0, 30.4)
  add(
    pen,
    new CylinderGeometry(5.2, 6.4, 7, 32),
    shade('#f3e8cc', { metal: 0.6, glow: '#f3e8cc', power: 0.05 }),
    0,
    34.4,
  )
  add(pen, new CylinderGeometry(5.3, 5.3, 0.4, 32), lamp('#ffd9a0', 2), 0, 38)
  const nib = new Shape()
  nib.moveTo(-4.2, 0)
  nib.bezierCurveTo(-4.6, 6, -2.4, 11, 0, 17)
  nib.bezierCurveTo(2.4, 11, 4.6, 6, 4.2, 0)
  nib.holes.push(new Shape().absarc(0, 5, 0.85, 0, PI * 2, false) as Shape)
  add(
    pen,
    new ExtrudeGeometry(nib, {
      depth: 1.2,
      bevelEnabled: true,
      bevelSize: 0.35,
      bevelThickness: 0.35,
    }),
    shade('#d9b46a', { metal: 2.2, glow: '#ff8a4a', power: 0.12 }),
    0,
    38,
    -0.6,
  )
  add(pen, new BoxGeometry(0.22, 11, 0.4), lamp('#ff3a34', 3), 0, 49, 0.9)
  add(pen, new SphereGeometry(0.55, 12, 10), lamp('#ff3a34', 7), 0, 55.4)
  return {
    group,
    move: ({ near, time }) => {
      mark(smooth(clamp((near + 0.8) / 0.72)))
      screen.position.y = 25 + Math.sin(time * 0.6) * 0.15
    },
  }
}

/** Zlyden on a roof, the way big apes do it. The searchlights have found him and he is not pleased. */
function goblinTower(): Landmark {
  const group = new Group()
  const skin = shade('#7ea04e', { glow: '#86a35a', power: 0.1, metal: 0.25 })
  const dusk = shade('#5a7534', { glow: '#647f3f', power: 0.08, side: DoubleSide })
  const black = shade('#0e0c0a', { metal: 0.2 })
  const cream = shade('#e8dcb4', { glow: '#ffe9b0', power: 0.34, metal: 0 })
  add(group, new BoxGeometry(23, 17, 21), shade('#151a26', { windows: 0.62 }), 0, 8.5)
  add(group, new BoxGeometry(24.4, 1.2, 22.4), shade('#2a3040', { metal: 0.7 }), 0, 17.4)
  add(group, new BoxGeometry(24.8, 0.24, 22.8), lamp('#ffb052', 1.8), 0, 16.7)

  const body = new Group()
  body.position.set(0, 18, 0)
  group.add(body)
  const shirt = shade('#6b3d24', { glow: '#6b3d24', power: 0.1 })
  add(body, new SphereGeometry(7, 32, 24), shirt, 0, 3.4, -1.4).scale.set(1.05, 0.9, 0.85)
  for (const side of [-1, 1]) {
    // Knees over the edge, hands holding on to it.
    add(body, new CapsuleGeometry(2.3, 7, 8, 18), dusk, side * 5.2, 0.6, 7.4, PI / 2 - 0.15)
    add(body, new CapsuleGeometry(1.9, 6, 8, 18), dusk, side * 5.6, -3.6, 11.9, 0.1)
    add(body, new SphereGeometry(2.7, 20, 14), black, side * 5.7, -7.6, 13).scale.set(
      0.9,
      0.65,
      1.35,
    )
    add(body, new CapsuleGeometry(1.6, 7, 8, 18), skin, side * 9.2, 3, 4, 0.75, 0, side * 0.3)
    for (const f of [-1, 0, 1])
      add(body, new CapsuleGeometry(0.72, 1.5, 6, 10), skin, side * 10 + f * 1.4, -0.2, 11.4, 0.2)
  }

  const head = new Group()
  head.position.y = 12.4
  body.add(head)
  add(head, new SphereGeometry(8, 48, 32), skin).scale.set(1.12, 0.92, 0.94)
  for (const side of [-1, 1]) {
    const ear = new Shape()
    ear.moveTo(0, -2.4)
    ear.bezierCurveTo(4, -2.6, 8.6, 0.4, 11, 5.4)
    ear.bezierCurveTo(6.4, 5.8, 2.4, 4.2, 0, 2.4)
    const holder = new Group()
    holder.position.set(side * 7, 0.6, -1)
    holder.scale.x = side
    holder.rotation.y = side * -0.3
    head.add(holder)
    const make = (depth: number) =>
      new ExtrudeGeometry(ear, {
        depth,
        bevelEnabled: true,
        bevelSize: 0.35,
        bevelThickness: 0.35,
        bevelSegments: 3,
      })
    add(holder, make(1.1), shade('#7ea04e', { glow: '#86a35a', power: 0.1, side: DoubleSide }))
    add(holder, make(0.3), dusk, 1.4, 0.7, 1.15).scale.setScalar(0.66)
  }
  const eyes: Group[] = []
  const lids: Mesh[] = []
  for (const side of [-1, 1]) {
    const eye = new Group()
    eye.position.set(side * 3.35, 1.5, 6.85)
    eye.scale.z = 0.62
    head.add(eye)
    add(eye, new SphereGeometry(2.9, 28, 20), cream)
    const look = new Group()
    eye.add(look)
    add(look, new CircleGeometry(1.3, 28), shade('#000', { metal: -0.25 }), 0, 0, 2.96)
    add(look, new CircleGeometry(0.36, 16), lamp('#fff', 2.5), 0.42, 0.46, 3.02)
    eyes.push(look)
    lids.push(add(eye, new SphereGeometry(3.08, 28, 12, 0, PI * 2, 0, PI / 2), skin))
    add(
      head,
      new CapsuleGeometry(0.66, 4.8, 6, 12),
      black,
      side * 3.6,
      4.75,
      8.5,
      0,
      0,
      side * (PI / 2 + 0.42),
    )
  }
  add(head, new SphereGeometry(1.8, 24, 16), dusk, 0, -1.6, 7.9).scale.set(1.15, 0.85, 1)
  const lips = new CatmullRomCurve3(
    [
      [-4.6, -4.9, 5.3],
      [-2.2, -3.9, 6.6],
      [0, -3.7, 6.95],
      [2.2, -3.9, 6.6],
      [4.6, -4.9, 5.3],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
  )
  add(head, new TubeGeometry(lips, 30, 0.34, 8), black)
  for (const x of [-2.7, 2.7]) add(head, new ConeGeometry(0.66, 2, 12), cream, x, -3.4, 6.75)

  const hat = new Group()
  const month = new Date().getMonth()
  if (month === 11 || month === 0) {
    const wool = shade('#f4eee2', { glow: '#f4eee2', power: 0.14 })
    add(hat, new TorusGeometry(6.3, 1.4, 14, 40), wool, 0, 5, 0, PI / 2)
    add(
      hat,
      new ConeGeometry(6.2, 9, 32),
      shade('#c9301f', { glow: '#c9301f', power: 0.16 }),
      0.6,
      9.2,
      0,
      0,
      0,
      -0.14,
    )
    add(hat, new SphereGeometry(1.8, 20, 14), wool, 1.4, 13.9, 0)
  } else {
    for (const [x, r] of [
      [-2, 0.35],
      [0, 0],
      [2, -0.35],
    ])
      add(hat, new ConeGeometry(1.2, 5, 10), dusk, x, 9, 0, 0, 0, r)
  }
  head.add(hat)

  const lights = [
    [-26, 16, 0.5],
    [25, 14, -0.52],
    [-16, -20, 0.3],
    [22, -18, -0.34],
  ].map(([x, z, lean]) => {
    const mesh = searchlight(group, '#cfe0ff', 74, 6.5, 0.17)
    mesh.position.set(x, 2, z)
    mesh.userData.lean = -lean
    return mesh
  })

  // The plane that has to go round him.
  const plane = new Group()
  const tin = shade('#aeb8c8', { metal: 1.2, glow: '#aeb8c8', power: 0.06 })
  add(plane, new CapsuleGeometry(0.55, 3.2, 6, 12), tin, 0, 0, 0, PI / 2)
  add(plane, new BoxGeometry(6, 0.14, 1.1), tin, 0, 0.55, 0.5)
  add(plane, new BoxGeometry(6, 0.14, 1.1), tin, 0, -0.35, 0.5)
  add(plane, new BoxGeometry(2, 0.12, 0.7), tin, 0, 0.1, -2)
  add(plane, new BoxGeometry(0.12, 1.1, 0.7), tin, 0, 0.6, -2)
  const blink = add(plane, new SphereGeometry(0.22, 8, 6), lamp('#ff3524', 9), 0, 1.3, -2)
  add(plane, new SphereGeometry(0.2, 8, 6), lamp('#fff3d0', 9), 0, 0, 2.2)
  group.add(plane)

  let wait = 2
  return {
    group,
    move: ({ time, dt, px, py }) => {
      wait -= dt
      if (wait < -0.14) wait = 1.4 + Math.random() * 3
      const shut = wait < 0 ? 1.5 : 0.24
      lids.forEach((lid) => (lid.rotation.x = -0.5 + shut))
      eyes.forEach((eye) => {
        eye.rotation.y += (px * 0.62 - eye.rotation.y) * 0.12
        eye.rotation.x += (py * 0.5 - eye.rotation.x) * 0.12
      })
      head.rotation.set(
        0.1 + Math.sin(time * 0.9) * 0.03 + py * 0.08,
        px * 0.22,
        Math.sin(time * 0.7) * 0.05,
      )
      body.scale.y = 1 + Math.sin(time * 1.6) * 0.008
      hat.rotation.z = Math.sin(time * 1.4 + 1) * 0.04
      lights.forEach((mesh, i) =>
        mesh.rotation.set(
          Math.sin(time * 0.31 + i * 2) * 0.2,
          0,
          mesh.userData.lean + Math.sin(time * 0.4 + i * 1.7) * 0.2,
        ),
      )
      const a = time * 0.62
      plane.position.set(Math.cos(a) * 25, 37 + Math.sin(a * 2) * 3, Math.sin(a) * 23)
      plane.rotation.set(0, -a, -0.42)
      blink.visible = Math.sin(time * 9) > 0
    },
  }
}

/** Shtat: a round glass house where everybody is at work. Each floor comes on as you arrive. */
function shtatTower(): Landmark {
  const group = new Group()
  const FLOORS = 5
  const slab = shade('#2b1b10', { metal: 0.4 })
  const wood = shade('#7a4526', { side: DoubleSide, glow: '#a35a2a', power: 0.12 })
  const desk = shade('#c98a4b', { glow: '#c98a4b', power: 0.1 })
  const shirts = ['#f6ead9', '#7fc8b4', '#e5745e', '#8fa8f0'].map((c) =>
    shade(c, { glow: c, power: 0.16 }),
  )
  const face = shade('#e2ab84', { glow: '#e2ab84', power: 0.16 })
  const shots = ['app-office', 'app-tasks', 'app-deals', 'app-plan', 'app-team', 'app-summary'].map(
    (n) => shade('#000', { map: picture(`/work/shtat/${n}.webp`), power: 1 }),
  )
  const rings: ShaderMaterial[] = []
  const floors: Group[] = []
  const inside: Group[] = []
  for (let f = 0; f < FLOORS; f++) {
    const floor = new Group()
    floor.position.y = 3.4 + f * 7.6
    group.add(floor)
    floors.push(floor)
    add(floor, new CylinderGeometry(13.2, 13.2, 0.9, 64), slab, 0, -2.7)
    const ring = lamp('#ffbe72', 2.2)
    rings.push(ring)
    add(floor, new TorusGeometry(13.25, 0.16, 8, 80), ring, 0, -2.4, 0, PI / 2)
    const room = new Group()
    floor.add(room)
    inside.push(room)
    add(room, new CylinderGeometry(11.4, 11.4, 5.6, 56, 1, true, PI * 0.3, PI * 1.4), wood, 0, 0.6)
    const cove = lamp('#ffd9a0', 1.7)
    rings.push(cove)
    add(room, new TorusGeometry(11.2, 0.14, 8, 56, PI * 1.4), cove, 0, 3.2, 0, -PI / 2, 0, PI * 0.8)
    for (let i = 0; i < 7; i++) {
      const a = PI + (i - 3) * 0.56
      const x = Math.sin(a)
      const z = Math.cos(a)
      add(
        room,
        new PlaneGeometry(4.9, 3),
        shots[(i + f * 2) % shots.length],
        x * 10.9,
        1.1,
        z * 10.9,
        0,
        a + PI,
      )
      add(room, new BoxGeometry(3.4, 0.28, 1.5), desk, x * 7.6, -0.9, z * 7.6, 0, a)
      add(room, new CapsuleGeometry(0.56, 0.95, 6, 12), shirts[(i + f) % 4], x * 9, -0.7, z * 9)
      add(room, new SphereGeometry(0.47, 14, 10), face, x * 9, 0.75, z * 9)
    }
    add(room, new CylinderGeometry(2.5, 1.7, 0.7, 32), desk, 0, -1.8)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2
      add(floor, new BoxGeometry(0.16, 7, 0.16), slab, Math.sin(a) * 13, 0.8, Math.cos(a) * 13)
    }
  }
  add(group, new CylinderGeometry(13.2, 13.2, 1.2, 64), slab, 0, 3.4 + FLOORS * 7.6 - 2.7)
  add(
    group,
    new CylinderGeometry(6, 7.4, 3, 40),
    shade('#1c120b', { windows: 0.7, inside: '#ffab4a' }),
    0,
    FLOORS * 7.6 + 3,
  )
  const on = rings.map((m) => m.uniforms.uGlowPower.value as number)
  return {
    group,
    move: ({ near, time }) => {
      floors.forEach((floor, f) => {
        const t = near + 0.85 - f * 0.1
        // A tube light tries twice before it stays on.
        const up = t > 0.12 || (t > 0 && Math.sin(t * 170) > 0)
        inside[f].visible = up
        rings[f * 2].uniforms.uGlowPower.value = up ? on[f * 2] : 0.15
        inside[f].rotation.y = Math.sin(time * 0.2 + f * 0.9) * 0.16
        floor.scale.setScalar(1)
      })
    },
  }
}

// From extension/veil.js in the Rosa repo, the part that hides what is in an .env file.
const CODE = `class Veil {
  draw() {
    for (const editor of
      window.visibleTextEditors) {
      if (!this.covers(
        editor.document)) continue
      editor.setDecorations(
        this.paint, spots)
    }
  }
}

# .env
API_KEY=••••••••••••
DB_URL=•••••••••••••`.split('\n')

/** Rosa means dew: a drop of glass forty metres high, and the code that runs inside it. */
function rosaTower(): Landmark {
  const group = new Group()
  const radius = (t: number) => Math.max(0.02, 17 * Math.sin(PI * t) * (1 - t) ** 0.62 * 1.12)
  const base = -1.5
  const high = 46
  const rib = shade('#2f8f7e', { glow: '#3fe0c0', power: 0.2, metal: 1 })
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2
    const points = Array.from({ length: 26 }, (_, k) => {
      const t = k / 25
      const turn = a + t * 0.9
      return new Vector3(Math.cos(turn) * radius(t), base + t * high, Math.sin(turn) * radius(t))
    })
    add(group, new TubeGeometry(new CatmullRomCurve3(points), 44, 0.15, 5), rib)
  }
  for (let i = 1; i < 14; i++) {
    const t = i / 15
    add(
      group,
      new TorusGeometry(radius(t), 0.11, 6, 72),
      lamp('#7dffe0', i % 3 ? 0.25 : 0.8),
      0,
      base + t * high,
      0,
      PI / 2,
    )
  }
  const outline = Array.from(
    { length: 40 },
    (_, i) => new Vector2(radius(i / 39) * 0.985, base + (i / 39) * high),
  )
  const glass = shade('#041512', { side: BackSide, metal: -0.25 })
  add(group, new LatheGeometry(outline, 64), glass)

  const W = 1024
  const H = 1152
  const { texture, c } = painted(W, H, () => {})
  let typed = -1
  const type = (n: number) => {
    if (n === typed) return
    typed = n
    c.clearRect(0, 0, W, H)
    c.font = '600 48px "IBM Plex Mono", monospace'
    let left = n
    CODE.forEach((line, i) => {
      const part = line.slice(0, Math.max(0, left))
      left -= line.length + 1
      const y = 72 + i * 70
      c.fillStyle = /^(#|API|DB)/.test(line)
        ? '#ffc46b'
        : /class|for|const|if|draw/.test(line)
          ? '#7dffe0'
          : '#f1fffb'
      c.fillText(part, 40, y)
      if (left < 0 && left >= -line.length - 1)
        c.fillRect(44 + c.measureText(part).width, y - 40, 26, 50)
    })
    texture.needsUpdate = true
  }
  type(0)
  const page = add(
    group,
    new PlaneGeometry(23, 26),
    shade('#000', { map: texture, power: 1.15, side: DoubleSide }),
    1.2,
    16,
    18,
  )
  const total = CODE.join('\n').length

  const drop = add(group, new SphereGeometry(0.9, 20, 14), lamp('#7dffe0', 3.4))
  const ripples = [0, 1, 2].map(() =>
    add(group, new TorusGeometry(1, 0.012, 6, 90), lamp('#7dffe0', 0.7), 0, 0.3, 0, PI / 2),
  )
  return {
    group,
    move: ({ time, near }) => {
      type(Math.floor(total * clamp((near + 0.8) / 0.7)))
      page.position.y = 16 + Math.sin(time * 0.8) * 0.3
      const t = (time * 0.35) % 1
      drop.position.y = 45 + 40 * (1 - Math.min(1, t * 1.6) ** 2)
      drop.scale.set(1, 1.25, 1)
      drop.visible = t < 0.62
      ripples.forEach((ring, i) => {
        const k = (time * 0.22 + i / 3) % 1
        ring.scale.setScalar(12 + k * 26)
        ring.visible = k < 0.94 && near < 0.3
      })
    },
  }
}

/** Daily Hours: the day as a gate over the road. It winds up to now, and you fly through it. */
function hoursGate(): Landmark {
  const group = new Group()
  const wheel = new Group()
  wheel.position.y = 27
  group.add(wheel)
  const parts: [number, number, string][] = [
    [505, 550, '#5fe0bf'],
    [555, 790, '#ff9a3c'],
    [845, 875, '#7f9dff'],
    [880, 965, '#ff5f45'],
    [970, 1110, '#ff9a3c'],
    [1115, 1180, '#5fe0bf'],
    [1230, 1262, '#7f9dff'],
    [1265, 1370, '#ff9a3c'],
  ]
  const turn = (m: number) => PI / 2 - (m / 1440) * PI * 2
  const metal = shade('#26343c', { metal: 1.3 })
  add(wheel, arc(18.4, 24.4, 0, PI * 2, 3.4), metal)
  add(wheel, new TorusGeometry(18.3, 0.18, 8, 120), lamp('#ffd9a0', 1.8), 0, 0, 1.7)
  add(wheel, new TorusGeometry(24.5, 0.18, 8, 120), lamp('#ffd9a0', 1.8), 0, 0, 1.7)
  const segments = parts.map(([from, to, colour]) =>
    add(
      wheel,
      arc(19.2, 23.6, turn(to), turn(from), 3.9),
      shade(colour, { glow: colour, power: 0.95 }),
    ),
  )
  for (let h = 0; h < 24; h++) {
    const a = turn(h * 60)
    const long = h % 6 === 0
    add(
      wheel,
      new BoxGeometry(long ? 2.6 : 1.2, 0.34, 0.6),
      lamp(long ? '#fff0d2' : '#7ea3b0', long ? 2 : 0.8),
      Math.cos(a) * (long ? 26.6 : 26),
      Math.sin(a) * (long ? 26.6 : 26),
      0,
      0,
      0,
      a,
    )
  }
  const sun = new Group()
  add(sun, new SphereGeometry(1.5, 24, 16), lamp('#ffc46b', 3.6))
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    add(
      sun,
      new BoxGeometry(1.3, 0.3, 0.3),
      lamp('#ffc46b', 2.6),
      Math.cos(a) * 2.8,
      Math.sin(a) * 2.8,
      0,
      0,
      0,
      a,
    )
  }
  wheel.add(sun)
  const hand = add(wheel, new BoxGeometry(0.42, 7.4, 0.7), lamp('#ffffff', 3.4))
  // Two towers hold it over the road.
  for (const side of [-1, 1]) {
    add(group, new BoxGeometry(6, 31, 7), shade('#131a22', { windows: 0.6 }), side * 28.5, 15.5)
    add(group, new BoxGeometry(6.4, 0.3, 7.4), lamp('#ffb65c', 2), side * 28.5, 31.2)
  }
  return {
    group,
    move: ({ time, near }) => {
      const now = new Date()
      const minute = ((now.getUTCHours() + 5) % 24) * 60 + now.getUTCMinutes()
      // The day winds itself up to the current minute in Tashkent.
      const at = turn(minute * smooth(clamp((near + 0.85) / 0.7)))
      sun.position.set(Math.cos(at) * 14.6, Math.sin(at) * 14.6, 0)
      sun.rotation.z = time * 0.4
      hand.position.set(Math.cos(at) * 21.6, Math.sin(at) * 21.6, 2.3)
      hand.rotation.z = at - PI / 2
      segments.forEach((mesh, i) => {
        const up = smooth(clamp((near + 0.8 - i * 0.05) / 0.12))
        mesh.visible = up > 0
        mesh.scale.z = Math.max(0.01, up)
      })
    },
  }
}

const drawn = new Map<DiscKind, CanvasTexture>()
/** BirKun's own drawing of a profession, painted on a canvas from the same path data. */
function face(kind: DiscKind) {
  const done = drawn.get(kind)
  if (done) return done
  const { texture } = painted(512, 512, (c) => {
    c.scale(2.56, 2.56)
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
  })
  drawn.set(kind, texture)
  return texture
}

/** BirKun: a stadium. The professions roll round its edge, and today's one is on the pitch. */
function birkunArena(): Landmark {
  const group = new Group()
  const kinds: DiscKind[] = ['bread', 'wheel', 'horizon', 'cup', 'orchestra', 'turbine']
  const wall = shade('#2a1a10', {
    windows: 0.8,
    inside: '#ffc070',
    cell: [1, 1.3],
    side: DoubleSide,
  })
  add(group, new CylinderGeometry(27, 23.5, 9, 72, 1, true), wall, 0, 4.5)
  const bowl = [
    [18, 1.4],
    [20, 3.6],
    [22, 6.2],
    [24, 9],
    [27, 9.2],
  ].map(([x, y]) => new Vector2(x, y))
  add(
    group,
    new LatheGeometry(bowl, 72),
    shade('#5a3a22', { side: DoubleSide, glow: '#a8662e', power: 0.14 }),
  )
  add(group, new TorusGeometry(27, 0.2, 8, 120), lamp('#ffd08a', 2.6), 0, 9.3, 0, PI / 2)
  add(group, new TorusGeometry(18, 0.16, 8, 100), lamp('#ffd08a', 2), 0, 1.6, 0, PI / 2)

  const pitch = new Group()
  pitch.position.y = 1.8
  group.add(pitch)
  const today = shade('#000', { map: face('bread'), power: 1 })
  const disc = add(pitch, new CircleGeometry(16.8, 72), today, 0, 0, 0, -PI / 2)
  const R = 5.4
  const coins = kinds.map((kind) => {
    const coin = new Group()
    const spin = new Group()
    coin.add(spin)
    const map = face(kind)
    add(
      spin,
      new CylinderGeometry(R, R, 1.2, 48, 1, true),
      shade('#ffe4b0', { glow: '#ffbf6a', power: 0.5 }),
      0,
      0,
      0,
      PI / 2,
    )
    add(spin, new CircleGeometry(R, 48), shade('#000', { map, power: 0.95 }), 0, 0, 0.61)
    add(spin, new CircleGeometry(R, 48), shade('#000', { map, power: 0.95 }), 0, 0, -0.61, 0, PI)
    group.add(coin)
    return { coin, spin }
  })
  // Floodlights.
  for (const a of [0.6, 2.2, 3.9, 5.5]) {
    const x = Math.cos(a) * 30
    const z = Math.sin(a) * 30
    add(group, new BoxGeometry(0.5, 21, 0.5), shade('#3a3f4a', { metal: 1 }), x, 10.5, z)
    add(group, new BoxGeometry(4.4, 2.2, 0.5), lamp('#fff0d2', 3.6), x, 21.5, z, 0, PI / 2 - a)
  }
  let at = 0
  let turned = 0
  return {
    group,
    move: ({ time, near }) => {
      const go = time * 0.1 + near * 0.55
      coins.forEach(({ coin, spin }, i) => {
        const a = (i / coins.length) * PI * 2 + go
        coin.position.set(Math.sin(a) * 25.4, 9.3 + R, Math.cos(a) * 25.4)
        coin.rotation.y = a
        spin.rotation.z = (-a * 25.4) / R
      })
      // The pitch turns over to the next profession every few seconds.
      const phase = (time % 4.6) / 4.6
      const flip = clamp((phase - 0.8) / 0.2)
      const slot = Math.floor(time / 4.6)
      if (slot !== turned && flip === 0) {
        turned = slot
        at = (at + 1) % kinds.length
      }
      today.uniforms.uMap.value = face(kinds[flip > 0.5 ? (at + 1) % kinds.length : at])
      disc.scale.setScalar(1 - Math.sin(flip * PI) * 0.985)
      pitch.rotation.y = time * 0.12
    },
  }
}

/** HamshiraGo: the hospital with its star on, one lit house, and somebody already on the way there. */
function hamshiraHospital(): Landmark {
  const group = new Group()
  const wall = shade('#5d7678', { windows: 0.62, inside: '#bff6ef', cell: [1.2, 1.5] })
  add(group, new BoxGeometry(20, 25, 9), wall, -2, 12.5, -7)
  add(group, new BoxGeometry(9, 17, 13), wall, -14, 8.5, -4)
  add(group, new BoxGeometry(12, 11, 12), wall, 11.5, 5.5, -4)
  add(group, new BoxGeometry(20.4, 0.3, 9.4), lamp('#36e6dc', 2.2), -2, 25.1, -7)
  add(group, new BoxGeometry(12.4, 0.26, 12.4), lamp('#36e6dc', 1.8), 11.5, 11.1, -4)
  add(group, new BoxGeometry(8, 0.8, 5), shade('#dfeceb'), -2, 4.6, 0)
  add(group, new BoxGeometry(7.4, 3.6, 0.3), lamp('#fff4dc', 1.5), -2, 2, -2.3)
  // A pad on the low roof.
  add(group, new CylinderGeometry(4.6, 4.6, 0.3, 40), shade('#24303a'), 11.5, 11.4, -4)
  add(group, new TorusGeometry(4.1, 0.13, 8, 48), lamp('#ffe27a', 2.4), 11.5, 11.7, -4, PI / 2)

  const star = new Group()
  star.position.set(-2, 36, -5)
  group.add(star)
  for (let i = 0; i < 3; i++)
    add(
      star,
      new CapsuleGeometry(1.7, 11, 10, 24),
      shade('#bff', { glow: '#5ffaf0', power: 0.85 }),
      0,
      0,
      0,
      0,
      0,
      (i * PI) / 3,
    )
  add(group, new CylinderGeometry(0.4, 0.4, 7, 10), shade('#9fb0b0', { metal: 1 }), -2, 28, -6)
  const rings = [0, 1, 2].map(() =>
    add(group, new TorusGeometry(1, 0.012, 8, 90), lamp('#36e6dc', 1.6), -2, 36, -6),
  )

  const dim = shade('#0d2a2c')
  const home = (x: number, z: number, s: number, lit: boolean) => {
    const h = new Group()
    h.position.set(x, 0, z)
    h.scale.setScalar(s)
    h.rotation.y = -0.3
    group.add(h)
    add(
      h,
      new BoxGeometry(4, 3, 4),
      lit ? shade('#fff0d8', { glow: '#ffcf8a', power: 0.3 }) : dim,
      0,
      1.5,
    )
    add(
      h,
      new ConeGeometry(3.7, 2.6, 4),
      lit ? shade('#e0502a', { glow: '#ff5a2a', power: 0.25 }) : dim,
      0,
      4.3,
      0,
      0,
      PI / 4,
    )
    if (lit) add(h, new BoxGeometry(1.4, 1.4, 0.1), lamp('#ffd27a', 4), 0, 1.7, 2.04)
  }
  home(17, 11, 1.4, true)
  for (const [x, z, s] of [
    [26, 3, 1],
    [25, 18, 0.9],
    [8, 20, 0.9],
    [-20, 14, 1],
    [-14, 22, 0.9],
  ])
    home(x, z, s, false)
  const path = new CatmullRomCurve3(
    [
      [-2, 1],
      [-3, 6],
      [-9, 9],
      [-6, 14],
      [2, 13],
      [8, 15],
      [15, 18],
    ].map(([x, z]) => new Vector3(x, 0.5, z)),
  )
  const line = new TubeGeometry(path, 120, 0.2, 6)
  const count = line.index!.count
  add(group, line, lamp('#36e6dc', 2.6))
  const nurse = new Group()
  const coat = shade('#fff', { glow: '#ffffff', power: 0.8 })
  add(nurse, new CapsuleGeometry(0.62, 1.3, 8, 14), coat, 0, 1.4)
  add(
    nurse,
    new SphereGeometry(0.56, 14, 10),
    shade('#e2ab84', { glow: '#e2ab84', power: 0.5 }),
    0,
    3,
  )
  add(nurse, new BoxGeometry(1, 0.3, 0.3), lamp('#ff5a2a', 2), 0, 1.7, 0.62)
  add(nurse, new BoxGeometry(0.3, 1, 0.3), lamp('#ff5a2a', 2), 0, 1.7, 0.62)
  group.add(nurse)
  const point = new Vector3()
  return {
    group,
    move: ({ time, near }) => {
      star.rotation.y = Math.sin(time * 0.5) * 0.6
      const beat = Math.max(0, Math.sin(time * 2.6)) ** 6
      star.scale.setScalar(1 + beat * 0.08)
      rings.forEach((ring, i) => {
        const t = (time * 0.35 + i / 3) % 1
        ring.scale.setScalar(8 + t * 20)
        ring.visible = t < 0.92
      })
      const t = smooth(clamp((near + 0.7) / 0.95))
      line.setDrawRange(0, Math.floor((count * t) / 3) * 3)
      path.getPoint(t, point)
      nurse.position.set(point.x, 0.2 + Math.abs(Math.sin(t * 60)) * 0.4, point.z)
      nurse.rotation.y = Math.sin(t * 9) * 0.4
    },
  }
}

/** Spectator: the tower that looks back. The beam goes where your pointer goes. */
function spectatorTower(): Landmark {
  const group = new Group()
  const stone = shade('#0d1220', { windows: 0.2, inside: '#e8b765', cell: [1, 1.8], metal: 0.7 })
  add(group, new CylinderGeometry(4.4, 9.5, 36, 8), stone, 0, 18)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + PI / 8
    const fin = add(
      group,
      new BoxGeometry(0.7, 40, 2.6),
      shade('#161d30', { metal: 1.2 }),
      Math.sin(a) * 7.2,
      19.5,
      Math.cos(a) * 7.2,
    )
    fin.rotation.order = 'YXZ'
    fin.rotation.set(-0.14, a, 0)
  }
  const head = new Group()
  head.position.y = 46
  group.add(head)
  // Two horns hold the eye.
  for (const side of [-1, 1]) {
    const horn = new CatmullRomCurve3(
      [
        [3, -11, 0],
        [10.4, -6, -1],
        [12.4, 1.5, -1],
        [9.4, 9.4, -0.5],
      ].map(([x, y, z]) => new Vector3(x * side, y, z)),
    )
    add(head, new TubeGeometry(horn, 40, 0.95, 10), shade('#161d30', { metal: 1.4 }))
    add(head, new SphereGeometry(0.7, 12, 10), lamp('#ffbe3d', 5), side * 9.3, 10, -0.5)
  }
  const { texture: iris } = painted(512, 512, (c) => {
    c.fillStyle = '#f7e6c0'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    c.fillStyle = '#e8930c'
    c.beginPath()
    c.arc(0, 0, 170, 0, PI * 2)
    c.fill()
    c.lineWidth = 5
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * PI * 2
      c.strokeStyle = i % 3 ? '#ffc23a' : '#8a3a04'
      c.beginPath()
      c.moveTo(Math.cos(a) * 74, Math.sin(a) * 74)
      c.lineTo(Math.cos(a) * (130 + ((i * 37) % 36)), Math.sin(a) * (130 + ((i * 37) % 36)))
      c.stroke()
    }
    c.fillStyle = '#050608'
    c.beginPath()
    c.arc(0, 0, 78, 0, PI * 2)
    c.fill()
  })
  const ball = new Group()
  head.add(ball)
  add(ball, new SphereGeometry(8, 48, 32), shade('#f7e6c0', { glow: '#ffdf9a', power: 0.5 }))
  // The iris sits on the ball as a cap.
  const cap = new SphereGeometry(8.06, 48, 24, 0, PI * 2, 0, 0.72).rotateX(PI / 2)
  const uv = cap.attributes.uv
  const at = cap.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + at.getX(i) / 10.8, 0.5 + at.getY(i) / 10.8)
  add(ball, cap, shade('#000', { map: iris, power: 1.25 }))
  const lidMaterial = shade('#1a2238', { metal: 1.3, side: DoubleSide })
  const upper = add(head, new SphereGeometry(8.7, 48, 20, 0, PI * 2, 0, PI / 2), lidMaterial)
  const lower = add(head, new SphereGeometry(8.7, 48, 20, 0, PI * 2, PI / 2, PI / 2), lidMaterial)

  const sweep = new Group()
  ball.add(sweep)
  sweep.rotation.x = PI / 2
  searchlight(sweep, '#ffcf7a', 120, 15, 0.1)
  const aim = new Vector3()
  const target = new Object3D()
  group.add(target)
  let wait = 3
  return {
    group,
    move: ({ time, dt, near, px, py }) => {
      wait -= dt
      if (wait < -0.2) wait = 2 + Math.random() * 4
      const open = smooth(clamp((near + 0.7) / 0.35)) * (wait < 0 ? 0.1 : 1)
      upper.rotation.x += (-0.12 - open * 0.62 - upper.rotation.x) * Math.min(1, dt * 14)
      lower.rotation.x += (0.12 + open * 0.42 - lower.rotation.x) * Math.min(1, dt * 14)
      aim.set(
        px * 0.62 + Math.sin(time * 0.4) * 0.16,
        py * 0.42 + 0.26 + Math.sin(time * 0.33) * 0.05,
        0,
      )
      ball.rotation.y += (aim.x - ball.rotation.y) * Math.min(1, dt * 6)
      ball.rotation.x += (aim.y - ball.rotation.x) * Math.min(1, dt * 6)
      head.position.y = 46 + Math.sin(time * 0.7) * 0.3
    },
  }
}

/** The end of the road. The lid of the processor slides apart, and the way on is down into the die. */
export function core(): Landmark {
  const group = new Group()
  add(group, new BoxGeometry(124, 2, 124), shade('#0b2b20', { metal: 0.5 }), 0, 1)
  add(group, new BoxGeometry(124.6, 0.3, 124.6), lamp('#6f9bff', 1.3), 0, 0.3)
  const gold = shade('#c99a3f', { metal: 1.8, glow: '#ffb03c', power: 0.16 })
  for (let i = 0; i < 30; i++)
    for (const side of [-1, 1]) {
      const x = (i - 14.5) * 4
      add(group, new BoxGeometry(1.7, 0.5, 4.4), gold, x, 2.2, side * 57)
      add(group, new BoxGeometry(4.4, 0.5, 1.7), gold, side * 57, 2.2, x)
    }
  const { texture } = painted(1024, 1024, (c) => {
    c.fillStyle = '#02040c'
    c.fillRect(0, 0, 1024, 1024)
    let n = 11
    const r = () => (n = (n * 16807) % 2147483647) / 2147483647
    // Blocks of memory and logic, the way a die looks under a microscope.
    const block = (x: number, y: number, w: number, h: number, deep: number) => {
      if (deep && (w > 90 || h > 90)) {
        const k = 0.3 + r() * 0.4
        if (w > h) {
          block(x, y, w * k, h, deep - 1)
          block(x + w * k, y, w * (1 - k), h, deep - 1)
        } else {
          block(x, y, w, h * k, deep - 1)
          block(x, y + h * k, w, h * (1 - k), deep - 1)
        }
        return
      }
      const tint = ['#2c55ff', '#6fa0ff', '#d8e6ff', '#ffb052', '#1a2f9c'][Math.floor(r() * 5)]
      const cell = 4 + Math.floor(r() * 3) * 3
      for (let i = x + 5; i < x + w - 5; i += cell)
        for (let j = y + 5; j < y + h - 5; j += cell) {
          c.globalAlpha = 0.25 + r() * 0.75
          c.fillStyle = tint
          c.fillRect(i, j, cell - 2, cell - 2)
        }
      c.globalAlpha = 1
    }
    block(16, 16, 992, 992, 9)
  })
  texture.wrapS = texture.wrapT = RepeatWrapping
  const die = shade('#000', { map: texture, power: 0.95 })
  add(group, new PlaneGeometry(58, 58), die, 0, 2.3, 0, -PI / 2)

  const { texture: engraved } = painted(1024, 1024, (c) => {
    c.clearRect(0, 0, 1024, 1024)
    c.fillStyle = '#0c1018'
    c.font = '800 118px Anybody, sans-serif'
    c.fillText('JAHONGIR', 90, 560)
    c.fillText('ABRORKULOV', 90, 680)
    c.font = '500 44px "IBM Plex Mono", monospace'
    c.fillText('Made in Tashkent', 94, 760)
  })
  const steel = shade('#b9ab93', { metal: 1.9, glow: '#a89c88', power: 0.1 })
  const halves = [-1, 1].map((side) => {
    const half = new Group()
    group.add(half)
    add(half, new BoxGeometry(44, 5, 88), steel, side * 22, 5)
    add(half, new BoxGeometry(0.3, 5.1, 88), lamp('#9cc0ff', 2.4), side * 0.1, 5)
    const plate = new PlaneGeometry(44, 88).rotateX(-PI / 2)
    const uv = plate.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, side < 0 ? uv.getX(i) / 2 : 0.5 + uv.getX(i) / 2)
    add(half, plate, shade('#000', { map: engraved, power: 1 }), side * 22, 7.56)
    return half
  })
  return {
    group,
    move: ({ near, time }) => {
      const open = smooth(clamp((near - 0.02) / 0.6)) * 34
      halves[0].position.x = -open
      halves[1].position.x = open
      die.uniforms.uGlowPower.value = 0.9 + Math.sin(time * 2) * 0.15
    },
  }
}

export const LANDMARKS = [
  goblinTower,
  rosaTower,
  shtatTower,
  bandpenTower,
  hoursGate,
  birkunArena,
  hamshiraHospital,
  spectatorTower,
]
