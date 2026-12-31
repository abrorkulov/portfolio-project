import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { prefersReducedMotion } from '../lib/env'
import { Water } from '../lib/water'
import { hero, meta } from '../data/site'
import { NAME_TALL, NAME_WIDE } from '../data/glyphs'

const BLUE = '#2236f0'
const DEEP = '#0b1266'
const LENS = 84
const STRIP = 5
const MARGIN = LENS + 6 // room around the name for the lens and for the letters to sway in

/** The words of the page, as bytes. What is written under water is this, not decoration. */
const WORDS = `${hero.above} ${hero.below} ${meta.name}. ${hero.who} `
const BYTES = [...new TextEncoder().encode(WORDS)]
const HEX = BYTES.map((b) => b.toString(16).padStart(2, '0')).join('')

const line = (source: string, start: number, length: number) => {
  let out = ''
  for (let at = start % source.length; out.length < length; at = 0) out += source.slice(at)
  return out.slice(0, length)
}

function Words({ hint, name }: { hint: string; name?: ReactNode }) {
  return (
    <>
      <p className="hero-above">{hero.above}</p>
      <div className="hero-name">{name}</div>
      <div className="hero-foot">
        <p className="hero-below">{hero.below}</p>
        <p>{hero.who}</p>
        <p>{hero.now}</p>
        <p className="hero-hint">{hint}</p>
      </div>
    </>
  )
}

/**
 * The first screen is cut by a waterline. Above it the name is ink on paper. Below it the
 * same letters are made of the page's own bytes, and a lens at the pointer decodes them
 * back into text. Scrolling drains the water.
 *
 * Both halves are the same layout twice; the lower one is clipped to the water by a
 * polygon that is rewritten every frame, straight onto the element.
 */
