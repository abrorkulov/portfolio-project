import { useEffect, useRef } from 'react'
import { setCurtain } from '../lib/router'

const STEP = 0.24 // how long one block takes to switch, in seconds
const SPREAD = 0.36 // how long the switching takes to reach the far corner

/** Between pages the screen switches over block by block, like a town after a power cut, and back. */
export default function Blocks() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current
    const c = el?.getContext('2d')
    if (!el || !c) return
    let busy = false
    setCurtain((colour, swap, from) => {
      if (busy) return
      busy = true
      const W = (el.width = window.innerWidth)
      const H = (el.height = window.innerHeight)
      const size = Math.ceil(Math.max(W, H) / 16)
      const cols = Math.ceil(W / size)
      const rows = Math.ceil(H / size)
      const [ox, oy] = from ?? [W / 2, H / 2]
      const far = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy))
      const blocks = Array.from({ length: cols * rows }, (_, i) => {
        const x = (i % cols) * size
        const y = Math.floor(i / cols) * size
        const away = Math.hypot(x + size / 2 - ox, y + size / 2 - oy) / far
        return { x, y, at: away * SPREAD * 0.8 + Math.random() * SPREAD * 0.2 }
      })
      el.style.display = 'block'
      const run = (closing: boolean) =>
        new Promise<void>((done) => {
          const start = performance.now()
          const frame = (now: number) => {
            const t = (now - start) / 1000
            c.clearRect(0, 0, W, H)
            c.fillStyle = colour
            for (const b of blocks) {
              const k = Math.min(1, Math.max(0, (t - b.at) / STEP))
              const full = closing ? 1 - (1 - k) ** 3 : 1 - k ** 3
              if (full <= 0) continue
              const s = full >= 1 ? size + 1 : size * full
              c.fillRect(b.x + (size - s) / 2, b.y + (size - s) / 2, s, s)
            }
            if (t < SPREAD + STEP) requestAnimationFrame(frame)
            else done()
          }
          requestAnimationFrame(frame)
        })
      void run(true)
        .then(swap)
        .then(() => run(false))
        .finally(() => {
          el.style.display = 'none'
          busy = false
        })
    })
    return () => setCurtain(null)
  }, [])
  return <canvas ref={canvas} className="blocks" aria-hidden="true" />
}
