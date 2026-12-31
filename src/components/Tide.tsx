import { useEffect, useRef } from 'react'
import { Water } from '../lib/water'
import { setTide } from '../lib/router'

const RISE = 560
const FALL = 760
const smooth = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Between pages the water comes up over everything, the page changes under it, and it drains. */
export default function Tide() {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    let busy = false
    setTide((colour, swap) => {
      if (busy) return
      busy = true
      const water = new Water(80)
      const W = window.innerWidth
      const H = window.innerHeight
      el.style.backgroundColor = colour
      el.style.display = 'block'
      const run = (from: number, to: number, time: number) =>
        new Promise<void>((done) => {
          const start = performance.now()
          let last = start
          water.push(0.2 + Math.random() * 0.6, from > to ? -11 : 9, 9)
          const frame = (now: number) => {
            const t = Math.min(1, Math.max(0, (now - start) / time))
            water.step(Math.min(0.05, (now - last) / 1000))
            last = now
            el.style.clipPath = water.below(from + (to - from) * smooth(t), W, H, 10)
            if (t < 1) requestAnimationFrame(frame)
            else done()
          }
          requestAnimationFrame(frame)
        })
      void run(H + 90, -90, RISE)
        .then(swap)
        .then(() => run(-90, H + 90, FALL))
        .finally(() => {
          el.style.display = 'none'
          busy = false
        })
    })
    return () => setTide(null)
  }, [])
  return <div ref={box} className="tide" aria-hidden="true" />
}
