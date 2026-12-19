import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../lib/env'
import { scrollToId } from '../lib/motion'
import { useNow } from '../lib/useNow'
import { hero, meta } from '../data/site'

const INK = '#ecebe6'
const ACCENT = '#9aa8ff'

/**
 * The name, drawn as a field of particles. Each particle is sprung to a pixel of the
 * name; the pointer pushes them away and they settle back. On arrival they fly in
 * from wherever they were scattered.
 *
 * Positions live in typed arrays and the loop stops once everything has settled, so a
 * still page costs nothing.
 */
function useNameField(canvas: React.RefObject<HTMLCanvasElement>) {
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const ctx = el.getContext('2d')
    if (!ctx) return
    const still = prefersReducedMotion()

    let w = 0
    let h = 0
    let count = 0
    let size = 2
    let x = new Float32Array(0)
    let y = new Float32Array(0)
    let vx = new Float32Array(0)
    let vy = new Float32Array(0)
    let tx = new Float32Array(0)
    let ty = new Float32Array(0)
    let raf = 0
    let visible = true
    let lastWidth = 0
    const mouse = { x: -1e4, y: -1e4, r: 110 }

    const layout = (scatter: boolean) => {
      const rect = el.getBoundingClientRect()
      w = rect.width
      h = rect.height
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Fit the longer line to the width, then sample the drawn name on a grid.
      const off = document.createElement('canvas')
      off.width = Math.ceil(w)
      off.height = Math.ceil(h)
      const o = off.getContext('2d', { willReadFrequently: true })
      if (!o) return
      const lines = [hero.first.toUpperCase(), hero.last.toUpperCase()]
      o.font = '700 100px Geist, system-ui, sans-serif'
      const widest = Math.max(...lines.map((line) => o.measureText(line).width))
      const phone = w < 700
      const font = Math.min((w * (phone ? 0.9 : 0.86) * 100) / widest, h * 0.3)
      o.font = `700 ${font}px Geist, system-ui, sans-serif`
      o.textAlign = 'center'
      o.textBaseline = 'middle'
      o.fillStyle = '#fff'
      const lead = font * 0.9
      const centre = h * (phone ? 0.42 : 0.44)
      o.fillText(lines[0], w / 2, centre - lead / 2)
      o.fillText(lines[1], w / 2, centre + lead / 2)

      const gap = Math.max(3, Math.round(font / 34))
      size = Math.max(1.4, gap * 0.56)
      mouse.r = Math.max(70, font * 0.75)
      const data = o.getImageData(0, 0, off.width, off.height).data
      const px: number[] = []
      const py: number[] = []
      for (let j = 0; j < off.height; j += gap) {
        for (let i = 0; i < off.width; i += gap) {
          if (data[(j * off.width + i) * 4 + 3] > 140) {
            px.push(i)
            py.push(j)
          }
        }
      }
      count = px.length
      tx = Float32Array.from(px)
      ty = Float32Array.from(py)
      x = new Float32Array(count)
      y = new Float32Array(count)
      vx = new Float32Array(count)
      vy = new Float32Array(count)
      for (let k = 0; k < count; k++) {
        if (scatter && !still) {
          const a = Math.random() * Math.PI * 2
          const d = Math.max(w, h) * (0.35 + Math.random() * 0.6)
          x[k] = w / 2 + Math.cos(a) * d
          y[k] = h * 0.44 + Math.sin(a) * d
        } else {
          x[k] = tx[k]
          y[k] = ty[k]
        }
      }
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = INK
      for (let k = 0; k < count; k++) {
        if (Math.abs(x[k] - tx[k]) + Math.abs(y[k] - ty[k]) < 6)
          ctx.fillRect(x[k], y[k], size, size)
      }
      ctx.fillStyle = ACCENT
      for (let k = 0; k < count; k++) {
        if (Math.abs(x[k] - tx[k]) + Math.abs(y[k] - ty[k]) >= 6)
          ctx.fillRect(x[k], y[k], size, size)
      }
    }

    const step = () => {
      raf = 0
      const r2 = mouse.r * mouse.r
      let energy = 0
      for (let k = 0; k < count; k++) {
        const dx = x[k] - mouse.x
        const dy = y[k] - mouse.y
        const d2 = dx * dx + dy * dy
        if (d2 < r2 && d2 > 0.01) {
          const d = Math.sqrt(d2)
          const f = (1 - d / mouse.r) * 6
          vx[k] += (dx / d) * f
          vy[k] += (dy / d) * f
        }
        vx[k] = (vx[k] + (tx[k] - x[k]) * 0.055) * 0.84
        vy[k] = (vy[k] + (ty[k] - y[k]) * 0.055) * 0.84
        x[k] += vx[k]
        y[k] += vy[k]
        energy += Math.abs(vx[k]) + Math.abs(vy[k])
      }
      draw()
      // Settled and nobody near: stop until the pointer comes back.
      if (visible && (energy / Math.max(1, count) > 0.02 || mouse.x > -1e3)) {
        raf = requestAnimationFrame(step)
      }
    }

    const wake = () => {
      if (!raf && visible) raf = requestAnimationFrame(step)
    }

    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      mouse.x = event.clientX - rect.left
      mouse.y = event.clientY - rect.top
      wake()
    }
    const onLeave = () => {
      mouse.x = -1e4
      mouse.y = -1e4
    }

    const start = () => {
      lastWidth = window.innerWidth
      layout(true)
      draw()
      wake()
    }

    // A touch device fires resize when the address bar slides; only width matters.
    const onResize = () => {
      if (window.innerWidth === lastWidth && window.matchMedia('(hover: none)').matches) return
      lastWidth = window.innerWidth
      layout(false)
      draw()
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) wake()
    })
    io.observe(el)

    let cancelled = false
    void document.fonts.load('700 100px Geist').finally(() => {
      if (!cancelled) start()
    })

    const host = el.parentElement ?? el
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerdown', onMove)
    host.addEventListener('pointerleave', onLeave)
    host.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'mouse') onLeave()
    })
    window.addEventListener('resize', onResize)
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      io.disconnect()
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerdown', onMove)
      host.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('resize', onResize)
    }
  }, [canvas])
}

export default function Hero() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { time } = useNow()
  useNameField(canvas)

  return (
    <section id="top" className="hero">
      <canvas ref={canvas} className="hero-field" aria-hidden="true" />
      <h1 className="sr-only">
        {meta.name}, {meta.role}
      </h1>
      <div className="hero-foot">
        <p className="hero-who" data-reveal>
          <span>{hero.role}</span>
          <span className="dim">
            {hero.place}
            {time ? `, ${time}` : ''}
          </span>
        </p>
        <p className="hero-line" data-reveal style={{ '--d': '120ms' } as React.CSSProperties}>
          {hero.line}
        </p>
        <button
          type="button"
          className="hero-scroll"
          data-reveal
          style={{ '--d': '240ms' } as React.CSSProperties}
          onClick={() => scrollToId('work')}
        >
          <span>{hero.scroll}</span>
          <i aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
