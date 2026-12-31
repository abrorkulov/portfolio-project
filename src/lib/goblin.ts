/**
 * Zlyden, drawn by the same numbers as in the Windows app: a port of PetView.cs from
 * github.com/abrorkulov/desktop-goblin from WPF to a canvas. The body is 200×220, and
 * the canvas around it has room for arms, hats and jumps.
 */
export type Mood = 'angry' | 'smug' | 'laugh' | 'shock' | 'happy' | 'sleepy'

export const ROOM = { w: 260, h: 300, x: 30, top: 60, bottom: 20 }

export type Pose = {
  mood: Mood
  phase: number
  stride: number
  mouth: number
  lookX: number
  lookY: number
  squash: number
  tilt: number
  blink: number
  lift: number
  armL: number
  armR: number
  facing: 1 | -1
}

export const restPose = (): Pose => ({
  mood: 'angry',
  phase: 0,
  stride: 0,
  mouth: 0,
  lookX: 0,
  lookY: 0,
  squash: 0,
  tilt: 0,
  blink: 0,
  lift: 0,
  armL: 22,
  armR: 22,
  facing: 1,
})

export const SKINS = [
  { name: 'Goblin', body: '#86A35A', dark: '#647F3F', cloth: '#C2512F', clothDark: '#983B20' },
  { name: 'Imp', body: '#BF5242', dark: '#94392C', cloth: '#39404E', clothDark: '#272C37' },
  { name: 'Undead', body: '#A3ACB0', dark: '#7D888E', cloth: '#4E6277', clothDark: '#38485A' },
  { name: 'Pumpkin', body: '#DE932F', dark: '#B06E1B', cloth: '#5B4A3C', clothDark: '#40342A' },
] as const

export const HATS = ['none', 'crown', 'ushanka', 'santa', 'saucepan', 'party'] as const
export type Hat = (typeof HATS)[number]

/** The app puts the Santa hat on by itself from 10 December to 14 January. So does this. */
export const seasonHat = (now = new Date()): Hat => {
  const m = now.getMonth()
  const d = now.getDate()
  return (m === 11 && d >= 10) || (m === 0 && d <= 14) ? 'santa' : 'none'
}

const INK = '#1E1B18'
const EYE = '#FBF3D6'
const TOOTH = '#F7EED2'

const EAR_L = 'M52,74C38,58 22,50 8,52C12,72 26,92 50,98Z'
const EAR_L_IN = 'M48,78C38,68 28,62 20,61C24,74 34,86 48,90Z'
const EAR_R = 'M148,74C162,58 178,50 192,52C188,72 174,92 150,98Z'
const EAR_R_IN = 'M152,78C162,68 172,62 180,61C176,74 166,86 152,90Z'
const HEAD =
  'M100,40C138,40 158,60 158,88C158,118 134,136 100,136C66,136 42,118 42,88C42,60 62,40 100,40Z'
const TUFT = 'M86,44L80,24L95,36L101,16L108,36L123,26L115,45Z'
const BODY = 'M72,128C64,146 62,168 64,186C84,194 116,194 136,186C138,168 136,146 128,128Z'
const POCKET = 'M82,164L118,164L124,182C110,186 90,186 76,182Z'

/** The outlines, for anything that wants him as SVG. */
export const PARTS = { head: HEAD, earL: EAR_L, earR: EAR_R, tuft: TUFT }

type Ctx = CanvasRenderingContext2D
type Line = [color: string, width: number]

function shape(c: Ctx, path: Path2D, fill?: string, line?: Line) {
  if (fill) {
    c.fillStyle = fill
    c.fill(path)
  }
  if (line) {
    c.strokeStyle = line[0]
    c.lineWidth = line[1]
    c.stroke(path)
  }
}
const drawn = (c: Ctx, d: string, fill?: string, line?: Line) => shape(c, new Path2D(d), fill, line)

function oval(c: Ctx, x: number, y: number, rx: number, ry: number, fill?: string, line?: Line) {
  const p = new Path2D()
  p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  shape(c, p, fill, line)
}

