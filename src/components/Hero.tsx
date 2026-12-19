import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { prefersReducedMotion } from '../lib/env'
import { hero, meta } from '../data/site'

const LENS = 120
const MONO_ADVANCE = 0.6 // IBM Plex Mono: 600 units per 1000 em
const DUMP_FONT = 13
const DUMP_LINE = 20

const hex2 = (n: number) => n.toString(16).padStart(2, '0')
const printable = (b: number) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.')

/** A real hex dump of the page's own opening words, sized to fill the box. */
function dump(bytes: Uint8Array, perLine: number, lines: number): string {
  const out: string[] = []
  for (let l = 0; l < lines; l++) {
    const row: number[] = []
    for (let i = 0; i < perLine; i++) row.push(bytes[(l * perLine + i) % bytes.length])
    const offset = (l * perLine).toString(16).padStart(6, '0')
    out.push(`${offset}  ${row.map(hex2).join(' ')}  ${row.map(printable).join('')}`)
  }
  return out.join('\n')
}

/**
 * The opening statement, with an x-ray lens over it. Where the lens passes, the words
 * give way to their own bytes: the page's text, encoded as UTF-8, in a real hex dump.
 *
 * Position and radius are CSS variables written straight to the element, so moving
 * the pointer never renders React.
 */
export default function Hero() {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ perLine: 16, lines: 12 })
  const [touch, setTouch] = useState(false)
  const intro = useRef(0)
  const idle = useRef(0)

  const bytes = useMemo(
    () => new TextEncoder().encode(`${hero.statement} ${meta.name}. ${hero.who} ${hero.now} `),
    [],
  )

  useEffect(() => {
    setTouch(window.matchMedia('(hover: none)').matches)
    const el = box.current
    if (!el) return
    const measure = () => {
      const { width, height } = el.getBoundingClientRect()
      const chars = Math.floor(width / (DUMP_FONT * MONO_ADVANCE))
      // offset (6) + two gaps (4) + per byte: "xx " in hex and one character of text
      const perLine = Math.max(4, Math.floor((chars - 10) / 4))
      setSize({ perLine, lines: Math.ceil(height / DUMP_LINE) + 1 })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const place = (x: number, y: number, r: number) => {
    const el = box.current
    if (!el) return
    el.style.setProperty('--x', `${x}px`)
    el.style.setProperty('--y', `${y}px`)
    el.style.setProperty('--rt', `${r}px`)
  }

  // One pass across the line on arrival, so the lens is found without being explained.
  useEffect(() => {
    if (prefersReducedMotion()) return
    const el = box.current
    if (!el) return
    const start = performance.now() + 700
    const duration = 2600
    const frame = (now: number) => {
      const t = (now - start) / duration
      if (t < 0) {
        intro.current = requestAnimationFrame(frame)
        return
      }
      if (t >= 1) {
        el.dataset.lens = 'off'
        intro.current = 0
        return
      }
      const { width, height } = el.getBoundingClientRect()
      const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
      const swell = Math.sin(Math.PI * Math.min(1, t * 1.15))
      el.dataset.lens = 'sweep'
      place(
        width * (0.08 + 0.84 * ease),
        height * (0.35 + 0.3 * Math.sin(t * Math.PI * 2)),
        LENS * swell,
      )
      intro.current = requestAnimationFrame(frame)
    }
    intro.current = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(intro.current)
  }, [])

  const stopIntro = () => {
    if (intro.current) cancelAnimationFrame(intro.current)
    intro.current = 0
  }

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    stopIntro()
    window.clearTimeout(idle.current)
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.dataset.lens = 'on'
    place(event.clientX - rect.left, event.clientY - rect.top, LENS)
  }

  const onLeave = (event: PointerEvent<HTMLDivElement>) => {
    const el = event.currentTarget
    // A finger lifting is not leaving: give the lens a moment so the bytes can be read.
    const delay = event.pointerType === 'mouse' ? 0 : 1400
    idle.current = window.setTimeout(() => {
      el.dataset.lens = 'off'
    }, delay)
  }

  return (
    <section id="top" className="hero">
      <div className="hero-inner">
        <div
          ref={box}
          className="xray"
          data-lens="off"
          onPointerDown={onMove}
          onPointerMove={onMove}
          onPointerLeave={onLeave}
          onPointerUp={(event) => event.pointerType !== 'mouse' && onLeave(event)}
          onPointerCancel={onLeave}
        >
          <h1 className="xray-text">
            <span className="sr-only">
              {meta.name}, {meta.role}.{' '}
            </span>
            {hero.statement}
          </h1>
          <pre className="xray-bytes" aria-hidden="true">
            {dump(bytes, size.perLine, size.lines)}
          </pre>
          <span className="xray-ring" aria-hidden="true" />
        </div>

        <div className="hero-foot">
          <p>{hero.who}</p>
          <p>{hero.now}</p>
          <p className="hero-hint">{touch ? hero.hintTouch : hero.hintPointer}</p>
        </div>
      </div>
    </section>
  )
}