export default function Hero() {
  const root = useRef<HTMLElement>(null)
  const under = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLCanvasElement>(null)
  const letters = useRef<HTMLCanvasElement>(null)
  const boat = useRef<HTMLDivElement>(null)
  const [tall, setTall] = useState(false)
  const [touch, setTouch] = useState(false)
  const glyph = tall ? NAME_TALL : NAME_WIDE

  useEffect(() => {
    const narrow = window.matchMedia('(max-width: 760px)')
    const update = () => setTall(narrow.matches)
    update()
    setTouch(window.matchMedia('(hover: none)').matches)
    narrow.addEventListener('change', update)
    return () => narrow.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const host = root.current
    const wet = under.current
    const canvas = letters.current
    const back = field.current
    if (!host || !wet || !canvas || !back) return
    const c = canvas.getContext('2d')
    const b = back.getContext('2d')
    if (!c || !b) return

    const still = prefersReducedMotion()
    const water = new Water(window.innerWidth < 760 ? 50 : 100)
    const shape = new Path2D(glyph.d)
    const bytes = document.createElement('canvas')
    const plain = document.createElement('canvas')
    let W = 0
    let H = 0
    let box = { x: 0, y: 0, w: 0, h: 0 }
    let dpr = 1
    let level = 0
    let time = 0
    const pointer = { x: 0, y: 0, in: false, r: 0, mouse: false }

    const measure = () => {
      const host0 = host.getBoundingClientRect()
      const name = host.querySelector('.hero-name')!.getBoundingClientRect()
      W = host0.width
      H = host0.height
      dpr = Math.min(2, window.devicePixelRatio || 1)
      box = { x: name.left - host0.left, y: name.top - host0.top, w: name.width, h: name.height }
      const size = W < 760 ? 10 : 13
      const lead = Math.round(size * 1.15)
      const advance = size * 0.6
      const font = `${size}px "IBM Plex Mono", monospace`

      // The faint field of bytes behind everything.
      back.width = W * dpr
      back.height = H * dpr
      b.setTransform(dpr, 0, 0, dpr, 0, 0)
      b.fillStyle = '#4051f6'
      b.font = font
      const cols = Math.ceil(W / advance) + 2
      for (let y = 0, i = 0; y < H + lead; y += lead, i++)
        b.fillText(line(HEX, i * cols, cols), 0, y)

      const cw = (box.w + MARGIN * 2) * dpr
      const ch = (box.h + MARGIN * 2) * dpr
      canvas.width = cw
      canvas.height = ch
      canvas.style.cssText = `left:${box.x - MARGIN}px;top:${box.y - MARGIN}px;width:${box.w + MARGIN * 2}px;height:${box.h + MARGIN * 2}px`
      // The same letters twice: as bytes, and as the text those bytes spell, for the lens.
      for (const [target, inkColor, source] of [
        [bytes, BLUE, HEX],
        [plain, DEEP, WORDS],
      ] as const) {
        target.width = cw
        target.height = ch
        const t = target.getContext('2d')!
        t.setTransform(dpr, 0, 0, dpr, MARGIN * dpr, MARGIN * dpr)
        t.font = font
        const n = Math.ceil((box.w + MARGIN * 2) / advance) + 1
        const print = (color: string) => {
          t.fillStyle = color
          for (let y = -MARGIN + lead, i = 0; y < box.h + MARGIN + lead; y += lead, i++)
            t.fillText(line(source, i * n, n), -MARGIN, y)
        }
        t.save()
        t.scale(box.w / glyph.w, box.h / glyph.h)
        t.fillStyle = '#ffffff'
        t.fill(shape)
        t.restore()
        t.globalCompositeOperation = 'source-atop'
        print(inkColor)
        if (target === plain) {
          t.globalCompositeOperation = 'destination-over'
          print('#8f9bff')
          t.fillStyle = DEEP
          t.fillRect(-MARGIN, -MARGIN, box.w + MARGIN * 2, box.h + MARGIN * 2)
        }
      }
    }

    /** Where the water wants to be: halfway up the name, leaning to the pointer, and gone once scrolled. */
    const goal = () => {
      const rest = box.y + box.h * 0.47
      const lean = pointer.in && pointer.mouse ? (pointer.y - rest) * 0.3 : 0
      const away = Math.min(1, Math.max(0, window.scrollY / (H * 0.62)))
      return rest + lean + (H + 40 - rest) * away * away
    }

    /** The paper boat sits on the water, leans with it, and drifts the length of the screen. */
    const sail = () => {
      const el = boat.current
      if (!el) return
      const half = el.offsetWidth / 2
      const x = still ? W * 0.9 : -half + ((time * 14 + W * 0.7) % (W + half * 2))
      const i = Math.max(1, Math.min(water.n - 2, Math.round((x / W) * (water.n - 1))))
      const swell = still ? 0 : W < 760 ? 3 : 5
      const slope = (water.at(i + 1, swell) - water.at(i - 1, swell)) / ((2 * W) / (water.n - 1))
      const y = level + water.at(i, swell)
      el.style.transform = `translate3d(${x - half}px, ${y - el.offsetHeight * 0.82}px, 0) rotate(${Math.atan(slope) * 0.9}rad)`
    }

    const draw = () => {
      wet.style.clipPath = water.below(level, W, H, still ? 0 : W < 760 ? 3 : 5)
      sail()
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, canvas.width, canvas.height)
      if (still) {
        c.drawImage(bytes, 0, 0)
        return
      }
      const top = Math.max(0, Math.floor((level - 30 - (box.y - MARGIN)) / STRIP) * STRIP)
      const sway = (y: number) =>
        Math.sin(y * 0.032 + time * 1.5) * Math.min(5, Math.max(0, (y + box.y - level) * 0.03))
      const strips = (source: HTMLCanvasElement) => {
        for (let y = top; y < box.h + MARGIN * 2; y += STRIP) {
          const sy = Math.round(y * dpr)
          const sh = Math.min(Math.round((y + STRIP) * dpr), source.height) - sy
          if (sh > 0)
            c.drawImage(source, 0, sy, source.width, sh, sway(y) * dpr, sy, source.width, sh)
        }
      }
      strips(bytes)
      if (pointer.r > 1) {
        c.save()
        c.beginPath()
        c.arc(
          (pointer.x - box.x + MARGIN) * dpr,
          (pointer.y - box.y + MARGIN) * dpr,
          pointer.r * dpr,
          0,
          Math.PI * 2,
        )
        c.clip()
        strips(plain)
        c.restore()
      }
    }

    let raf = 0
    let last = 0
    let seen = true
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      time += dt
      level += (goal() - level) * (1 - Math.exp(-dt * 3.2))
      const overName = pointer.in && pointer.y > box.y && pointer.y < box.y + box.h
      pointer.r += ((overName ? LENS : 0) - pointer.r) * (1 - Math.exp(-dt * 9))
      water.step(dt)
      draw()
      raf = seen ? requestAnimationFrame(frame) : 0
    }

    const settle = () => {
      measure()
      if (still) {
        level = box.y + box.h * 0.47
        draw()
      }
    }
    settle()
    if (!still) {
      // The first thing that happens: the water comes up from the bottom edge.
      level = H + 60
      for (const [at, force] of [
        [0.2, -7],
        [0.75, 9],
      ])
        water.push(at, force, 8)
      raf = requestAnimationFrame(frame)
    }
    void document.fonts.load('13px "IBM Plex Mono"').then(settle)
    const resize = new ResizeObserver(settle)
    resize.observe(host)
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      if (seen && !raf && !still) raf = requestAnimationFrame(frame)
    })
    watch.observe(host)

    let idle = 0
    const move = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      pointer.mouse = event.pointerType === 'mouse'
      if (pointer.in) {
        // The closer to the surface, the more of the movement goes into it.
        const near = Math.max(0.15, 1 - Math.abs(y - level) / 160)
        const dy = Math.max(-30, Math.min(30, y - pointer.y))
        const dx = Math.min(40, Math.abs(x - pointer.x))
        water.push(x / W, (dy * 0.11 - dx * 0.03) * near)
      }
      pointer.x = x
      pointer.y = y
      pointer.in = true
      window.clearTimeout(idle)
    }
    const down = (event: PointerEvent) => {
      move(event)
      water.push(pointer.x / W, 9, 2.5)
    }
    const leave = (event: PointerEvent) => {
      // A finger lifting is not leaving: give the lens a moment so the text can be read.
      idle = window.setTimeout(
        () => {
          pointer.in = false
        },
        event.pointerType === 'mouse' ? 0 : 1200,
      )
    }
    if (!still) {
      host.addEventListener('pointermove', move)
      host.addEventListener('pointerdown', down)
      host.addEventListener('pointerleave', leave)
      host.addEventListener('pointercancel', leave)
    }
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(idle)
      resize.disconnect()
      watch.disconnect()
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerdown', down)
      host.removeEventListener('pointerleave', leave)
      host.removeEventListener('pointercancel', leave)
    }
  }, [glyph])

  const hint = touch ? hero.hintTouch : hero.hintPointer
  return (
    <section id="top" ref={root} className="hero" data-bar data-visit="Start">
      <h1 className="sr-only">
        {meta.name}, {meta.role}
      </h1>
      <div className="hero-side">
        <Words
          hint={hint}
          name={
            <svg
              viewBox={`0 0 ${glyph.w} ${glyph.h}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d={glyph.d} fill="currentColor" />
            </svg>
          }
        />
      </div>
      {/* Between the two halves, so the water covers its keel. */}
      <div ref={boat} className="boat" aria-hidden="true">
        <svg viewBox="0 0 120 84">
          <path d="M60 4 92 52H28Z" fill="#fff" />
          <path d="M60 4V52H28Z" fill="#cdd2e0" />
          <path d="M2 46 28 52H92L118 46 94 80H26Z" fill="#fff" />
          <path d="M2 46 60 62 26 80Z" fill="#cdd2e0" />
          <path
            d="M60 4 92 52M60 4 28 52M60 4V52M2 46 28 52H92L118 46 94 80H26ZM2 46 60 62 118 46"
            fill="none"
            stroke="#10121c"
            strokeWidth="2.500"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div ref={under} className="hero-side hero-under" aria-hidden="true">
        <canvas ref={field} className="hero-field" />
        <canvas ref={letters} className="hero-letters" />
        <Words hint={hint} />
      </div>
    </section>
  )
}