function stick(c: Ctx, x1: number, y1: number, x2: number, y2: number, line: Line) {
  const p = new Path2D()
  p.moveTo(x1, y1)
  p.lineTo(x2, y2)
  shape(c, p, undefined, line)
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export function drawGoblin(
  c: Ctx,
  p: Pose,
  skin: (typeof SKINS)[number],
  hat: Hat,
  scale: number,
  spin = 0,
) {
  c.save()
  c.setTransform(scale, 0, 0, scale, 0, 0)
  c.clearRect(0, 0, ROOM.w, ROOM.h)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.translate(ROOM.x, ROOM.top)
  c.translate(100, 110)
  c.rotate(spin)
  c.translate(-100, -110 - p.lift)
  c.translate(100, 210)
  c.scale(p.facing * (1 + p.squash), 1 - p.squash)
  c.translate(0, -2)
  c.rotate((p.tilt * Math.PI) / 180)
  c.translate(-100, -208)

  const ink: Line = [INK, 4]
  const thin: Line = [INK, 2.6]

  for (let i = 0; i < 2; i++) {
    const a = Math.sin(p.phase + i * Math.PI) * p.stride
    const up = Math.max(0, Math.cos(p.phase + i * Math.PI)) * Math.abs(p.stride) * 0.55
    const hip = i === 0 ? 85 : 115
    const footY = 203 - up
    stick(c, hip, 180, hip + a, footY - 5, [INK, 19])
    stick(c, hip, 180, hip + a, footY - 5, [skin.clothDark, 11])
    oval(c, hip + a + 4, footY, 14, 7.5, skin.dark, ink)
  }

  drawn(c, BODY, skin.cloth, ink)
  drawn(c, POCKET, skin.clothDark, thin)
  stick(c, 92, 138, 90, 154, thin)
  stick(c, 108, 138, 111, 152, thin)

  for (const side of [-1, 1] as const) {
    const a = ((side < 0 ? p.armL : p.armR) * Math.PI) / 180
    const sx = side < 0 ? 71 : 129
    const reach = (r: number): [number, number] => [
      sx + side * Math.sin(a) * r,
      146 + Math.cos(a) * r,
    ]
    const [hx, hy] = reach(36)
    const [cx, cy] = reach(26)
    stick(c, sx, 146, cx, cy, [INK, 21])
    oval(c, hx, hy, 9.5, 9.5, skin.body, ink)
    stick(c, sx, 146, cx, cy, [skin.cloth, 13])
  }

  drawn(c, EAR_L, skin.body, ink)
  drawn(c, EAR_L_IN, skin.dark)
  drawn(c, EAR_R, skin.body, ink)
  drawn(c, EAR_R_IN, skin.dark)
  if (hat === 'none' || hat === 'crown') drawn(c, TUFT, skin.dark, ink)
  drawn(c, HEAD, skin.body, ink)
  oval(c, 58, 108, 3, 3, skin.dark)
  oval(c, 65, 115, 2, 2, skin.dark)
  oval(c, 143, 106, 3.4, 3.4, skin.dark)

  eyes(c, p, skin.body, ink)
  mouth(c, p, ink, thin)
  oval(c, 100, 100, 10, 7.5, skin.dark, thin)
  hats(c, hat, ink, thin)
  c.restore()
}

function eyes(c: Ctx, p: Pose, skin: string, ink: Line) {
  const big = p.mood === 'shock' ? 4 : 0
  for (const side of [-1, 1] as const) {
    const x = 100 + side * 23
    const y = 80
    const rx = 17 + big
    const ry = 18 + big
    if (p.mood === 'laugh' && p.blink < 0.5) {
      drawn(c, `M${x - 14},${y + 6}Q${x},${y - 18} ${x + 14},${y + 6}`, undefined, [INK, 5])
    } else {
      const ball = new Path2D()
      ball.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
      shape(c, ball, EYE)
      c.save()
      c.clip(ball)
      const px = x + clamp(p.lookX * p.facing, -1, 1) * 8
      const py = y + 1 + clamp(p.lookY, -1, 1) * 8
      const r = p.mood === 'shock' ? 4.5 : p.mood === 'happy' ? 9.5 : 7.2
      oval(c, px, py, r, r, INK)
      oval(c, px + 2.4, py - 2.8, 2.2, 2.2, '#fff')
      const lid = Math.max(
        { smug: 0.36, angry: 0.14, sleepy: 0.62, laugh: 0, shock: 0, happy: 0 }[p.mood],
        p.blink,
      )
      if (lid > 0) {
        const edge = y - ry - 2 + (ry * 2 + 4) * lid
        c.fillStyle = skin
        c.fillRect(x - rx - 2, y - ry - 4, rx * 2 + 4, edge - (y - ry - 4))
        stick(c, x - rx, edge, x + rx, edge, [INK, 3])
      }
      c.restore()
      shape(c, ball, undefined, ink)
    }
    const brows: Record<Mood, [number, number]> = {
      angry: [72, 54],
      smug: side > 0 ? [60, 47] : [64, 57],
      laugh: [60, 54],
      shock: [47, 48],
      happy: [57, 57],
      sleepy: [62, 62],
    }
    const [inner, outer] = brows[p.mood]
    stick(c, x - side * 15, inner, x + side * 17, outer, [INK, 8])
  }
}

function mouth(c: Ctx, p: Pose, ink: Line, thin: Line) {
  const open =
    p.mood === 'laugh'
      ? Math.max(0.75, p.mouth)
      : p.mood === 'shock'
        ? Math.max(0.6, p.mouth)
        : p.mouth
  if (open > 0.08) {
    const h = 5 + open * 17
    const shocked = p.mood === 'shock'
    const w = shocked ? 12 : 24 + open * 6
    const m = shocked
      ? new Path2D()
      : new Path2D(
          `M${100 - w},112Q100,${108 - open * 2} ${100 + w},112Q${100 + w * 0.7},${112 + h} 100,${112 + h}Q${100 - w * 0.7},${112 + h} ${100 - w},112Z`,
        )
    if (shocked) m.ellipse(100, 119, w * 0.9, h * 0.62, 0, 0, Math.PI * 2)
    shape(c, m, '#5A1F1C')
    c.save()
    c.clip(m)
    oval(c, 102, 116 + h, 15, 8, '#C96A5E')
    if (!shocked) {
      for (const [x, y, fw, fh] of [
        [84, 109, 5, 9],
        [116, 109, 5, 9],
        [100, 108, 4, 5],
      ]) {
        drawn(c, `M${x - fw},${y}L${x + fw},${y}L${x},${y + fh}Z`, TOOTH)
      }
    }
    c.restore()
    shape(c, m, undefined, thin)
    return
  }
  if (p.mood === 'smug') {
    drawn(c, 'M111,118L116,128L121,113Z', TOOTH, thin)
    drawn(c, 'M78,117Q104,126 128,108', undefined, ink)
  } else if (p.mood === 'sleepy') {
    drawn(c, 'M90,118Q100,122 110,118', undefined, ink)
  } else if (p.mood === 'happy') {
    drawn(c, 'M84,117L88,127L93,120Z', TOOTH, thin)
    drawn(c, 'M107,120L112,127L116,117Z', TOOTH, thin)
    drawn(c, 'M74,110Q100,132 126,110', undefined, ink)
  } else {
    drawn(c, 'M82,118L86,105L91,116Z', TOOTH, thin)
    drawn(c, 'M109,116L114,105L118,118Z', TOOTH, thin)
    drawn(c, 'M74,122Q100,108 126,122', undefined, ink)
  }
}

function hats(c: Ctx, hat: Hat, ink: Line, thin: Line) {
  switch (hat) {
    case 'crown':
      drawn(c, 'M68,48L64,16L82,32L100,10L118,32L136,16L132,48Q100,38 68,48Z', '#E0B040', ink)
      oval(c, 100, 35, 5, 5, '#B5402E', thin)
      break
    case 'ushanka':
      drawn(c, 'M50,56C50,18 72,12 100,12C128,12 150,18 150,56Q100,40 50,56Z', '#6B5442', ink)
      drawn(
        c,
        'M46,60C42,42 50,32 62,32Q100,22 138,32C150,32 158,42 154,60Q100,42 46,60Z',
        '#A58A6F',
        ink,
      )
      drawn(c, 'M44,56C32,68 32,88 40,100C48,98 52,84 52,62Z', '#A58A6F', ink)
      drawn(c, 'M156,56C168,68 168,88 160,100C152,98 148,84 148,62Z', '#A58A6F', ink)
      break
    case 'santa':
      drawn(
        c,
        'M56,50C62,16 96,2 126,12C146,18 160,34 166,52C154,46 144,44 138,48Q100,36 56,50Z',
        '#B93A2B',
        ink,
      )
      drawn(
        c,
        'M48,56C44,44 52,38 60,40Q100,28 140,40C150,38 156,46 150,56Q100,42 48,56Z',
        '#F4EEE2',
        ink,
      )
      oval(c, 168, 58, 10, 10, '#F4EEE2', ink)
      break
    case 'saucepan':
      stick(c, 146, 36, 178, 30, [INK, 11])
      stick(c, 146, 36, 178, 30, ['#4A4A4A', 5])
      drawn(c, 'M52,52L56,10Q100,2 144,10L148,52Q100,38 52,52Z', '#9AA0A2', ink)
      stick(c, 68, 18, 66, 38, ['#C3C8C9', 5])
      break
    case 'party':
      drawn(c, 'M70,46L104,2L132,46Q100,36 70,46Z', '#D9A634', ink)
      oval(c, 96, 34, 4.5, 4.5, '#B93A2B')
      oval(c, 112, 26, 4, 4, '#4E6E8E')
      oval(c, 104, 6, 6, 6, '#B93A2B', ink)
      break
  }
}

export const nextHat = (hat: Hat): Hat => HATS[(HATS.indexOf(hat) + 1) % HATS.length]
