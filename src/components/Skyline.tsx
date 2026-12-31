import { useEffect, useRef, useState } from 'react'
import { contact, socials } from '../data/site'
import { prefersReducedMotion } from '../lib/env'

type Block = { x: number; w: number; h: number }
type Pane = { x: number; y: number; w: number; h: number; lit: number }

const PAPER = '#f1f3f8'
const LAMP = '#ffb52e'

/** The edge of town over the contacts. Everybody is asleep but one window. Pass by and others wake up. */
export default function Skyline() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [home, setHome] = useState<Pane | null>(null)
  useEffect(() => {
    const el = canvas.current
    const c = el?.getContext('2d')
    if (!el || !c) return
    let panes: Pane[] = []
    let blocks: Block[] = []
    let W = 0
    let H = 0
    let raf = 0
    let last = 0

    const build = () => {
      W = el.clientWidth
      H = el.clientHeight
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      el.width = W * ratio
      el.height = H * ratio
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      let seed = 21
      const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      const cell = W < 760 ? 13 : 19
      blocks = []
      panes = []
      const mine = W * (W < 760 ? 0.62 : 0.72)
      for (let x = -cell; x < W;) {
        const wide = 3 + Math.floor(r() * 5)
        const w = wide * cell + cell * 0.6
        const here = mine >= x && mine < x + w
        const tall = here ? 0.94 : 0.2 + r() * 0.5
        const floors = Math.max(2, Math.floor((H * tall) / (cell * 1.35)))
        const h = floors * cell * 1.35 + cell * 0.6
        blocks.push({ x, w, h })
        for (let i = 0; i < wide; i++)
          for (let j = 0; j < floors; j++)
            panes.push({
              x: x + cell * 0.6 + i * cell,
              y: H - h + cell * 0.7 + j * cell * 1.35,
              w: cell * 0.5,
              h: cell * 0.72,
              lit: 0,
            })
        if (here) setHome(panes[panes.length - floors * (wide - 1) - floors + 1])
        x += w + (r() < 0.3 ? cell * 0.7 : 0)
      }
      paint()
    }
    const paint = () => {
      c.clearRect(0, 0, W, H)
      c.fillStyle = PAPER
      for (const b of blocks) c.fillRect(b.x, H - b.h, b.w + 0.5, b.h + 1)
      for (const p of panes) {
        c.fillStyle = p.lit > 0 ? LAMP : '#c3c8d9'
        c.fillRect(p.x, p.y, p.w, p.h)
      }
    }
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      let busy = false
      for (const p of panes)
        if (p.lit > 0) {
          p.lit -= dt
          busy = true
        }
      paint()
      raf = busy ? requestAnimationFrame(frame) : 0
    }
    const move = (event: PointerEvent) => {
      const box = el.getBoundingClientRect()
      const x = event.clientX - box.left
      const y = event.clientY - box.top
      if (y < -60 || y > H + 60) return
      for (const p of panes)
        if (Math.hypot(p.x - x, p.y - y) < 46 && Math.random() < 0.3)
          p.lit = 0.8 + Math.random() * 3
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    const size = new ResizeObserver(build)
    size.observe(el)
    if (!prefersReducedMotion()) window.addEventListener('pointermove', move, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      size.disconnect()
      window.removeEventListener('pointermove', move)
    }
  }, [])
  return (
    <div className="skyline">
      <canvas ref={canvas} aria-hidden="true" />
      {home && (
        <a
          href={socials[0].href}
          target="_blank"
          rel="noreferrer"
          aria-label={contact.window}
          style={{ left: home.x, top: home.y, width: home.w, height: home.h }}
        />
      )}
    </div>
  )
}
